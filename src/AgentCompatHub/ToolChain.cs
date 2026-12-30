using System.Diagnostics;
using System.Text;
using System.Web.Script.Serialization;

namespace AgentCompatHub;

/// <summary>
/// 工具链路能力快照与审计（参考 dylix 的分层注册表、预检错误分类与 256 条审计上限思路，独立实现）。
/// 快照只记录工具路径、来源与失败码；不记录日志正文、密钥或卡密。
/// </summary>
internal sealed record ToolCapability(
    string Key, string Label, string Role,
    bool Found, string Path, string Source,
    string ProbeRoot, string HitFile, string Code, string Recovery);

internal static class ToolChain
{
    private static readonly JavaScriptSerializer Ser = new();

    private static string AuditPath => Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
        "AgentCompatHub", "audit.jsonl");

    public static void AppendAudit(string action, string target, bool ok, string code, string detail = "")
    {
        try
        {
            string path = AuditPath;
            Directory.CreateDirectory(Path.GetDirectoryName(path)!);
            var lines = File.Exists(path)
                ? File.ReadAllLines(path, Encoding.UTF8).Where(l => !string.IsNullOrWhiteSpace(l)).ToList()
                : new List<string>();
            // 最多保留最近 256 条，避免长期运行无限增长
            while (lines.Count >= 256) lines.RemoveAt(0);
            var rec = new Dictionary<string, object>
            {
                ["ts"] = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
                ["action"] = action,
                ["target"] = target,
                ["ok"] = ok,
                ["code"] = code ?? "",
                ["detail"] = (detail ?? "").Length > 300 ? detail.Substring(0, 300) : (detail ?? "")
            };
            lines.Add(Ser.Serialize(rec));
            File.WriteAllLines(path, lines, new UTF8Encoding(false));
        }
        catch { }
    }

    public static string RecentAuditText(int max = 20)
    {
        try
        {
            if (!File.Exists(AuditPath)) return "";
            var lines = File.ReadAllLines(AuditPath, Encoding.UTF8).Where(l => !string.IsNullOrWhiteSpace(l)).ToList();
            return string.Join(Environment.NewLine, lines.Skip(Math.Max(0, lines.Count - max)));
        }
        catch { return ""; }
    }

    private static string SafeHit(string probeRoot, string foundPath)
    {
        if (string.IsNullOrEmpty(foundPath)) return "";
        if (!string.IsNullOrEmpty(probeRoot) &&
            foundPath.StartsWith(probeRoot, StringComparison.OrdinalIgnoreCase))
            return foundPath.Substring(probeRoot.Length).TrimStart('\\', '/');
        return foundPath;
    }

    public static List<ToolCapability> Snapshot(PayloadStore store)
    {
        string tools = store.ToolsDir;
        string engines = Path.Combine(tools, "engines");
        string ext = Path.Combine(tools, "ext");
        var defs = new[]
        {
            ("node", "Node.js 22+", "DSH / Antigravity", "missing_runtime", "从依赖页勾选 Node.js 一键安装，或安装 Node 22+ 后重开本程序"),
            ("python", "Python 3.10+", "WorkBuddy / DSH", "missing_runtime", "从依赖页勾选 Python 一键安装，或安装 Python 3.10+ 后重开本程序"),
            ("java", "Java JDK 17+", "jadx / apktool / ghidra", "missing_runtime", "安装 JDK 17+，或把 E:\\tools\\jdk\\bin 加入工具目录"),
            ("rea", "REA 反编译引擎", "DSH REA 技能", "missing_tool", "将 rea-agents 放到 tools\\engines\\rea\\node_modules\\ 下，或把 rea.cmd 加入 PATH"),
            ("mobile", "移动端工具", "adb / aapt2 / jadx / apktool", "missing_tool", "把 adb.exe / jadx.bat / apktool.jar 放到 tools\\ext 或加入 PATH"),
            ("native", "原生/.NET 工具", "r2 / die / x64dbg / dnSpy", "missing_tool", "把工具放到 tools\\ext 下对应子目录，或加入 PATH"),
        };
        var list = new List<ToolCapability>();
        foreach (var (key, label, role, code, recovery) in defs)
        {
            (bool found, string path, string source) = key switch
            {
                "node" => store.ResolveNodeExe(),
                "python" => store.ResolvePythonExe(),
                "java" => store.ResolveJavaExe(),
                "rea" => store.ResolveReaEngine(),
                "mobile" => store.ResolveMobileTools(),
                _ => store.ResolveNativeTools(),
            };
            string root = key == "rea" ? engines : (key == "mobile" || key == "native") ? ext : tools;
            list.Add(new ToolCapability(key, label, role, found, path, source, root,
                SafeHit(root, path), found ? "" : code, found ? "" : recovery));
        }
        // 逆向工作台（Seep-Reverse-Lab，GPL-3.0，不随包分发）：只探测与引导
        string user = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
        string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        string? seep = null;
        foreach (string c in new[] { Path.Combine(store.ToolsDir, "seep"), Path.Combine(user, ".pi", "agent"), Path.Combine(user, "seep-kit"), Path.Combine(local, "seep"), Path.Combine(user, ".seep"), Path.Combine(local, "AgentCompatHub", "Seep-Reverse-Lab") })
        {
            if (Directory.Exists(c)) { seep = c; break; }
        }
        list.Add(new ToolCapability("seep", "逆向工作台 (Seep)", "MCP: radare2/jadx/apktool/frida",
            seep != null, seep ?? "", seep != null ? "本机目录" : "", Path.Combine(user, ".pi"), "",
            seep != null ? "" : "not_installed",
            seep != null ? "" : "未安装：依赖页「工具目录 ▾」→ 逆向工作台 (Seep) 一键部署，或运行仓库 tools/deploy-seep.ps1（约 230MB，GPL-3.0，不随本包分发）"));
        return list;
    }

    public static string SnapshotJson(PayloadStore store)
    {
        var rows = Snapshot(store).Select(c => new Dictionary<string, object>
        {
            ["key"] = c.Key, ["label"] = c.Label, ["role"] = c.Role,
            ["found"] = c.Found, ["path"] = c.Path, ["source"] = c.Source,
            ["probeRoot"] = c.ProbeRoot, ["hit"] = c.HitFile,
            ["code"] = c.Code, ["recovery"] = c.Recovery
        }).ToArray();
        return Ser.Serialize(new Dictionary<string, object>
        {
            ["toolsDir"] = store.ToolsDir,
            ["ready"] = rows.Count(r => (bool)r["found"]),
            ["total"] = rows.Length,
            ["capabilities"] = rows
        });
    }
}