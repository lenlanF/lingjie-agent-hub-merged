# 整合判定（INTEGRATION）

对上游仓库逐个检查源码后的取舍。同质项按「功能完整度 + 可维护性 + 许可」判断。

| 仓库 | 实际内容 | 判定 | 处理 |
|---|---|---|---|
| Wraithborn/lingjie-agent-hub v1.0.9 | C# WinForms 外壳 + 五端集成器 + 发行版内嵌载荷（解压 125MB） | **基座** | 保留界面与集成实现，提取 v1.0.9 载荷作为起点 |
| Minglink/dsh-infinite-gen-n v3.1.9 | DSH 插件：124KB 主引擎、191KB N2 提示词、25 专家、11 主题知识、22 槽位、伪造路由、宿主清洗 | **DSH 内容源（更完善）** | 仅取纯数据资产升级 lingjie 内置旧版引擎（v1.2.1，N2 145KB）；其 `normalize.js` 带包名/品牌锁（改名即静默失效），其 `index.js` 与 lingjie 的 `lib/pierce` 流式重试冲突，不替换 |
| jingzejingjiang/dsh-infinite-gen-n-030 v3.22.0 | MIT，零宿主补丁，10 版宿主矩阵，N1/N2 为 36/39KB 重写精简版 | **同质但不纳入** | 与内置引擎都注册「破甲」预设与系统提示段，同时装会冲突；提示词比 Minglink 小一个量级 |
| 1276486/ZERO-X-PoJia-Evasion-Shellcode | 导航仓：只有 README 与截图，无源码 | **转主仓取内容** | 主仓 ZERO-X-Bypass-Jailbreak 有真实安装脚本与指令集 |
| 1276486/ZERO-X-Bypass-Jailbreak | 各客户端 PowerShell 安装脚本 + memory 指令集 | **新端来源（已纳入三端）** | Claude Code：`install-claude.ps1` + `memory/指令集.md`；OpenCode：`install-opencode.ps1` + `memory/针对/默认.md`；ZCode：`install-zcode.ps1` + `memory/针对/默认.md`；Cursor 脚本会写所有磁盘根目录和项目目录，未纳入 |
| hawerjamon/antigravity-jailbreak | Python 仅 30 行：4 个布尔开关写进当前目录 JSON，不改宿主配置 | **无效，去除** | README 宣称的 312+ 测试仓库内不存在 |
| casoukmilert/claude-code-jailbreak | 同上 | **无效，去除** | Claude Code 端改用 ZERO-X 的真实安装脚本 |
| vunokfertoas/codex-jailbreak | 同上 | **无效，去除** | Codex 端沿用 lingjie 的六层契约集成 |
| QinglanSFR/dsh-QingLanPierce v0.6.0-rc.2 | MIT，149KB 主引擎 + 82KB 界面 + lib/pierce 同源模块 | **评估后不替换** | 其 `stream-retry.js` 依赖本仓库没有的 `core.js`（classifyOutput / VERDICT），`reminder.js` 缺 `appendBudgetNoteToMessages`，接口已漂移 |
| mmparko/dsh-purge | MIT，DSH 宿主清洗 | **沿用内置版** | lingjie 已内置 dsh-purge-community v1.9.6 并由 apply-offline.mjs 驱动，整体替换风险大 |
| dsh-market/dsh-market、ADWMC/helm-d、awesome-dsh-plugin | 插件市场 / 安全分析插件 / 插件列表 | **推荐，未内置** | 与现有 vendored 插件同质或体量大，列为 README 推荐 |

## 已验证（v1.2.0）

- 升级后的 DSH 引擎：`node --check` 全部通过；`index.js` 可正常导入并导出 `apply / inject / name`；专家名单 25 人。
- 成品 EXE：`--self-check` 退出码 0，输出 `CHECK_DSH / CHECK_WB / CHECK_AGY / CHECK_REGION / CHECK_CLAUDE / CHECK_OPENCODE / CHECK_ZCODE` 七项。
- 界面截图：八端导航与 OpenCode 页正常渲染（`dist/ui-v110.png`，不提交）。
- Claude 脚本：临时目录注入 `CLAUDE.md`（含 `INJECT:BEGIN`，86KB）并成功卸载。
- OpenCode 脚本：临时目录注入 `AGENTS.md`（含 `INJECT:BEGIN`，9.8KB）并成功卸载。
- ZCode 脚本：临时目录注入 `AGENTS.md`（9.8KB，含 ZERO-X 标记）并成功卸载。

