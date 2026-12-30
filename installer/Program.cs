using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Net;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace Motekey
{
    /// <summary>The window. It shows the files in ui/ and does what app.js asks for.</summary>
    static class Program
    {
        const string Home = "installer.motekey.invalid", Title = "motekey installer";
        static readonly string Temp = Path.Combine(Path.GetTempPath(), "motekey-installer-" + Process.GetCurrentProcess().Id);

        static readonly string Here = AppDomain.CurrentDomain.BaseDirectory;
        static string next; // the newer installer to start once this one is gone
        static bool updated;

        [STAThread]
        static void Main(string[] args)
        {
            updated = args.Contains("--updated");
            Task.Run(() => { for (var i = 0; i < 40 && !Update.Tidy(Here); i++) Thread.Sleep(250); }); // the old one may take a moment to close
            ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
            RemoveOld();
            try { Run(); }
            catch (Exception e) when (e is FileNotFoundException || e is DllNotFoundException) // opened inside the zip, without the files next to it
            {
                MessageBox.Show("Some of the installer's files are missing.\n\nRight-click the zip, choose Extract All, then open motekey-installer from the new folder.", Title);
            }
            if (next == null) return;
            try { Process.Start(new ProcessStartInfo(next, "--updated") { UseShellExecute = false }); }
            catch (Win32Exception) // an antivirus program may have taken it
            {
                MessageBox.Show("The new installer is here, but Windows did not open it.\n\nOpen motekey-installer again, or download it from github.com/razandtim/motekey.", Title);
            }
        }

        static Stream Resource(string name) { return Assembly.GetExecutingAssembly().GetManifestResourceStream(name); }

        /// <summary>Folders of installers that were stopped before they could tidy up.</summary>
        static void RemoveOld()
        {
            foreach (var d in Directory.GetDirectories(Path.GetTempPath(), "motekey-installer-*"))
            {
                int id;
                if (!int.TryParse(d.Substring(d.LastIndexOf('-') + 1), out id)) continue;
                try { using (Process.GetProcessById(id)) continue; } catch (ArgumentException) { } // still open, or gone
                try { Directory.Delete(d, true); } catch (IOException) { } catch (UnauthorizedAccessException) { }
            }
        }

        static void Run() // apart from Main, so that Main can say so when the WebView2 libraries are missing
        {
            Application.EnableVisualStyles();
            var ui = Path.Combine(Temp, "ui");
            Directory.CreateDirectory(ui);
            foreach (var name in Assembly.GetExecutingAssembly().GetManifestResourceNames())
            {
                var to = name.StartsWith("ui/") ? Path.Combine(ui, name.Substring(3)) : null;
                if (to != null) using (var from = Resource(name)) using (var f = File.Create(to)) from.CopyTo(f);
            }
            CoreWebView2Environment.SetLoaderDllFolderPath(AppDomain.CurrentDomain.BaseDirectory);
            using (var installer = new Installer(Path.Combine(Temp, "tv")))
            {
                try { CoreWebView2Environment.GetAvailableBrowserVersionString(); }
                catch (WebView2RuntimeNotFoundException)
                {
                    if (MessageBox.Show("This needs Microsoft's WebView2, which is not on this PC.\n\nOpen Microsoft's download page?", Title, MessageBoxButtons.YesNo) == DialogResult.Yes)
                        Process.Start("https://developer.microsoft.com/microsoft-edge/webview2/#download");
                    return;
                }
                Application.Run(new Window(installer, ui));
            }
            for (var i = 0; i < 20 && Directory.Exists(Temp); i++) // the browser lets go of its files a moment later
            {
                try { Directory.Delete(Temp, true); }
                catch (IOException) { Thread.Sleep(300); } catch (UnauthorizedAccessException) { Thread.Sleep(300); }
            }
        }

        sealed class Window : Form
        {
            readonly Installer installer;
            readonly WebView2 view = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.FromArgb(0x14, 0x21, 0x3d) };
            readonly JavaScriptSerializer json = new JavaScriptSerializer();
            CancellationTokenSource looking = new CancellationTokenSource();

            [DllImport("user32.dll")] static extern int GetDpiForWindow(IntPtr window);
            [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr window, int what, ref int value, int size);

            public Window(Installer installer, string ui)
            {
                this.installer = installer;
                Text = Title;
                BackColor = view.DefaultBackgroundColor;
                Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
                AutoScaleMode = AutoScaleMode.None;
                Controls.Add(view);
                Load += async (s, e) =>
                {
                    Fit();
                    try { await Show(ui); }
                    catch (Exception x) { MessageBox.Show("The installer could not open its window.\n\n" + x.Message, Title); Close(); }
                };
                FormClosing += (s, e) => looking.Cancel();
            }

            protected override void OnHandleCreated(EventArgs e)
            {
                base.OnHandleCreated(e);
                int dark = 1, navy = 0x2b160d; // BGR. Older versions of Windows ignore these
                DwmSetWindowAttribute(Handle, 20, ref dark, 4);
                DwmSetWindowAttribute(Handle, 35, ref navy, 4);
            }

            /// <summary>1040 by 600 at the text size of the screen we are on, 125% on many laptops. Small screens give what they have, and the page tightens up.</summary>
            void Fit()
            {
                var scale = 1f;
                try { scale = GetDpiForWindow(Handle) / 96f; } catch (EntryPointNotFoundException) { } // before Windows 10 1607
                var room = Screen.FromHandle(Handle).WorkingArea;
                ClientSize = new Size((int)(1040 * scale), (int)(600 * scale));
                Size = new Size(Math.Min(Width, room.Width), Math.Min(Height, room.Height));
                MinimumSize = new Size(Math.Min((int)(420 * scale), Width), Math.Min((int)(500 * scale), Height));
                Location = new Point(room.X + (room.Width - Width) / 2, room.Y + (room.Height - Height) / 2);
            }

            protected override void WndProc(ref Message m)
            {
                base.WndProc(ref m);
                if (m.Msg != 0x02E0) return; // moved to a screen with another text size: Windows says how large we should be there
                var r = new int[4];
                Marshal.Copy(m.LParam, r, 0, 4);
                SetBounds(r[0], r[1], r[2] - r[0], r[3] - r[1]);
            }

            async Task Show(string ui)
            {
                await view.EnsureCoreWebView2Async(await CoreWebView2Environment.CreateAsync(null, Path.Combine(Temp, "browser")));
                var web = view.CoreWebView2;
                web.Settings.AreDevToolsEnabled = web.Settings.AreDefaultContextMenusEnabled = false;
                web.Settings.IsStatusBarEnabled = web.Settings.IsZoomControlEnabled = false;
                web.SetVirtualHostNameToFolderMapping(Home, ui, CoreWebView2HostResourceAccessKind.Deny);
                web.NavigationStarting += (s, e) => e.Cancel = !e.Uri.StartsWith("https://" + Home + "/");
                web.NewWindowRequested += (s, e) => // links go to the person's own browser
                {
                    e.Handled = true;
                    if (e.Uri.StartsWith("https://github.com/razandtim/") || e.Uri.StartsWith("https://developer.android.com/")) Process.Start(e.Uri);
                };
                web.WebMessageReceived += async (s, e) =>
                {
                    if (!e.Source.StartsWith("https://" + Home + "/")) return;
                    var ask = json.Deserialize<Dictionary<string, object>>(e.WebMessageAsJson);
                    Dictionary<string, object> answer;
                    try { answer = await Do((string)ask["op"], k => ask.ContainsKey(k) ? Convert.ToString(ask[k]) : ""); }
                    catch (Fail f) { answer = new Dictionary<string, object> { { "code", f.Code }, { "said", f.Message } }; }
                    catch (OperationCanceledException) { answer = new Dictionary<string, object> { { "code", "MK-11" }, { "said", "stopped" } }; }
                    catch (Exception x) { answer = new Dictionary<string, object> { { "code", "MK-99" }, { "said", x.GetType().Name } }; }
                    answer["id"] = ask["id"];
                    if (!IsDisposed && view.CoreWebView2 != null) view.CoreWebView2.PostWebMessageAsJson(json.Serialize(answer));
                };
                web.Navigate("https://" + Home + "/index.html");
            }

            async Task<Dictionary<string, object>> Do(string op, Func<string, string> arg)
            {
                var answer = new Dictionary<string, object>();
                switch (op)
                {
                    case "info":
                        answer["version"] = Assembly.GetExecutingAssembly().GetName().Version.ToString(2);
                        answer["pc"] = Pc();
                        answer["updated"] = updated;
                        break;
                    case "releases": answer["all"] = await installer.Releases(); break;
                    case "history":
                        var history = await installer.History();
                        if (!history.Contains("\n## " + Assembly.GetExecutingAssembly().GetName().Version.ToString(2) + ",")) using (var r = new StreamReader(Resource("CHANGELOG.md"))) history = r.ReadToEnd(); // offline, or GitHub does not know this version yet: ours
                        answer["all"] = history;
                        break;
                    case "use": installer.Use(arg("version")); break;
                    case "prepare": await installer.Prepare(); break;
                    case "find":
                        StopLooking();
                        answer["found"] = await installer.Find(looking.Token);
                        break;
                    case "address": StopLooking(); installer.Address(arg("ip"), arg("port")); break;
                    case "usb": StopLooking(); installer.UsbAddress(arg("ip")); break;
                    case "pair": await installer.Pair(arg("code"), arg("port")); break;
                    case "step":
                        answer["on"] = await installer.Step(int.Parse(arg("n")));
                        answer["tv"] = installer.TvName;
                        answer["app"] = installer.Version;
                        break;
                    case "off": await installer.TurnOff(); break;
                    case "forget": StopLooking(); await installer.Forget(); break;
                    case "update":
                        next = await installer.GetInstaller(arg("url"), arg("digest"), Here);
                        Close(); // Main starts the new one
                        break;
                    case "close": Close(); break;
                }
                return answer;
            }

            void StopLooking() { looking.Cancel(); looking = new CancellationTokenSource(); }

            static string Pc()
            {
                using (var k = Microsoft.Win32.Registry.LocalMachine.OpenSubKey(@"SOFTWARE\Microsoft\Windows NT\CurrentVersion"))
                {
                    int build;
                    int.TryParse(Convert.ToString(k.GetValue("CurrentBuildNumber")), out build);
                    return "Windows " + (build >= 22000 ? "11" : "10") + ", build " + build;
                }
            }
        }
    }
}
