using System;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;

namespace DinamikAdaLauncher
{
    internal static class Program
    {
        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        private static extern int MessageBox(IntPtr hWnd, string text, string caption, uint type);

        [STAThread]
        static void Main()
        {
            try
            {
                // 1. Determine project directory
                string baseDir = AppDomain.CurrentDomain.BaseDirectory;
                string projectDir = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "DinamikAda"
                );

                if (File.Exists(Path.Combine(baseDir, "main.js")))
                {
                    projectDir = baseDir;
                }
                else if (!Directory.Exists(projectDir))
                {
                    MessageBox(IntPtr.Zero, "Dinamik Ada proje klasörü bulunamadı:\n" + projectDir, "Dinamik Ada", 0x10);
                    return;
                }

                // 2. Direct Electron executable (fastest, standalone, no console/cmd dependency)
                string electronExe = Path.Combine(projectDir, "node_modules", "electron", "dist", "electron.exe");

                if (File.Exists(electronExe))
                {
                    ProcessStartInfo psi = new ProcessStartInfo
                    {
                        FileName = electronExe,
                        Arguments = $"\"{projectDir}\"",
                        WorkingDirectory = projectDir,
                        UseShellExecute = true
                    };
                    Process.Start(psi);
                    return;
                }

                // 3. Fallback to cmd.exe npm start if direct electron.exe is not found
                ProcessStartInfo fallbackPsi = new ProcessStartInfo
                {
                    FileName = "cmd.exe",
                    Arguments = "/c npm start",
                    WorkingDirectory = projectDir,
                    CreateNoWindow = true,
                    UseShellExecute = true,
                    WindowStyle = ProcessWindowStyle.Hidden
                };
                Process.Start(fallbackPsi);
            }
            catch (Exception ex)
            {
                try
                {
                    string logFile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Desktop), "dinamik_ada_error.log");
                    File.WriteAllText(logFile, ex.ToString());
                }
                catch { }

                MessageBox(IntPtr.Zero, "Dinamik Ada başlatılırken hata oluştu:\n" + ex.Message, "Hata", 0x10);
            }
        }
    }
}