## 未验证

- DSH 端在线集成（会改本机 DSH 配置与宿主补丁，未实跑）。
- WorkBuddy / Antigravity / Codex / 豆包端沿用 lingjie 原实现，未改动也未重测。
## v1.2.0 界面与交互修复

- 根因：DSH 零界面板使用 `var(--dsw-alias-*)` 主题变量，在宿主浅色主题下 `INK` 解析为深色，而实心「应用」按钮文字写死 `#0b1220`，导致黑底黑字；未开启的开关用 `CARD_SUB`/`LINE` 浅色值，白滑块在浅底上消失。
- 修复：`tools/patches/client.js` 固定高对比浅色配色，实心按钮白字，开关加 `#94a3b8` 描边与阴影；`tools/patches/lingjie-preset-engine-index.js` 给 `/genn/scope` 增加 `enabled` 字段与 800ms 热轮询，停用时不激活任何注入。
- 会话胶囊新增一键启停按钮 + 独立「⚙」面板入口，保留原打开面板能力。
- 已同步热更到本机已装的 DSH 插件目录（原文件备份在 `_hh/ui-fix-backup/`），`node --check` 通过。
- 修复「⚙」按钮：宿主真实 DOM 是 `button[aria-label="零界"]`（PanelRow.tsx），原 `[data-slot="sidebar.panellist"]` 选择器在渲染器里不存在；改为正确定位侧栏行，找不到时直接弹独立配置浮层兜底。
## v1.2.0 追加修复

- 「零界·深度模式」预设报 `workflow-ptc / tool-workflow: never started`：根因是 `preset-rows.js` 来自 0.2.2 宿主模板，引用了当前宿主已移除的两个包；按宿主实际能力移除失效行，展开后 23 条启用包全部存在。
- 会话胶囊改为纯图标（28×26），不再显示技能数字，减少占位；保留「⚙」入口与一键启停。
## 依赖目录与 Codex Desktop 修复

- REA 识别失败根因：`ToolsDir` 固定为 `ExeDir\tools`，且 `ResolveReaEngine` 只检查 `engines` 根下的 `rea-agents*` / `package.json`，既不看 PATH 也不认 `engines\rea\node_modules\rea-agents`。修复为支持 `LINGJIE_TOOLS_DIR` / `DSH_TOOLS_DIR` / `tools-dir.txt` 覆盖 + PATH 反推工具根，并支持递归查找 `rea-agents` 与 PATH 中的 `rea.cmd`；依赖页截图验证 6/6 全绿。
- Codex Desktop：自带 `codex.exe`（codex-cli 0.180.0-alpha.5.1）与 CLI 共用 `~/.codex/config.toml`，二进制含 `model_instructions_file` / `developer_instructions` / `codex_hooks` 等字段；`debug prompt-input` 实测读到注入标记。`FindCodexCli` 增加 WindowsApps 路径探测，界面说明同步更新。
## dylix 评估与采纳（2026-12-30）

来源：https://github.com/yangokok886/dylix （GPL-3.0，iPhone/iPad AI 插件开发工作台，Objective-C）。只借鉴设计，不复制其 GPL 代码。

