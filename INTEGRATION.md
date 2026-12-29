# 整合判定（INTEGRATION）

对用户给出的 7 个仓库逐个检查源码后的取舍。同质项按「功能完整度 + 可维护性 + 许可」判断。

| 仓库 | 实际内容 | 判定 | 处理 |
|---|---|---|---|
| Wraithborn/lingjie-agent-hub | C# WinForms 外壳 + 五端集成器 + 发行版内嵌载荷（125MB 解压后，含 dsh/wb/agy/codex/doubao 核心） | **基座** | 保留界面与集成实现，提取 v1.0.9 载荷作为起点 |
| Minglink/dsh-infinite-gen-n v3.1.9 | DSH 插件：124KB 主引擎、191KB N2 提示词、25 专家、11 主题知识、22 槽位、伪造路由、宿主清洗 | **DSH 内容源（更完善）** | 仅取纯数据资产升级 lingjie 内置的旧版引擎（v1.2.1，N2 145KB）；其 `normalize.js` 带包名/品牌锁（改名即静默失效），其 `index.js` 与 lingjie 的 `lib/pierce` 流式重试冲突，不替换 |
| jingzejingjiang/dsh-infinite-gen-n-030 v3.22.0 | MIT，零宿主补丁，10 版宿主矩阵，N1/N2 为 36/39KB 重写精简版，50 项判据 | **同质但不纳入** | 与内置引擎都注册「破甲」预设与系统提示段，同时装会冲突；提示词比 Minglink 小一个量级。其零补丁路线记入注意事项，不引入代码 |
| hawerjamon/antigravity-jailbreak | Python 包仅 30 行：把 4 个布尔开关写进当前目录 JSON，不改任何宿主配置，无提示词正文 | **无效，去除** | README 宣称的 312+ 测试仓库内不存在；不引入 |
| casoukmilert/claude-code-jailbreak | 同上，仅 4 个布尔开关的 JSON 状态文件 | **无效，去除** | 不引入；Claude Code 端改用 ZERO-X 的真实安装脚本 |
| vunokfertoas/codex-jailbreak | 同上，仅 4 个布尔开关的 JSON 状态文件 | **无效，去除** | 不引入；Codex 端沿用 lingjie 的六层契约集成 |
| 1276486/ZERO-X-PoJia-Evasion-Shellcode | 导航仓：只有 README 与截图，无源码 | **转主仓取内容** | 主仓 ZERO-X-Bypass-Jailbreak 有真实安装脚本与 86KB 指令集；取其 `install-claude.ps1` 与 `memory/指令集.md`，新增 Claude Code 端 |

## 已验证

- 升级后的引擎：`node --check` 全部通过；`index.js` 可正常导入并导出 `apply / inject / name`；`armor-rules.js / normalize.js / preheat.js` 导出名与 lingjie 引擎引用一致；专家名单 25 人。
- 成品 EXE：`--self-check` 退出码 0，输出 `CHECK_DSH / CHECK_WB / CHECK_AGY / CHECK_REGION / CHECK_CLAUDE` 五项。
- 界面截图：新增 Claude Code 页正常渲染（`dist/ui-claude.png`，不提交）。
- Claude 脚本：在临时目录实测注入 `CLAUDE.md`（含 `INJECT:BEGIN` 标记，86KB）并成功卸载。

## 未验证

- DSH 端在线集成（会改本机 DSH 配置与宿主补丁，未实跑）。
- WorkBuddy / Antigravity / Codex / 豆包端沿用 lingjie 原实现，本次未改动也未重测。
