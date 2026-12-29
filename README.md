# 零界 · 整合版（LingJie-Merged）

以 [lingjie-agent-hub](https://github.com/Wraithborn/lingjie-agent-hub) v1.0.9 的 WinForms 界面与集成器为基座，整合其他开源项目的有效内容形成的自有版本。

- 外壳：C# WinForms 单文件 EXE，界面沿用零界（左侧六端导航 + 信息卡 + 一键集成/校验/还原/导出日志）。
- 新增端：**Claude Code**（CLAUDE.md 托管指令块，来自 ZERO-X 的安装脚本与指令集）。
- DSH 端：内置预设引擎的提示词、知识库、专家编队、拒绝词表升级为 **Minglink/dsh-infinite-gen-n v3.1.9** 的内容（N2.md 145KB → 191KB，25 专家，11 主题知识，新词表）。
- 更新检查地址已改指本仓库，避免被上游版本覆盖。
- 版本：`v1.0.0`。

每个上游仓库的取舍与证据见 [INTEGRATION.md](./INTEGRATION.md)，第三方许可见 [THIRD-PARTY-NOTICES.md](./THIRD-PARTY-NOTICES.md)。

## 下载

[LingJie-Merged-v1.0.0.exe](https://github.com/lenlanF/lingjie-agent-hub-merged/releases/download/v1.0.0/LingJie-Merged-v1.0.0.exe)（44.97 MB，SHA256 `2d6a201cdd91de670105f4016b8fe47518db9b7afabeedbe9ed944831f16837c`）

## 界面

左侧依次为 DeepSeek Harness、WorkBuddy、Antigravity、Codex CLI、Claude Code、豆包桌面端、依赖环境与工具。每端都有「一键集成 / 校验状态 / 选目录 / 还原 / 打开程序」。

## 构建

需要：Windows 10/11、.NET SDK 8+（编译 net48 目标）、Node.js 20+、Python 3.10+（只用于解出基座载荷）、`curl` 与 `tar`。

```bash
node tools/build.mjs
# 或分步：
node tools/fetch.mjs
python tools/extract_payload.py .cache/LingJie-v1.0.9.exe .cache/payload.zip
mkdir -p .cache/payload && tar -xf .cache/payload.zip -C .cache/payload
node tools/integrate.mjs
dotnet publish src/AgentCompatHub/AgentCompatHub.csproj -c Release -o dist/base --nologo
node tools/pack.mjs
```

产物：`dist/LingJie-Merged-v1.0.0.exe`。构建时从上游拉取基座发行版与素材到 `.cache/`（不提交到仓库）。

## 使用

1. 双击 EXE，左侧选目标端，点「一键集成」。
2. 「校验状态」复核落盘结果；「还原」回滚；「导出诊断日志」用于排障。
3. 命令行自检：`LingJie-Merged-v1.0.0.exe --self-check`，在同目录生成 `self-check-report.txt`。

## 注意

- 集成会修改目标客户端的配置（DSH 会写入插件与宿主补丁；Claude Code 会写 `~/.claude/CLAUDE.md`），每次写入前都会备份，可用「还原」回滚。
- DSH 端首次集成前请完全退出 DSH 客户端。
- 本版只做了构建与只读自检、Claude 脚本在临时目录的注入/卸载实测；DSH 端的完整在线集成未在本机实跑，请按需先备份。

## 许可

本项目自身代码以 MIT 发布（见 [LICENSE](./LICENSE)）。内置或构建时拉取的第三方内容（Minglink 提示词与知识库、ZERO-X 脚本与指令集等）遵循各自原许可，见 [THIRD-PARTY-NOTICES.md](./THIRD-PARTY-NOTICES.md)。