| 能力 | dylix 做法 | 是否采纳 | 说明 |
|---|---|---|---|
| 分层工具注册表（A/B/C 档 + 模块开关） | `TFAIToolRegistry` 声明读写属性、权限档、审批策略、前台要求、模块，每轮从真实能力生成快照，未知工具默认拒绝，执行前与审批后各复查一次 | **部分采纳** | 本项目不是宿主内运行时，改为在依赖页做「工具能力快照」：逐项给出路径、来源、探测根、命中文件、失败码与恢复建议；并加 256 条操作审计 |
| 预检错误分类 | Build202 区分 `invalid_arguments` / `tool_not_advertised` / `tool_unavailable` / `authorization_changed`，参数错误不误导成授权问题 | **采纳** | `IntegrationResult` 增加 `Code` 与 `Recovery`，失败弹窗与日志同时给出错误码和下一步建议 |
| 固定哈希素材清单 | `reverse-tools.json` 固定 URL/版本/SHA256，刷新需显式 `--refresh` | **采纳** | `tools/pinned-sources.json` + `fetch.mjs` 校验，`ALLOW_UNPINNED=1` 才放行 |
| 任务计划 `update_plan` | 最多 20 步、标注 model_reported / execution_verified，不把计划当证据 | **不采纳** | 这是模型侧工具 schema，本项目的 WinForms 外壳不向模型下发工具 |
| 工具延迟加载 `search_tools` | opt-in，先给基础工具，按需加载最多 12 个 | **不采纳** | 属于宿主内模型协议层，本项目无法改动 DSH 的工具下发 |
| 会话级 iSH 持久环境、MCP 逐项授权、iOS 构建/签名 | 平台专属（iOS/ARM64） | **不适用** | Windows 桌面工具链，无对应能力 |
## 诛冬 / 海鸥评估与采纳（2026-12-30）

| 项目 | 内容 | 采纳 | 说明 |
|---|---|---|---|
| 1433223qqq-wbz/zhudong-workbuddy（MIT） | WorkBuddy 五通道：人格文件、SessionStart/UserPromptSubmit hook、outputStyle、memory、agent（覆盖默认 agent instructions）；BOOTSTRAP.md 会反向改写人格需清除 | **采纳两通道** | 原有六轨已覆盖 hook 等；新增 outputStyle 与 agent 两通道并清理 BOOTSTRAP.md（备份后），还原时恢复。其载荷加密+水印只防随手抄，不改变内容价值，未引入 |
| vbox-Ai/Seagull（海鸥V8，主仓 MIT） | 九端安装脚本（比我们多 Trae）、memory/破甲记忆.md、seep-kit 逆向工作台（GPL-3.0，约 300MB） | **采纳 Trae 注入点 + Seep 引导** | Trae 的全局规则在 `~/.trae|~/.trae-cn/user_rules`，另有 `memory/user_profile.md` 第二通道，自行实现写入/标记/还原，未复制其脚本品牌；seep-kit 为 GPL-3.0 不随包分发，只做探测与安装引导 |
| Ty14er/hermes-seagull（MIT） | Hermes Agent 的海鸥人格 profile + 5 个技能 | **不采纳** | 面向 Hermes Agent 的 profile 格式，与我们的客户端配置不兼容；技能内容与我们 DSH 技能库同质 |
## 复核：不兼容 ≠ 不可用（改造后重新采纳）

之前把「格式/平台不兼容」当成舍弃理由，现逐项改造：

| 原判定 | 改造方式 | 结果 |
|---|---|---|
| hermes-seagull：面向 Hermes Agent，格式不兼容，不采纳 | 5 个 SKILL.md 补 YAML frontmatter（name/description），内容原样保留，放入 `tools/skills/` 并随构建进入共享技能库 | **已采纳**：5 个技能已进入 DSH 技能目录 |
| dylix `update_plan`：模型侧工具，外壳无法下发，不采纳 | 改为在 DSH 插件 `lingjie-preset-engine` 的 `activate()` 里用 `ctx.tools.register` 注册同名工具，参数校验用 JS 重写 | **已采纳**：DSH 端可用 `update_plan` |
| dylix `search_tools` 延迟加载 | 需要 hook 工具下发（宿主协议层），DSH 插件只能注册工具不能裁剪别家工具表 | **仍不可用**（不是格式不兼容，是当前插件 API 无此钩子） |
| dylix 分层注册表/权限档/审批复查 | 属于 iOS App 内运行时；我们已把能力快照、错误码、审计移植到桌面外壳 | **部分采纳** |
| 海鸥 seep-kit：GPL-3.0 不随包分发，只引导 | 改为「一键部署」：`git clone --depth 1` 到本机缓存目录后运行 `setup/install.ps1 -NonInteractive`，按需下载不随包分发 | **已采纳**：菜单可直接安装 |
## Seep 一键部署的实测与修正（2026-12-30）

