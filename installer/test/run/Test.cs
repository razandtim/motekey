using System;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Motekey;

/// <summary>Runs the installer against the pretend TV: dotnet run --project test/run -- folder-of-the-fake</summary>
static class Test
{
    static string fake;
    static int failed;
    static readonly SemaphoreSlim free = new SemaphoreSlim(4); // more at once and a small PC is too slow to answer in time

    static async Task<int> Main(string[] a)
    {
        fake = Path.GetFullPath(a[0]);
        await Task.WhenAll(
            Try("", "on"), Try("not a TCL", "on"), Try("two TVs", "on"), Try("", "on", byHand: true), Try("hidden", "on", byHand: true), Try("usb", "on"), Try("usb not allowed", "MK-14 adb: device unauthorized"), Try("usb closed", "MK-13 adb: cannot connect to TV"),
            Try("no page", "MK-11 adb: the code page is not open on the TV"), Try("", "MK-12", code: "111111"), Try("gone", "MK-13 adb: failed to connect to TV"),
            Try("INSTALL_FAILED_INSUFFICIENT_STORAGE", "MK-31"), Try("INSTALL_FAILED_VERIFICATION_FAILURE", "MK-32"),
            Try("INSTALL_FAILED_UPDATE_INCOMPATIBLE", "MK-33"), Try("INSTALL_FAILED_INTERNAL_ERROR", "MK-39 INSTALL_FAILED_INTERNAL_ERROR"),
            Try("pulled", "MK-13 adb: adb: device offline"), Try("autostart", "MK-41 AUTO_START: ignore"), Try("never on", "MK-51"), Try("odd list", "MK-51"),
            Try("no start", "MK-61"), Try("kept on", "MK-71"), Try("newer on it", "on", use: "1.0"), Try("newer on it", "MK-39 INSTALL_FAILED_VERSION_DOWNGRADE"), Try("", "MK-22 HTTP error 404", use: "0.9.9"), Try("", "MK-22 no such version", use: "1.0/../x"), Try("", "MK-22 HTTP error 404", use: "0.9-beta.9"), Try("", "MK-22 HTTP error 404", use: "0.9-beta.9.1"), Try("", "MK-22 no such version", use: "1.0-beta.x"), Try("wifi stays", "MK-71"), Address(),
            Downloads("busy twice", "hello after 3", "504", "503", "200"), Downloads("busy for long", "MK-22 HTTP error 504 after 3", "504", "504", "504", "200"),
            Downloads("not there", "MK-22 HTTP error 404 after 1", "404", "200"), Downloads("cut off", "hello after 2", "cut", "200"));
        Swaps();
        Console.WriteLine(failed == 0 ? "installer tests OK" : failed + " failed");
        return failed;
    }

    static async Task Try(string scenario, string want, string code = "482913", bool byHand = false, string use = "")
    {
        await free.WaitAsync();
        try { await Run(scenario, want, code, byHand, use); } finally { free.Release(); }
    }

