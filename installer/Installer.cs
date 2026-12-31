using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;

namespace Motekey
{
    /// <summary>A failure with a code from INSTALLER-ERRORS.md.</summary>
    sealed class Fail : Exception
    {
        public readonly string Code;
        public readonly bool Passing; // it may well work a moment later
        public Fail(string code, string said, bool passing = false) : base(said) { Code = code; Passing = passing; }
    }

    /// <summary>
    /// Puts motekey on a TV: what tools/install.ps1 does, one step at a time. The code and the TV's address are only
    /// ever held in memory, and everything on disk is in one temporary folder that Dispose deletes.
    /// </summary>
    sealed class Installer : IDisposable
    {
        const string Pkg = "ro.razandtim.motekey", Service = Pkg + "/" + Pkg + ".KeyService";
        const string Tools = "https://dl.google.com/android/repository/platform-tools-latest-" +
#if TEST
            "linux.zip";
#else
            "windows.zip";
#endif
#if UPDATETEST // the "old" installer in the update test, which asks the test instead of GitHub
        const string All = "http://127.0.0.1:8099/releases", Files = "http://127.0.0.1:8099/";
#else
        const string All = "https://api.github.com/repos/razandtim/motekey/releases?per_page=100", Files = "https://github.com/razandtim/motekey/releases/download/";
#endif
        const string Tagged = "https://api.github.com/repos/razandtim/motekey/releases/tags/v", Latest = "https://api.github.com/repos/razandtim/motekey/releases/latest";
        static readonly Regex Found = new Regex(@"_adb-tls-(connect|pairing)\._tcp\.?\s+(\S+):(\d+)\s*$", RegexOptions.Multiline);
        static readonly Regex Lost = new Regex(@"error: (device|no devices|closed|timeout|protocol fault)|device offline|device '[^']*' not found");

        public readonly string Dir;
        readonly HttpClient web = new HttpClient { Timeout = TimeSpan.FromMinutes(3) };
        readonly string userKey = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), ".android", "adbkey");
        readonly bool hadKey, hadHosts;
        string Hosts { get { return Path.Combine(Path.GetDirectoryName(userKey), "adb_known_hosts.pb"); } } // the TVs adb has paired with
        Adb adb;
        Task prepared;
        int tries; // goes up with every new address or code, so that an old answer changes nothing
        string tv, host, port; // the TV we are connected to, and where it is
        bool usb; // a TV without Wireless debugging: USB debugging answers on the network too, and the TV asks instead of showing a code
        const string UsbPort = "5555";
#if TEST
        const int AllowSeconds = 6;
#else
        const int AllowSeconds = 60;