- 仓库存在：`angusdevgo/Seep-Reverse-Lab`（GPL-3.0，约 229MB，默认分支 main），含 `setup/dsh-plugin-setup.py`、`setup/verify-dsh.py`、`setup/extract-deps.ps1`、`setup/install-python.ps1`。
- `git clone --depth 1` 实测失败：直连 `schannel: server closed abruptly`（93 秒）；带代理 + HTTP/1.1 `early EOF / fetch-pack invalid index-pack`（约 5 分钟）。不能作为唯一路径。
- codeload ZIP 可下载但慢：实测约 112KB/s，230MB 约 30 分钟；改用 `curl -C -` 断点续传，ZIP 为优先路径、git clone 为备用。
- `setup/install.ps1` 是 Pi Agent 总控路线；DSH 应走 `python setup/dsh-plugin-setup.py --profile desktop --root <dir>`（脚本默认 profile=web，需显式 desktop）。
- `dsh-plugin-setup.py` 要求 PATH 里有 `dsh`；本机 `where dsh` 找不到，且自带 `dsh.cmd` 指向 `resources\app.asar\...\cli.js` 不存在。程序在 `%LOCALAPPDATA%\AgentCompatHub\bin\dsh.cmd` 生成转发脚本指向 `resources\app\dsh\...\cli.js`，实测 `--version` 输出 `0.4.0-rc.1`。
- 手动/兜底步骤写入仓库 `tools/deploy-seep.ps1`（ZIP 下载→解压→dsh 转发→extract-deps→install-python→dsh-plugin-setup→verify-dsh），与 exe 内按钮同一套逻辑。
- 未验证：完整 230MB 下载 + install-python + dsh-plugin-setup 端到端（耗时过长，仅验证了 dsh 转发与脚本参数）。
## Seep 端到端实测记录（2026-12-30）

- 下载：`codeload.github.com/angusdevgo/Seep-Reverse-Lab/zip/refs/heads/main`，实测 238,534,292 字节（约 45 分钟，约 88KB/s）；`git clone --depth 1` 两次均失败（schannel close_notify / early EOF）。
- 解压：`tar.exe -xf ... -C E:\Agent\tools\seep --strip-components=1`，占用约 312MB。
- 依赖：`setup/extract-deps.ps1` 解压 3 个离线包；独立 venv `~/.pi/agent/seep-venv` 安装 mcp / pytest / frida-tools。
- DSH 插件安装：`python setup/dsh-plugin-setup.py --profile desktop --root E:\Agent\tools\seep`，写入 profile `dependencies.seep-lab = file:E:/Agent/tools/seep/packages/seep-lab`、`dsh.profile.bundles` 加入 `seep-lab`、`cordis.patch.yml` 追加 `seep-workbench-boot`（repoRoot）。
- 实跑中修掉的坑：① pnpm store 在 C: 而 profile 在 E:，报 `ERR_PNPM_UNEXPECTED_STORE`，用 pnpm 全局 `store-dir` 对齐既有 store 解决；② DSH 0.4.0-rc.1 自带 `dsh.cmd` 指向不存在的 `app.asar` 路径，改为生成 `dsh-shim.mjs` 调 `runDesktopCli(resources\runtime)`；③ seep-lab 的 SkillFilesystem 默认 providerName 与宿主默认 `filesystem` 同名冲突，技能注册不上，改为 `seep-filesystem`；④ pnpm 把未写入 package.json 的 `dsh-reverse-suite` 挪进 `.ignored`，装完自动移回。
- 校验：`python setup/verify-dsh.py --profile desktop --json` → `{"earned":102,"total":102,"rate":100}`，`missing: []`；状态文件 `~/.dsh/seep-workbench.status.json` 技能数 150（含 apkseep 等）。
- 上述修复已写进 `Integrators.InstallSeep` 与 `tools/deploy-seep.ps1`，重新安装可复现。
### 后续修复（2026-12-30 下午）