    static async Task Run(string scenario, string want, string code, bool byHand, string use)
    {
        var dir = Path.Combine(Path.GetTempPath(), "motekey-test-" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(dir + "-tv");
        foreach (var f in Directory.GetFiles(fake)) File.Copy(f, Path.Combine(dir + "-tv", Path.GetFileName(f)));
        File.WriteAllText(Path.Combine(dir + "-tv", "scenario.txt"), scenario);
        string got;
        using (var i = new Installer(dir, Path.Combine(dir + "-tv", "adb")))
        {
            try
            {
                i.Use(use);
                var tvs = 0;
                var viaUsb = scenario.StartsWith("usb");
                if (viaUsb) i.UsbAddress("192.168.0.24"); else if (byHand) i.Address("192.168.0.24", "37045"); else tvs = await i.Find(CancellationToken.None);
                if (!viaUsb) await i.Pair(code, byHand ? "41235" : "");
                var on = true;
                for (var n = 0; n < 6; n++) on = await i.Step(n);
                await i.TurnOff();
                got = on ? "on" : "off";
                if (use != "" && i.Version != use) got += " but it is version " + i.Version;
                if (!byHand && !viaUsb && tvs != (scenario == "two TVs" ? 2 : 1)) got += " but it found " + tvs + " TVs";
                if (i.TvName != "55C6K, Android 14") got += " but TV is " + i.TvName;
            }
            catch (Fail f) { got = f.Code + " " + f.Message; }
        }
        var log = File.Exists(Path.Combine(dir + "-tv", "tv.log")) ? File.ReadAllText(Path.Combine(dir + "-tv", "tv.log")) : "";
        if (log.Contains("uninstall") != (scenario == "newer on it" && use != "")) got += " but motekey was " + (log.Contains("uninstall") ? "" : "not ") + "removed";
        if (want == "on")
        {
            var services = File.ReadAllText(Path.Combine(dir + "-tv", "services"));
            if (services != "com.other/com.other.Reader:ro.razandtim.motekey/ro.razandtim.motekey.KeyService") got += " but services are " + services;
            if (log.Split('\n').Count(l => l.Contains("AUTO_START")) != 1) got += " but AUTO_START was set more than once";
        }
        if (Directory.Exists(dir)) got += " but its folder is still there";
        if (got.Contains("192.168") || got.Contains("SERIAL") || got.Contains("482913")) got += " but that is private";
        Say((scenario == "" ? "all well" : scenario) + (byHand ? ", by hand" : "") + (use != "" ? ", version " + use : ""), got, want);
        for (var n = 0; ; n++) // Windows holds a program's file for a moment after it ends. One that still runs after 5 seconds fails the test
            try { Directory.Delete(dir + "-tv", true); break; }
            catch (UnauthorizedAccessException) when (n < 20) { await Task.Delay(250); }
            catch (IOException) when (n < 20) { await Task.Delay(250); }
    }

    /// <summary>The installer's own update: all files or none.</summary>
    static void Swaps()
    {
        var root = Path.Combine(Path.GetTempPath(), "motekey-test-" + Guid.NewGuid().ToString("N"));
        Func<string, string[], string> run = (what, inZip) =>
        {
            var dir = Path.Combine(root, what); Directory.CreateDirectory(dir);
            foreach (var f in new[] { "motekey-installer.exe", "WebView2Loader.dll", "holiday.jpg" }) File.WriteAllText(Path.Combine(dir, f), "old");
            if (what == "one file stuck") Directory.CreateDirectory(Path.Combine(dir, "WebView2Loader.dll.motekey-old")); // cannot be deleted as a file, so the swap stops halfway
            var zip = Path.Combine(root, what + ".zip");
            using (var z = ZipFile.Open(zip, ZipArchiveMode.Create))
                foreach (var f in inZip) using (var w = new StreamWriter(z.CreateEntry(f).Open())) w.Write("new");
            if (what == "damaged") File.WriteAllText(zip, "not a zip");
            string got;
            try { got = Path.GetFileName(Update.Swap(zip, dir)); Update.Tidy(dir); } catch (Fail f) { got = f.Code; }
            return got + " " + string.Join(" ", Directory.GetFiles(dir).OrderBy(f => f, StringComparer.Ordinal).Select(f => Path.GetFileName(f) + "=" + File.ReadAllText(f)));
        };
        const string before = "MK-81 WebView2Loader.dll=old holiday.jpg=old motekey-installer.exe=old";
        Say("update", run("update", new[] { "motekey-installer.exe", "WebView2Loader.dll", "more.dll" }), "motekey-installer.exe WebView2Loader.dll=new holiday.jpg=old more.dll=new motekey-installer.exe=new");
        Say("update, one file stuck", run("one file stuck", new[] { "motekey-installer.exe", "WebView2Loader.dll" }), before);
        Say("update, damaged", run("damaged", new[] { "motekey-installer.exe" }), before);
        Say("update, outside the folder", run("outside", new[] { "motekey-installer.exe", "../evil.exe" }), before);
        Say("update, no installer in it", run("empty", new[] { "readme.txt" }), before);
        if (File.Exists(Path.Combine(root, "evil.exe"))) Say("update, outside the folder", "written", "refused");
        Directory.Delete(root, true);
        using (var i = new Installer(Path.Combine(Path.GetTempPath(), "motekey-test-" + Guid.NewGuid().ToString("N")), "adb"))
            foreach (var url in new[] { "https://example.com/motekey-installer.zip", "https://github.com/razandtim/motekey/releases/download/v1/other.zip" })
                try { i.GetInstaller(url, "sha256:" + new string('0', 64), root).GetAwaiter().GetResult(); Say(url, "accepted", "MK-81"); }
                catch (Fail f) { Say(url, f.Code + " " + f.Message, "MK-81 not our download"); }
    }

    /// <summary>Downloads from a small server here that gives these answers, one after the other.</summary>
    static async Task Downloads(string what, string want, params string[] answers)
    {
        var server = new System.Net.Sockets.TcpListener(System.Net.IPAddress.Loopback, 0);
        server.Start();
        int asked = 0;
        var serve = Task.Run(async () =>
        {
            foreach (var answer in answers)
                using (var c = await server.AcceptTcpClientAsync())
                {
                    asked++;
                    var s = c.GetStream();
                    await s.ReadAsync(new byte[4096], 0, 4096);
                    var body = answer == "200" ? "hello" : "no";
                    var text = "HTTP/1.1 " + (answer == "cut" ? "200" : answer) + " X\r\nContent-Length: " + (answer == "cut" ? 5 : body.Length) + "\r\nConnection: close\r\n\r\n" + body;
                    await s.WriteAsync(System.Text.Encoding.ASCII.GetBytes(text), 0, text.Length);
                }
        });
        var file = Path.GetTempFileName();
        using (var i = new Installer(Path.Combine(Path.GetTempPath(), "motekey-test-" + Guid.NewGuid().ToString("N")), "adb"))
        {
            string got;
            try { await i.Download("http://127.0.0.1:" + ((System.Net.IPEndPoint)server.LocalEndpoint).Port + "/x", file, "MK-22"); got = File.ReadAllText(file); }
            catch (Fail f) { got = f.Code + " " + f.Message; }
            Say("download, " + what, got + " after " + asked, want);
        }
        server.Stop();
        File.Delete(file);
    }

    static async Task Address()
    {
        await Task.Yield();
        foreach (var bad in new[] { "tv.local:1", "192.168.0.24:0", "192.168.0.24:99999", "192.168.0.24; reboot:5" })
            using (var i = new Installer(Path.Combine(Path.GetTempPath(), "motekey-test-" + Guid.NewGuid().ToString("N")), "adb"))
                try { i.Address(bad.Substring(0, bad.LastIndexOf(':')), bad.Substring(bad.LastIndexOf(':') + 1)); Say(bad, "accepted", "MK-11"); }
                catch (Fail f) { Say(bad, f.Code, "MK-11"); }
    }

    static void Say(string what, string got, string want)
    {
        var ok = got == want || want.StartsWith("MK") && got.StartsWith(want) && !got.Contains(" but ");
        if (!ok) Interlocked.Increment(ref failed);
        Console.WriteLine((ok ? "ok    " : "FAIL  ") + what + ": " + got + (ok ? "" : ", expected " + want));
    }
}