#endif

        public string Version { get; private set; }
        public string TvName { get; private set; }
        string wanted = "";

        /// <summary>Which motekey to install. Empty means the newest.</summary>
        public void Use(string version)
        {
            if (!Regex.IsMatch(version, @"\A(\d+(\.\d+){1,3}(-beta(\.\d+){1,2})?)?\z")) throw new Fail("MK-22", "no such version");
            wanted = version;
        }

        public Installer(string dir, string adbExe = null)
        {
            Dir = dir;
            Directory.CreateDirectory(dir);
            hadKey = File.Exists(userKey);
            hadHosts = File.Exists(Hosts);
            web.DefaultRequestHeaders.UserAgent.ParseAdd("motekey-installer");
            if (adbExe != null) { adb = new Adb(adbExe); prepared = Task.FromResult(0); }
        }

        /// <summary>Gets Google's adb. Their terms do not allow us to ship it, so it comes from them each time.</summary>
        public Task Prepare()
        {
            if (prepared == null || prepared.IsFaulted) prepared = GetTools();
            return prepared;
        }

        async Task GetTools()
        {
            var zip = Path.Combine(Dir, "tools.zip");
            await Download(Tools, zip, "MK-21");
            var to = Path.Combine(Dir, "platform-tools");
            try
            {
                if (Directory.Exists(to)) Directory.Delete(to, true);
                ZipFile.ExtractToDirectory(zip, Dir);
            }
            catch (InvalidDataException) { throw new Fail("MK-23", "tools: not a zip file"); }
            adb = new Adb(Directory.GetFiles(to, "adb*").First(f => Path.GetFileNameWithoutExtension(f) == "adb"));
            await adb.Start();
        }

        /// <summary>Tries three times, because GitHub now and then fails for a moment.</summary>
        internal async Task Download(string url, string file, string code)
        {
            for (int again = 2; ; again--)
            {
                try { await DownloadOnce(url, file, code); return; }
                catch (Fail f) when (f.Passing && again > 0) { }
                await Task.Delay(again == 2 ? 2000 : 5000);
            }
        }

        async Task DownloadOnce(string url, string file, string code)
        {
            try
            {
                using (var r = await web.GetAsync(url, HttpCompletionOption.ResponseHeadersRead))
                {
                    if ((int)r.StatusCode >= 500) throw new Fail(code, "HTTP error " + (int)r.StatusCode, true);
                    if (!r.IsSuccessStatusCode) throw new Fail(code, "HTTP error " + (int)r.StatusCode);
                    using (var to = File.Create(file)) await r.Content.CopyToAsync(to);
                }
            }
            catch (HttpRequestException e) { throw new Fail(code, (e.InnerException ?? e).Message, true); }
            catch (IOException e) when (e.InnerException != null) { throw new Fail(code, e.InnerException.Message, true); } // cut off halfway
            catch (TaskCanceledException) { throw new Fail(code, "timeout"); }
        }

        /// <summary>Waits until a TV on this network has Wireless debugging on.</summary>
        /// <summary>Waits for a TV and returns how many there are. Which one gets motekey is settled by the code.</summary>
        public async Task<int> Find(CancellationToken stop)
        {
            await Prepare();
            for (var end = DateTime.UtcNow.AddMinutes(3); DateTime.UtcNow < end; await Task.Delay(1000, stop))
            {
                var tvs = (await Seen()).Where(m => m.Groups[1].Value == "connect").Select(m => m.Groups[2].Value).Distinct().Count();
                if (tvs > 0) return tvs;
            }
            throw new Fail("MK-11", "adb: no device found");
        }

        async Task<IEnumerable<Match>> Seen() { return Found.Matches(await adb.Run(10, "mdns", "services")).Cast<Match>(); }

        async Task<Match> Look(string what, string at)
        {
            return (await Seen()).LastOrDefault(m => m.Groups[1].Value == what && (at == null || m.Groups[2].Value == at));
        }

        /// <summary>The address typed by hand, when the TV cannot be found.</summary>
        public void Address(string ip, string tvPort)
        {
            tries++;
            IPAddress parsed;
            int n;
            if (!IPAddress.TryParse(ip, out parsed) || !int.TryParse(tvPort, out n) || n < 1 || n > 65535) throw new Fail("MK-11", "not an address");
            host = parsed.ToString();
            port = n.ToString();
            usb = false;
        }

        /// <summary>The address of a TV that only has USB debugging. There is no code: the TV asks when we connect.</summary>
        public void UsbAddress(string ip) { Address(ip, UsbPort); usb = true; }

        /// <summary>pairPort is only needed next to an address typed by hand.</summary>
        public async Task Pair(string code, string pairPort)
        {
            var mine = ++tries;
            if (!Regex.IsMatch(code, @"\A\d{6}\z")) throw new Fail("MK-12", "not a code");
            await Prepare();
            var at = host;
            if (port == null)
            {
                Match m = null;
                for (var i = 0; i < 10 && m == null; i++)
                {
                    if (i > 0) await Task.Delay(1000);
                    m = await Look("pairing", null);
                }
                if (m == null) throw new Fail("MK-11", "adb: the code page is not open on the TV");
                at = m.Groups[2].Value;
                pairPort = m.Groups[3].Value;
            }
            else if (!Regex.IsMatch(pairPort ?? "", @"\A\d{1,5}\z")) throw new Fail("MK-12", "no port");
            var said = await adb.Run(30, "pair", at + ":" + pairPort, code);
            if (said.IndexOf("Successfully paired", StringComparison.OrdinalIgnoreCase) < 0)
                throw new Fail(said.Contains("Wrong password") ? "MK-12" : "MK-11", "adb: " + Clean(said));
            if (mine == tries) host = at; // the person may have gone back in the meantime
        }

        /// <summary>The six circles. Returns false when the last one finds motekey still off.</summary>
        public async Task<bool> Step(int n)
        {
            switch (n)
            {
                case 0: await Connect(); break;
                case 1: await GetApp(); break;
                case 2: await Install(); break;
                case 3: await AutoStart(); break;
                case 4: await TurnOn(); break;
                case 5: return await Open();
            }
            return true;
        }

        async Task Connect()
        {
            if (usb) { await ConnectUsb(); return; }
            var said = "device offline";
            for (var i = 0; i < 12; i++)
            {
                if (i > 0) await Task.Delay(1000);
                var at = port;
                if (at == null)
                {
                    var m = await Look("connect", host);
                    if (m == null) continue;
                    at = m.Groups[3].Value;
                }
                tv = host + ":" + at;
                said = await adb.Run(15, "connect", tv);
                if (await adb.Run(10, "-s", tv, "get-state") != "device") continue;
                await Name();
                return;
            }
            throw new Fail("MK-13", "adb: " + Clean(said));
        }

        async Task Name() { TvName = Regex.Replace(await Shell("getprop ro.product.model; getprop ro.build.version.release"), @"\s*\n\s*", ", Android "); }

        /// <summary>Waits for the person to choose Allow on the TV. A TV that does not answer at all is given up on sooner.</summary>
        async Task ConnectUsb()
        {
            await Prepare();
            tv = host + ":" + port;
            var asked = false;
            var said = "";
            var end = DateTime.UtcNow.AddSeconds(AllowSeconds);
            for (var i = 0; DateTime.UtcNow < end && (asked || i < 4); i++)
            {
                if (i > 0) await Task.Delay(1000);
                if (!asked) said = await adb.Run(15, "connect", tv);
                var state = await adb.Run(10, "-s", tv, "get-state");
                if (state == "device") { await Name(); return; }
                asked = state.Contains("unauthorized") || state.Contains("authorizing");
            }
            await adb.Run(5, "disconnect", tv); // so that the TV asks again next time
            if (asked) throw new Fail("MK-14", "adb: device unauthorized");
            throw new Fail("MK-13", "adb: " + Clean(said));
        }

        /// <summary>Every release with its notes, as GitHub sends them. The page picks out what it shows.</summary>
        public Task<string> Releases() { return Text(All); }

        /// <summary>What is new in the installer itself, up to the newest one. Empty when GitHub does not have it.</summary>
        public async Task<string> History()
        {
            try { return await Text("https://raw.githubusercontent.com/razandtim/motekey/main/installer/CHANGELOG.md"); } catch (Fail) { return ""; }
        }

        Task<string> Release() { return Text(wanted == "" ? Latest : Tagged + wanted); }

        async Task<string> Text(string url)
        {
            var json = Path.Combine(Dir, Guid.NewGuid().ToString("N") + ".json");
            await Download(url, json, "MK-22");
            return File.ReadAllText(json);
        }

        static string Tag(string release) { return Regex.Match(release, "\"tag_name\"\\s*:\\s*\"v?([\\d.]+(?:-beta(?:\\.\\d+){1,2})?)\"").Groups[1].Value; }

        async Task GetApp()
        {
            var text = await Release();
            var asset = Regex.Match(text, "\"name\"\\s*:\\s*\"motekey\\.apk\".*?\"digest\"\\s*:\\s*\"sha256:([0-9a-f]{64})\".*?\"browser_download_url\"\\s*:\\s*\"(https://github\\.com/razandtim/motekey/releases/download/[^\"]+)\"", RegexOptions.Singleline);
            if (Tag(text) == "" || !asset.Success) throw new Fail("MK-22", "the release has no motekey.apk yet");
            var apk = Path.Combine(Dir, "motekey.apk");
            await Download(asset.Groups[2].Value, apk, "MK-22");
            if (Sha(apk) != asset.Groups[1].Value) throw new Fail("MK-23", "checksum does not match");
            Version = Tag(text);
        }

        static string Sha(string file)
        {
            using (var sha = SHA256.Create())
            using (var f = File.OpenRead(file))
                return BitConverter.ToString(sha.ComputeHash(f)).Replace("-", "").ToLowerInvariant();
        }

        /// <summary>Downloads a newer installer and puts it in this folder. Returns the program to start. digest is what GitHub says about the file.</summary>
        public async Task<string> GetInstaller(string url, string digest, string folder)
        {
            if (!url.StartsWith(Files) || !Regex.IsMatch(url, @"/motekey-installer\.zip\z") || !Regex.IsMatch(digest, @"\Asha256:[0-9a-f]{64}\z")) throw new Fail("MK-81", "not our download");
            var zip = Path.Combine(Dir, "installer.zip");
            await Download(url, zip, "MK-81");
            if ("sha256:" + Sha(zip) != digest) throw new Fail("MK-81", "checksum does not match");
            return Update.Swap(zip, folder);
        }

        async Task Install()
        {
            var said = await adb.Run(240, "-s", tv, "install", "-r", Path.Combine(Dir, "motekey.apk"));
            if (Regex.IsMatch(said, @"^Success", RegexOptions.Multiline)) return;
            var why = Regex.Match(said, @"INSTALL_[A-Z_]+").Value;
            if (wanted != "" && why.Contains("VERSION_DOWNGRADE")) // Android wants the newer one gone first. The page has said that the button choices go with it
            {
                said = await adb.Run(60, "-s", tv, "uninstall", Pkg);
                if (Regex.IsMatch(said, @"^Success", RegexOptions.Multiline))
                {
                    said = await adb.Run(240, "-s", tv, "install", "-r", Path.Combine(Dir, "motekey.apk"));
                    if (Regex.IsMatch(said, @"^Success", RegexOptions.Multiline)) return;
                    why = Regex.Match(said, @"INSTALL_[A-Z_]+").Value;
                }
            }
            if (why == "" && Lost.IsMatch(said)) throw new Fail("MK-13", "adb: " + Clean(said));
            var code = why.Contains("INSUFFICIENT_STORAGE") ? "MK-31"
                : why.Contains("UPDATE_INCOMPATIBLE") ? "MK-33"
                : why.Contains("VERIFICATION") || why.Contains("ABORTED") || why.Contains("USER_RESTRICTED") ? "MK-32" : "MK-39";
            throw new Fail(code, why != "" ? why : "adb: " + Clean(said));
        }

        /// <summary>TCL stops new apps from starting by themselves. This allows motekey, and only motekey.</summary>
        async Task AutoStart()
        {
            // Lets motekey read the remote's name from the Bluetooth menu. 1.0.1 and older do not ask for it, and Android 11 and older do not know it
            var said = await Shell("pm grant " + Pkg + " android.permission.BLUETOOTH_CONNECT >/dev/null 2>&1; appops set " + Pkg + " AUTO_START allow; appops write-settings; appops get " + Pkg + " AUTO_START");
            // TVs without this setting answer with an error, and need nothing
            var now = Regex.Match(said, @"AUTO_START: (ignore|deny)");
            if (now.Success) throw new Fail("MK-41", now.Value);
        }

        /// <summary>Turns motekey on in Accessibility and keeps every other service that is there.</summary>
        async Task TurnOn()
        {
            if (await IsOn()) return;
            var now = await Shell("settings get secure enabled_accessibility_services");
            if (now != "" && !Regex.IsMatch(now, @"\A[\w.$/:]+\z")) throw new Fail("MK-51", "unexpected list of services");
            var others = now.Split(':').Where(s => s != "" && s != "null" && !s.StartsWith(Pkg + "/")).ToArray();
            // Taken out and put back, so that the TV starts it afresh
            await Shell(others.Length > 0 ? Put(others) : "settings delete secure enabled_accessibility_services");
            await Task.Delay(1000);
            await Shell(Put(others.Concat(new[] { Service }).ToArray()) + "; settings put secure accessibility_enabled 1");
            for (var i = 0; i < 8; i++)
            {
                await Task.Delay(1000);
                if (await IsOn()) return;
            }
            throw new Fail("MK-51", "service not bound");
        }

        static string Put(string[] services)
        {
            return "settings put secure enabled_accessibility_services '" + string.Join(":", services) + "'";
        }

        async Task<bool> IsOn()
        {
            return (await Shell("dumpsys accessibility | grep 'Bound services'")).Contains("motekey");
        }

        async Task<bool> Open()
        {
            var on = await IsOn();
            var said = await Shell("am start -n " + Pkg + "/.MainActivity");
            if (said.Contains("Error")) throw new Fail("MK-61", "am start: error");
            return on;
        }

        /// <summary>Wireless debugging goes last, because it takes our connection with it.</summary>
        public async Task TurnOff()
        {
            var said = await Shell("settings put global development_settings_enabled 0; settings get global development_settings_enabled");
            if (said != "0") throw new Fail("MK-71", "settings: " + Clean(said));
            await adb.Run(10, "-s", tv, "shell", "settings put global adb_enabled 0; settings put global adb_wifi_enabled 0");
            for (var i = 0; i < 8; i++)
            {
                if (await adb.Run(5, "-s", tv, "get-state") != "device") return;
                await Task.Delay(1000);
            }
            throw new Fail("MK-71", "debugging is still on");
        }

        /// <summary>Forgets this TV, to start again or to go on to another one.</summary>
        public async Task Forget()
        {
            tries++;
            if (tv != null) await adb.Run(5, "disconnect", tv);
            tv = host = port = TvName = null;
            usb = false;
        }

        async Task<string> Shell(string command)
        {
            var said = await adb.Run(30, "-s", tv, "shell", command);
            if (Lost.IsMatch(said)) throw new Fail("MK-13", "adb: " + Clean(said));
            return said;
        }

        /// <summary>One short line without addresses, because it can end up in a public report.</summary>
        static string Clean(string said)
        {
            said = Regex.Replace(said, @"\[?[0-9a-fA-F:.]*\d+\.\d+\.\d+\.\d+\]?(:\d+)?|\S*[0-9a-fA-F]{1,4}::?[0-9a-fA-F:]{4,}\S*", "TV");
            said = Regex.Replace(said, @"adb-[\w-]+(\.\S+)?", "TV");
            said = Regex.Replace(said, @"\s+", " ").Trim();
            return said.Length > 120 ? said.Substring(0, 120) : said == "" ? "no answer" : said;
        }

        public void Dispose()
        {
            if (adb != null) adb.Dispose();
            web.Dispose();
            // adb makes this key to prove to the TV who we are. Ours goes, one that was there before stays.
            if (!hadKey) foreach (var f in new[] { userKey, userKey + ".pub" }) Try(() => File.Delete(f));
            if (!hadHosts) Try(() => File.Delete(Hosts));
            Try(() => Directory.Delete(Path.GetDirectoryName(userKey))); // only goes when nothing else is in it
            for (var i = 0; i < 10 && Directory.Exists(Dir); i++) { if (i > 0) Thread.Sleep(200); Try(() => Directory.Delete(Dir, true)); }
        }

        static void Try(Action a)
        {
            try { a(); } catch (IOException) { } catch (UnauthorizedAccessException) { }
        }
    }
}