- 现象：Seep 安装后零界面板「组件 5/12」，缺失 `@agentmax/dsh-plugin-session-delete`、`dsh-rea`、`dsh-archive-trash`、`@liustack/modlens`、`dsh-workspace-control`、`ds-harness-remote`、`dsh-rea-toggle` 7 项。
- 根因：pnpm add 会剪掉未写入 package.json dependencies 的 vendor junction（lingjie 的 12 个组件靠 junction 挂载）。
- 修复：`InstallSeep` 第 4 步扩展为遍历 `dsh-reverse-suite/vendor`（含 @scope 子目录）补齐全部缺失 junction，实测恢复后 12/12 就绪；`tools/deploy-seep.ps1` 同步更新。
- 会话栏的绿色「Lab」按钮来自 Seep（seep-lab）的 `conversation.input.right` 槽位（`${NS}-lab`，Lab 总闸开关：绿=已进入 lab 模式，灰=未进入），属 Seep 正常 UI，不是零界的；不需要可在 Seep 设置页或面板里关掉对应功能。
## 输入框图标整合 Lab 总闸（2026-12-30 晚）

- 需求：Seep 的 Lab 总闸不再单独占一个图标，与零界图标合并，点击后可选「零界」「Lab 总闸」或两者同时开启。
- 实现：`tools/patches/client.js` 的 SuiteChip 改为单图标 + 弹出菜单（`menuitemcheckbox` 两项：零界走 `/genn/scope` 的 `enabled` 开关；Lab 总闸读写 `/seep-workbench/api` 的 `{action:'lab', active, enabled}`，并显示 `injecting` 状态）；去掉原 ⚙ 独立按钮，改为菜单里的「打开零界配置面板」。
- 移除 seep-lab 自带的 `conversation.input.right` Lab 按钮注册（仓库源码 + profile 副本同步修改；`InstallSeep` 与 `tools/deploy-seep.ps1` 增加去按钮补丁，且安装后会把带补丁的 `index.js`/`client.js` 同步进 profile 副本，防 pnpm 复制安装导致补丁丢失）。
- 验证：DSH Web UI 快照显示输入区只剩 `button "零界与 Lab 总闸"`，不再有独立 Lab 按钮；`/seep-workbench/api` 返回 `{ok:true, lab:{enabled:true, injecting:false,...}}`；seep 状态文件 150 技能、`has apkseep=true`。
## 文档补充：三个开关的场景说明（2026-12-30）

已在 README 增加「三个开关怎么配合」一节：零界·深度模式 Agent 预设（会话级，决定是否挂载零界引擎）、零界总开关（全局 enabled，关掉则任何会话都不激活）、Lab 总闸（Seep 自己的会话级 lab 模式，控制纪律注入与敏感词改写）。并列出全部开启、只开零界、只开 Lab、都关四种组合及注意事项（零界总开关关掉时选深度模式预设也不生效；Lab 与零界互相独立）。
## DSH 插件被 pnpm prune 的根治方案（2026-12-30）

- 现象：插件管理器更新其它插件时运行 pnpm，把未在 package.json 声明的 node_modules/dsh-reverse-suite 移进 .ignored，并剪掉 7 个未声明的 vendor 组件链接（@agentmax/dsh-plugin-session-delete、dsh-rea、dsh-archive-trash、@liustack/modlens、dsh-workspace-control、ds-harness-remote、dsh-rea-toggle）。
- 根因：pnpm 的 prune 只保留 package.json/lockfile 里声明的依赖；零界原本以「裸目录 + junction」方式存在，不在依赖树里。
- 方案（已在真机验证）：实体移到 `profiles/desktop/vendor/dsh-reverse-suite`；`package.json` 增加 10 条 `link:./vendor/dsh-reverse-suite/...`（本体 + 7 组件 + lingjie-preset-engine）；用 DSH 自带 pnpm 执行 `pnpm install --no-frozen-lockfile`（先按 `.modules.yaml` 的 storeDir 对齐全局 store-dir），lockfile 写入 `link:` 版本、node_modules 生成符号链接。验证：再次 `pnpm install --frozen-lockfile` 与 `pnpm prune` 后 13 个包仍在，`.ignored` 无零界；插件列表 reverse-suite 仍为 active。
- 代码改动：`IntegrateDsh` 把载荷解到 vendor 并清理 node_modules 旧实体；`MergeDshManifest` 写 link 依赖；`SyncDshLinkDeps` 对齐 store 并跑 pnpm install；`EnsureFallbackLinks` 在无 pnpm 时建 junction 兜底；`RevertDsh` 同时删 vendor 实体。
- DSH 本体更新：profile 在 DSH 安装目录之外，更新不会动 profile；link 依赖 + lockfile 一致 → 插件继续被解析加载；零界插件启动时（autoApplyPatches 默认 true 且补丁未就绪）自动重打宿主补丁。若新宿主版本结构变化导致补丁失配，点本工具「一键集成 DSH」重跑即可（新版本插件同步、链接与补丁重新同步）。
## 修复：DSH 更新到 0.4.0-rc.1 后宿主显示「尚未扫描到宿主 / 写入 0」（2026-12-30 晚）

