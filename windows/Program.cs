// Pomodoodle for Windows: the hand-drawn pomodoro timer in a small window.
using System;
using System.Threading;
using System.Windows.Forms;

namespace Pomodoodle
{
    static class Program
    {
        [STAThread]
        static void Main()
        {
            // only one Pomodoodle at a time: opening it again brings the window back
            using var signal = new EventWaitHandle(false, EventResetMode.AutoReset, "Pomodoodle.Show.v1", out bool first);
            if (!first)
            {
                signal.Set();
                return;
            }

            Application.SetHighDpiMode(HighDpiMode.PerMonitorV2);
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            var form = new MainForm();
            new Thread(() =>
            {
                while (signal.WaitOne())
                    form.BeginInvoke(new Action(form.BringBack));
            }) { IsBackground = true }.Start();

            Application.Run(form);
        }
    }
}
