using System;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Text.RegularExpressions;
using System.Threading;

/// <summary>Stands in for Google's adb with a pretend TV behind it. scenario.txt next to it says what goes wrong; tv.log holds what was asked.</summary>
static class FakeAdb
{
    static readonly string Dir = AppDomain.CurrentDomain.BaseDirectory;
    static string Get(string name, string or = "") { var f = Path.Combine(Dir, name); return File.Exists(f) ? File.ReadAllText(f) : or; }
    static void Set(string name, string value) { File.WriteAllText(Path.Combine(Dir, name), value); }

    static int Main(string[] a)
    {
        var bad = Get("scenario.txt").Trim();
        var all = string.Join(" ", a);
        if (all == "nodaemon server")
        {
            var l = new TcpListener(IPAddress.Loopback, int.Parse(Environment.GetEnvironmentVariable("ANDROID_ADB_SERVER_PORT")));
            l.Start();
            while (true) l.AcceptTcpClient().Close();
        }
        File.AppendAllText(Path.Combine(Dir, "tv.log"), all + "\n");
        Console.WriteLine(Answer(bad, all).Trim());
        return 0;
    }

    static string Answer(string bad, string all)
    {
        string tv = bad.StartsWith("usb") ? "192.168.0.24:5555" : "192.168.0.24:37045"; const string on = "adb-SERIAL123-abCDef", other = "adb-OTHER456-ghIJkl\t_adb-tls-connect._tcp\t192.168.0.9:40001\n";
        if (all == "mdns services")
            return "List of discovered mdns services\n" + (bad == "two TVs" ? other : "") + (bad == "hidden" ? "" : on + "\t_adb-tls-connect._tcp\t" + tv + "\n" + (bad == "no page" ? "" : on + "\t_adb-tls-pairing._tcp\t192.168.0.24:41235")) + (bad == "two TVs" ? "\n" + other : "");
        if (all.StartsWith("pair "))
            return all != "pair 192.168.0.24:41235 482913" ? "Failed: Wrong password or connection was dropped." : "Successfully paired to 192.168.0.24:41235 [guid=" + on + "]";
        if (bad == "usb closed" && all == "connect " + tv) return "cannot connect to " + tv + ": Connection refused";
        if (all == "connect " + tv) { if (bad != "gone") Set("connected", "1"); return bad == "gone" ? "failed to connect to " + tv : "connected to " + tv; }
        if (all.StartsWith("disconnect")) { Set("connected", ""); return ""; }
        if (Get("connected") == "" || !all.StartsWith("-s " + tv + " ")) return "error: device '" + tv + "' not found";
        all = all.Substring(("-s " + tv + " ").Length);
        if (all == "get-state" && bad.StartsWith("usb"))
        {
            Set("asked", Get("asked") + "x"); // the person needs a moment to choose Allow
            if (bad == "usb not allowed" || Get("asked").Length < 3) return "error: device unauthorized.\nThis adb server's $ADB_VENDOR_KEYS is not set";
        }
        if (all == "get-state") return "device";
        if (all.StartsWith("install -r "))
        {
            if (!File.Exists(all.Substring(11))) return "adb: failed to stat";
            if (bad == "pulled") { Set("connected", ""); return "adb: device offline"; }
            if (bad == "newer on it" && Get("removed") == "") return "Performing Streamed Install\nadb: failed to install motekey.apk: Failure [INSTALL_FAILED_VERSION_DOWNGRADE: x]";
            if (bad.StartsWith("INSTALL_")) return "Performing Streamed Install\nadb: failed to install motekey.apk: Failure [" + bad + ": x]";
            return "Performing Streamed Install\nSuccess";
        }
        if (all == "uninstall ro.razandtim.motekey") { Set("removed", "1"); return "Success"; }
        if (all.Contains("getprop")) return "55C6K\n14";
        if (all.Contains("appops")) return bad == "autostart" ? "AUTO_START: ignore" : bad == "not a TCL" ? "Error: Unknown operation string: AUTO_START" : "AUTO_START: allow";
        const string key = "secure enabled_accessibility_services";
        if (all == "shell settings get " + key) return bad == "odd list" ? "what; is this" : Get("services", "com.other/com.other.Reader");
        if (all.Contains("settings delete " + key)) { Set("services", ""); return ""; }
        var put = Regex.Match(all, "settings put " + Regex.Escape(key) + " '([^']*)'");
        if (put.Success) { Set("services", put.Groups[1].Value); return ""; }
        if (all.Contains("dumpsys accessibility")) return "Bound services:{" + (Get("services").Contains("motekey") && bad != "never on" ? "Service[label=motekey]" : "") + "}";
        if (all.Contains("am start")) return bad == "no start" ? "Error type 3" : "Starting: Intent";
        if (all.Contains("development_settings_enabled 0")) return bad == "kept on" ? "1" : "0";
        if (all.Contains("adb_wifi_enabled 0")) { if (bad != "wifi stays") Set("connected", ""); return ""; }
        return "error: the test does not know: " + all;
    }
}