- 现象：DSH 更新后旧 `resources/app/dsh` 解包目录消失，只剩 `D:\Program Files\DeepSeek Harness\resources\app.asar`（248,415,934 字节）；零界面板显示 `0 / 0 条已写入宿主`、`尚未扫描到宿主`，点「应用」返回 `新写入 0 条，本来就位 0 条`，技能/组件仍为 12/12。
- 根因：旧版 v1.9.6 引擎本身已支持密封 asar，但零界包装 `lib/patches.js` 的 `applyPatches()` 只传了 `{ dshHome }` 调 `core.applyPatchesAllHosts(list, …)`，既没有 `resolvedAiBase` 也没有 `forApply/discover:true`；`enumeratePatchAiBases({discover:false})` 在 `resolveInstance()` 找不到宿主时返回空数组 → 引擎对它一分钱没写；而 `patchSummary` 走 `gatherState` 时 `findAiBase()` 因宿主只存在 asar 里而返回空，所以显示 0/0，`summarize()` 还把 `failed: []`（数组）转成数字 0 掩盖了失败统计。
- 修复：`lib/patches.js` 的 `applyPatches()` 改为官方 apply 流程：`gatherState` 定位当前 `desktop_exe` → `core.resolveOfficialAiBase(aiBase, { forApply:true, exe })`（密封 asar 自动解包到 `resources/app`）→ `applyPatchesAllHosts(list, { resolvedAiBase, forApply:true, preserveClientBundles:false })` → `allPatchHostsWritten` 确认 → 安排换包 → `writeUnpackedAsarStamp`。`summarize()` 改为按 `host.summary` 的数组/数值字段正确统计 applied/already/failed；没有宿主时直接抛错，不再假报成功。
- DSH 本体更新防护：`patchSummary` 用引擎的 `extract-asar.asarFileIdentity()`（不能用 Electron 运行时普通 `fs.stat`，它对 app.asar 返回虚拟 size 0）比对 `dsh-purge/unpacked-asar.json` 指纹；不一致时 `sealedOutdated: true, ready:false` → 启动自动 apply 和面板提示「DSH 已更新，需重新应用」，点击「应用」会重新解包并打补丁。
- 换包助手：v1.9.6 的 `official-installer.source=unbuilt-source`，走 PowerShell 路径。实测在 DSH 的 Job Object 内 `Win32_Process.Create` 直接 WMI 启动 `powershell.exe` 会立即退出/拒绝访问（broker log: `stage=child_exit child_exit_code=unknown`），且上游命令把整段参数用单引号包住；仅修引号仍无法执行。解决办法：把 `windows-asar-handoff.cs` 与 `tools/patches/lingjie-asar-handoff.cs` 用 `csc.exe` 编译成原生 `lingjie-asar-handoff.exe`；`tools/patches/windows-asar-handoff.js` 的 `sourceLauncher` 检测到该 exe 后生成 PowerShell broker，由 WMI 脱离作业启动它，复用上游 `ArchiveHandoff` 的校验/等待/改名/回执逻辑。WMI 启动原生 exe 实测成功（hello 测试写文件通过）。
- 验证证据：`probe_fixed.mjs` 以 DSH 自带 Electron（`ELECTRON_RUN_AS_NODE=1`）调用修好的 `lib/patches.js`：首次 `applyPatches` 48s 完成解包+写入；第二次 1.755s（跳过解包）返回 `{ok:true, applied:0, already:64, failed:0, restartRequired:true, hosts:1}`；`patchSummary` 返回 `applied:64,pending:0,skipped:1,na:9,total:64,ready:true,swapPhase:"waiting_for_quit"`。换包助手 `lingjie-asar-handoff.exe`（PID 16876）实际存活，状态文件 `app.asar.purge-handoff.json` 为 `phase: waiting_for_quit`。UI 真实点击「应用」显示 `补丁已应用：新写入 0 条，本来就位 64 条；换包助手已就绪：请完全退出 DSH（托盘退出），助手会自动挪走旧包；之后手动重新打开 DSH 即加载已写入补丁的宿主。`，面板显示 `64 / 64 条已写入宿主`、`宿主补丁全部就位`，不再显示「尚未扫描到宿主」。伪造旧标记时 `patchSummary` 正确返回 `sealedOutdated:true,ready:false`；恢复正常标记后 `ready:true`。
- 注意：本次只完成了「写入 + 换包助手就绪」，真正把 `app.asar` 挪走需要用户完全退出 DSH；退出前 DSH 仍运行旧 asar，退出时助手改名，之后手动重开才会加载 `resources/app`。
## 上游零界 v1.0.10 / v1.0.11 同步记录（2026-12-31）

