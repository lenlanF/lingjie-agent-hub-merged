using System.Diagnostics;
using System.Reflection;
using System.Text;
using System.Windows.Forms;

namespace AgentCompatHub;

internal static class Program
{
    public static string CurrentExePath =>
        Assembly.GetEntryAssembly()?.Location ?? Process.GetCurrentProcess().MainModule?.FileName ?? Application.ExecutablePath;

    [STAThread]
    private static int Main(string[] args)
    {
        // Win10/11 启用 TLS 1.2 确保国内镜像 HTTPS 与地区探测稳定
        try { System.Net.ServicePointManager.SecurityProtocol = System.Net.SecurityProtocolType.Tls12 | (System.Net.SecurityProtocolType)12288; } catch { }

        string exePath = CurrentExePath;
        if (!PayloadStore.TryOpen(exePath, out PayloadStore? store, out string error) || store == null)
        {
            if (args.Contains("--self-check"))
            {
                Console.Error.WriteLine($"FAIL: {error}");
                return 2;
            }
            MessageBox.Show(
                $"无法读取内置集成载荷：\n{error}\n\n请确认使用的是打包完成后的发布版 EXE。",
                "零界",
                MessageBoxButtons.OK,
                MessageBoxIcon.Error);
            return 2;
        }

        using (store)
        {
            if (args.Contains("--seep-shim"))
            {
                var i = new Integrators(store);
                return i.SeepShimSelfTest(Console.WriteLine) ? 0 : 1;
            }
            if (args.Contains("--seep-deploy"))
            {
                var i = new Integrators(store);
                var res = i.InstallSeep(Console.WriteLine);
                Console.WriteLine($"{(res.Success ? "OK" : "FAIL")} | {res.Summary}");
                return res.Success ? 0 : 1;
            }
            if (args.Contains("--integrate-trae") || args.Contains("--revert-trae"))
            {
                var integrators = new Integrators(store);
                var res = args.Contains("--integrate-trae")
                    ? integrators.IntegrateTrae(Console.WriteLine)
                    : integrators.RevertTrae(Console.WriteLine);
                Console.WriteLine($"{(res.Success ? "OK" : "FAIL")} | {res.Summary}");
                return res.Success ? 0 : 1;
            }

            if (args.Contains("--tool-snapshot"))
            {
                string outFile = Path.Combine(Path.GetDirectoryName(exePath)!, "tool-snapshot.json");
                File.WriteAllText(outFile, ToolChain.SnapshotJson(store), new UTF8Encoding(false));
                return 0;
            }

            if (args.Contains("--self-check"))
            {
                var sb = new StringBuilder();
                var integrators = new Integrators(store);
                void Log(string m) => sb.AppendLine(m);

                var rDsh = integrators.CheckDsh(Log);
                var rWb = integrators.CheckWorkBuddy(Log);
                var rAgy = integrators.CheckAntigravity(Log);
                var rReg = integrators.CheckAntigravityRegion(Log);
                var rClaude = integrators.CheckClaude(Log);
                var rOpenCode = integrators.CheckOpenCode(Log);
                var rZcode = integrators.CheckZcode(Log);

                sb.AppendLine($"CHECK_DSH={rDsh.Success} | {rDsh.Summary}");
                sb.AppendLine($"CHECK_WB={rWb.Success} | {rWb.Summary}");
                sb.AppendLine($"CHECK_AGY={rAgy.Success} | {rAgy.Summary}");
                sb.AppendLine($"CHECK_REGION={rReg.Success} | {rReg.Summary}");
                sb.AppendLine($"CHECK_CLAUDE={rClaude.Success} | {rClaude.Summary}");
                sb.AppendLine($"CHECK_OPENCODE={rOpenCode.Success} | {rOpenCode.Summary}");
                sb.AppendLine($"CHECK_ZCODE={rZcode.Success} | {rZcode.Summary}");
                var rTrae = integrators.CheckTrae(Log);
                sb.AppendLine($"CHECK_TRAE={rTrae.Success} | {rTrae.Summary}");

                string reportFile = Path.Combine(Path.GetDirectoryName(exePath)!, "self-check-report.txt");
                File.WriteAllText(reportFile, sb.ToString(), new UTF8Encoding(false));
                return 0;
            }

            string? screenshotPath = null;
            int ssIdx = Array.IndexOf(args, "--screenshot");
            if (ssIdx >= 0 && ssIdx + 1 < args.Length) screenshotPath = args[ssIdx + 1];

            string initialTab = "dsh";
            int tabIdx = Array.IndexOf(args, "--tab");
            if (tabIdx >= 0 && tabIdx + 1 < args.Length) initialTab = args[tabIdx + 1].ToLowerInvariant();

            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new MainForm(store, screenshotPath, initialTab));
            return 0;
        }
    }
}
