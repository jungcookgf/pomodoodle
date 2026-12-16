// The window: no title bar of its own (the drawn card has one), rounded corners, the page inside.
// Talks with the page like the Mac app does: drag, minimize, close, keep on top, size, and the end of the timer.
using System;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace Pomodoodle
{
    sealed class MainForm : Form
    {
        static readonly Color Pink = Color.FromArgb(0xF6, 0xD3, 0xC9);
        static readonly string Dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Pomodoodle");
        readonly WebView2 view = new() { Dock = DockStyle.Fill, DefaultBackgroundColor = Pink };
        readonly System.Windows.Forms.Timer endTimer = new();

        public MainForm()
        {
            Text = "Pomodoodle";
            using (var s = Assembly.GetExecutingAssembly().GetManifestResourceStream("Pomodoodle.ico")!) Icon = new Icon(s);
            FormBorderStyle = FormBorderStyle.None;
            StartPosition = FormStartPosition.Manual;
            BackColor = Pink;
            TopMost = true;
            Controls.Add(view);
            endTimer.Tick += (_, _) => TimeUp();
        }

        // shadow, and minimize from the taskbar works even without a title bar
        protected override CreateParams CreateParams
        {
            get
            {
                var cp = base.CreateParams;
                cp.ClassStyle |= 0x00020000; // CS_DROPSHADOW
                cp.Style |= 0x00020000; // WS_MINIMIZEBOX
                return cp;
            }
        }

        protected override void OnHandleCreated(EventArgs e)
        {
            base.OnHandleCreated(e);
            int round = 2; // rounded corners on Windows 11
            DwmSetWindowAttribute(Handle, 33, ref round, sizeof(int));
        }

        protected override async void OnLoad(EventArgs e)
        {
            base.OnLoad(e);
            ClientSize = new Size(Px(392), Px(560));
            var wa = Screen.PrimaryScreen!.WorkingArea;
            Location = new Point(wa.Right - Width - Px(24), wa.Top + Px(24)); // top right, like a sticky note
            await StartPage();
        }

        int Px(double css) => (int)Math.Round(css * DeviceDpi / 96.0);

        public void BringBack()
        {
            if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal;
            Show();
            Activate();
        }

        // ---------- the page ----------

        async Task StartPage()
        {
            string web = Path.Combine(Dir, "web");
            CopyWebFiles(web);
            try
            {
                var env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Dir, "WebView2"));
                await view.EnsureCoreWebView2Async(env);
            }
            catch (WebView2RuntimeNotFoundException)
            {
                MessageBox.Show("Pomodoodle needs Microsoft Edge WebView2 (free, already on most Windows 10/11 PCs).\n\nOr use it in your browser: https://jungcookgf.github.io/pomodoodle/",
                    "Pomodoodle", MessageBoxButtons.OK, MessageBoxIcon.Information);
                Close();
                return;
            }
            var core = view.CoreWebView2;
            core.Settings.AreDevToolsEnabled = false;
            core.Settings.IsStatusBarEnabled = false;
            core.Settings.AreDefaultContextMenusEnabled = false;
            core.SetVirtualHostNameToFolderMapping("pomodoodle.local", web, CoreWebView2HostResourceAccessKind.Allow);
            core.WebMessageReceived += (_, e) => OnMessage(e.WebMessageAsJson);
            core.NewWindowRequested += (_, e) =>
            {
                e.Handled = true;
                try { System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(e.Uri) { UseShellExecute = true }); } catch { }
            };
            core.NavigationCompleted += (_, e) => SelfTest.Report(core, e.IsSuccess);
            core.Navigate("https://pomodoodle.local/index.html");
        }

        // the page files live inside the .exe; they are copied next to the app's data on every start
        static void CopyWebFiles(string to)
        {
            var asm = Assembly.GetExecutingAssembly();
            foreach (string name in asm.GetManifestResourceNames())
            {
                if (!name.StartsWith("web/")) continue;
                string file = Path.Combine(to, name.Substring(4).Replace('/', Path.DirectorySeparatorChar));
                Directory.CreateDirectory(Path.GetDirectoryName(file)!);
                using var src = asm.GetManifestResourceStream(name)!;
                using var dst = File.Create(file);
                src.CopyTo(dst);
            }
        }

        void OnMessage(string json)
        {
            using var doc = JsonDocument.Parse(json);
            var m = doc.RootElement;
            switch (m.GetProperty("type").GetString())
            {
                case "drag":
                    ReleaseCapture();
                    SendMessage(Handle, 0xA1 /* WM_NCLBUTTONDOWN */, (IntPtr)2 /* HTCAPTION */, IntPtr.Zero);
                    break;
                case "close":
                    Close();
                    break;
                case "minimize":
                    WindowState = FormWindowState.Minimized;
                    break;
                case "pin":
                    TopMost = !m.TryGetProperty("on", out var on) || on.GetBoolean();
                    break;
                case "size":
                    var top = Top;
                    ClientSize = new Size(Px(m.GetProperty("w").GetDouble()), Px(m.GetProperty("h").GetDouble()));
                    Top = top;
                    break;
                case "schedule":
                    double ms = m.GetProperty("endsAt").GetDouble() - DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
                    endTimer.Stop();
                    endTimer.Interval = (int)Math.Clamp(ms, 1, int.MaxValue);
                    endTimer.Start();
                    break;
                case "cancel":
                    endTimer.Stop();
                    break;
            }
        }

        // the page in a minimized window can sleep: the app keeps the time and wakes it at the end
        void TimeUp()
        {
            endTimer.Stop();
            _ = view.CoreWebView2?.ExecuteScriptAsync("window.pdNative && window.pdNative.tick()");
            if (WindowState == FormWindowState.Minimized || !ContainsFocus)
            {
                var info = new FLASHWINFO { cbSize = (uint)Marshal.SizeOf<FLASHWINFO>(), hwnd = Handle, dwFlags = 3 | 12 /* all, until focused */, uCount = 5 };
                FlashWindowEx(ref info);
            }
        }

        [StructLayout(LayoutKind.Sequential)]
        struct FLASHWINFO { public uint cbSize; public IntPtr hwnd; public uint dwFlags; public uint uCount; public uint dwTimeout; }

        [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int value, int size);
        [DllImport("user32.dll")] static extern bool ReleaseCapture();
        [DllImport("user32.dll")] static extern IntPtr SendMessage(IntPtr hWnd, int msg, IntPtr wParam, IntPtr lParam);
        [DllImport("user32.dll")] static extern bool FlashWindowEx(ref FLASHWINFO info);
    }

    /// <summary>For the automatic check on GitHub: Pomodoodle.exe --selftest file.txt writes what the page shows.</summary>
    static class SelfTest
    {
        public static async void Report(CoreWebView2 core, bool ok)
        {
            var args = Environment.GetCommandLineArgs();
            int i = Array.IndexOf(args, "--selftest");
            if (i < 0 || i + 1 >= args.Length) return;
            await Task.Delay(4000);
            string text = await core.ExecuteScriptAsync(
                "document.title + ' | ' + document.getElementById('time').textContent + ' | ' + document.getElementById('label').textContent + ' | native=' + document.documentElement.className");
            File.WriteAllText(args[i + 1], $"loaded={ok}\n{text}\n");
        }
    }
}