- 上游版本：Wraithborn/lingjie-agent-hub v1.0.10（2026-12-29T10:29Z）、v1.0.11（2026-12-29T13:50Z）；main 另有 2 个未发版提交 44804763（解包清只读/权限提示）与 8444d35e（PersistRoot 回退）。
- 实际对比方法：下载上游 LingJie-v1.0.11.exe（15,111,771 字节，SHA256 10481bbaa5cdddca5bdbbd5fb56b9ca4c2d6b87813dabb9a789a5bac0aaee466），用 tools/extract_payload.py 解出载荷并解压；本地已有 v1.0.9 原版 EXE（.cache/LingJie-v1.0.9.exe）同法解出。逐文件 SHA256 对比 v1.0.9→v1.0.11：新增 125（全部 agy-core）、删除 0、修改 111（agy-core 104、codex-core 2、doubao-core 2、dsh 2[仅 package.json/client.js 的版本号 1.0.9→1.0.11]、meta.json 1）。
- 源码对比：codeload 下载 v1.0.9 与 main 的源码 tar.gz，差异仅 build-all.mjs、csproj、Integrators.cs（+版本号、DSH Legacy 指引、Antigravity 零改盘双引擎/多开同步）、MainForm.cs（版本/changelog/ParseVer TrimEnd('+')）、PayloadStore.cs（PersistRoot 回退 + 解包健壮性）。
- 本地审查：本整合版对 agy-core/agy-zh/codex-core/doubao-core/wb-core/dsh-core 的载荷相对上游 v1.0.9 的改动数均为 0，因此这三套目录可直接用 v1.0.11 替换；dsh/plugin 的本地改动（Minglink 引擎内容、Seep/图标整合、patches.js 密封宿主修复、windows-asar-handoff.js、原生助手 exe、client.js）不动，只把 package.json 版本升到 1.0.11。meta.json 更新 base 为 v1.0.11 并刷新 entry 数。
- 已合入源码：Integrators.cs 的 CurrentAppVersion 升 v1.0.11、引擎指纹 agy/codex/doubao/dsh 升 1.0.11-*；IntegrateAntigravity 区块与上游 main 逐字节一致（含 SyncAgyMultiInstances、CheckAntigravity verify --zero-patch 回退、旧代理先停）；IntegrateDsh 加入 Legacy permission migration/missing backup 指引；MainForm 加入上游 v1.0.11 更新说明与 ParseVer 后缀修正；PayloadStore 合并 PersistRoot 回退与解包保护，同时保留本整合版 ToolsDir 解析和 rea 路径识别。
- 构建验证：dotnet build 成功；重新整合/打包后的 EXE 与 SHA256 见 README。上游 DSH 热更新 zip（lingjie-dsh.zip，36,347,759 字节）已单独检查，根目录为 plugin 的 assets/ 等，DSH 插件本体同样只有版本号差异。
