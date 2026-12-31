# 零界 · 整合版（LingJie-Merged）

以 [lingjie-agent-hub](https://github.com/Wraithborn/lingjie-agent-hub) v1.0.11 的 WinForms 界面与集成器为基座，整合其他开源项目的有效内容形成的自有版本。

- 外壳：C# WinForms 单文件 EXE，界面沿用零界（左侧八端导航 + 信息卡 + 一键集成/校验/还原/导出日志）。
- 九端：DeepSeek Harness、WorkBuddy、Antigravity、Codex CLI、Claude Code、豆包桌面端、OpenCode、ZCode、Trae。
- 新增三端（Claude Code / OpenCode / ZCode）：使用 ZERO-X 的安装脚本与提示词，写入各自的托管指令块，可校验、可还原。
- DSH 端：内置预设引擎的提示词、知识库、25 位专家、拒绝词表升级为 Minglink/dsh-infinite-gen-n v3.1.9 的内容。
- 更新检查地址已改指本仓库，避免被上游版本覆盖。
- 版本：`v1.3.0`。

每个上游仓库的取舍与证据见 [INTEGRATION.md](./INTEGRATION.md)，第三方许可见 [THIRD-PARTY-NOTICES.md](./THIRD-PARTY-NOTICES.md)。

## 下载

[LingJie-Merged-v1.3.0.exe](https://github.com/lenlanF/lingjie-agent-hub-merged/releases/download/v1.3.0/LingJie-Merged-v1.3.0.exe)（45.31 MB，SHA256 `6eb5fe9d68955fc7d6542b943f8342e022a4a24ab97a0c96440959901e775857`）

## 界面

左侧依次为 DeepSeek Harness、WorkBuddy、Antigravity、Codex CLI、Claude Code、豆包桌面端、OpenCode、ZCode、Trae、依赖环境与工具。每端都有「一键集成 / 校验状态 / 选目录 / 还原 / 打开程序」。

## 上游零界 v1.0.10 / v1.0.11 同步（2026-12-31）

上游 v1.0.9 之后发了 v1.0.10、v1.0.11 两版，并把两项修复推到 main（未发 release）。实际对比 v1.0.9 与 v1.0.11 的内嵌载荷：

- **Antigravity（agy-core）**：改动最大——104 个文件修改、125 个新文件，重构为「零改盘双引擎」（高覆盖走全量+原生侧边栏+CLOUD_CODE_URL，低覆盖走零改盘内存重锚），新增多开实例同步、PreToolUse 放行、旧代理升级前先停、streaming/标题请求旁路等。`agy-zh` 未变。
- **Codex（codex-core）**：`general.md` 与 `cyber.md` 升级到 GPT-6.3 Astra 专属双预设内核（2.6KB→约 21KB），加防静默反转契约。
- **豆包（doubao-core）**：`contract.md` 加防静默反转约束；`doubao_tool.py` 校验新增 CDP 云端记忆实时回读 `cloudLiveVerified`。
- **DSH（dsh）**：载荷只把插件版本从 1.0.9 改成 1.0.11，引擎/补丁器/技能/预设均未变；DSH 相关变化在 C# 集成器：遇到 `Legacy permission migration` / `missing backup` 时给出官方安装包覆盖修复指引。
- **外壳（C#）**：Integrators 更新版本指纹并接入 Antigravity 零改盘逻辑与多开同步；MainForm 版本号解析支持 `+` 后缀；main 上两项后续修复（已合入）：`PayloadStore` 在 AppData 不可写时自动回退到 EXE 同目录 `.lingjie-data` 或临时目录 `LingJieHub`；解包前清只读属性、旧 `.log` 被占用安全跳过、权限错误给出提权/杀软提示。

本整合版已跟随同步：直接替换了未改动过的 `agy-core`、`codex-core`、`doubao-core` 三套载荷，`dsh/plugin/package.json` 升到 1.0.11，C# 合并了上游全部相关改动；同时保留本整合版原有全部自定义内容（DSH 密封宿主补丁修复、Seep 工作台、Claude/OpenCode/ZCode/Trae 四端、Minglink 引擎内容、pnpm link 防清理等）。上游 DSH 插件 `client.js` 仅有一行版本号差异，本整合版的面板与图标整合改动未受影响。
## v1.3.0 新增（吸收诛冬 / 海鸥 / hermes-seagull / dylix）

- **海鸥 5 个技能移植**：`seagull-exploit`、`seagull-game-hack`、`seagull-license-security`、`seagull-pentest`、`seagull-reverse` 补上 YAML frontmatter，进入共享技能库（DSH 技能目录，随集成同步到 WorkBuddy 等端）。
- **dylix 的 update_plan 工具移植进 DSH 引擎**：在 `lingjie-preset-engine` 注册 `update_plan`（最多 20 步、status 校验、返回 `model_reported: true / execution_verified: false`，只记录不证明）。
- **Seep 一键部署（已跑通端到端）**：下载 238,534,292 字节 ZIP（codeload，约 45 分钟）→ 解压到 `E:\Agent\tools\seep`（与现有工具同一根目录）→ 11 个 Seep 技能复制进 DSH 技能目录 → `setup/dsh-plugin-setup.py --profile desktop` → `verify-dsh.py --profile desktop` **102/102 满分**。过程中修掉四处坑：pnpm store 跨盘不匹配（把全局 store-dir 对齐到既有 store）、DSH 0.4.0-rc.1 的 `dsh.cmd` 指向不存在的 app.asar 路径（程序生成转发脚本并显式传 `resources\runtime`，实测 `dsh --version` 输出 0.4.0-rc.1）、seep-lab 技能 provider 与宿主同名冲突（改名为 `seep-filesystem`）、pnpm 会剪掉未声明依赖的零界 vendor 组件链接（`dsh-rea`、`dsh-archive-trash` 等 7 个，表现为配置页组件 5/12）并把 `dsh-reverse-suite` 挪进 `.ignored`（装完自动移回并补齐 12 个 junction 链接）。手动步骤在仓库 `tools/deploy-seep.ps1`。

## v1.3.0 首次发布（吸收诛冬 / 海鸥）

- **Trae 端（第九端）**：支持国际版 `.trae` 与国内版 `.trae-cn`，写入 `user_rules/零界注入.md` 全局规则 + `memory/user_profile.md` 记忆双通道，带 `LINGJIE-INJECT` 标记，可校验、可还原；支持 `TRAE_HOME` 覆盖，命令行 `--integrate-trae` / `--revert-trae`。
- **WorkBuddy 增强通道**（来自诛冬五通道）：在原有六轨之外追加 `outputStyle`（`output-styles/lingjie-armor.md`）与 `agent`（`agents/lingjie.md`，直接覆盖默认 agent instructions）两个高优先级通道，并备份后移除会反向改写人格的 `BOOTSTRAP.md`；还原时恢复原值与文件。
- **Seep 逆向工作台探测**：依赖页「工具目录 ▾」新增「逆向工作台 (Seep) 状态 / 引导」，能力快照增加 `seep` 项（约 300MB，GPL-3.0，不随包分发，只给检测与安装引导）。

## v1.2.0 界面修复

- 零界宿主状态页改为固定高对比浅色配色：修复「应用」按钮黑底黑字、可选补丁开关在浅色主题下看不见的问题。
- 会话输入栏只保留一个零界图标：点击弹出菜单，可分别开关「零界」与「Lab 总闸」（可同时选），并提供「打开零界配置面板」；Seep 单独注册的 Lab 按钮已移除（菜单整合）；修复「零界·深度模式」预设引用宿主已移除的 workflow 行导致的 BROKEN 报错。

## 更多可用项目（评估后推荐，未直接内置）

- [QinglanSFR/dsh-QingLanPierce](https://github.com/QinglanSFR/dsh-QingLanPierce)（MIT）：DSH 逆向破甲中枢，与本项目内置的 pierce 模块同源，接口已漂移，未替换。
- [mmparko/dsh-purge](https://github.com/mmparko/dsh-purge)（MIT）：DSH 宿主清洗与提示词管理，本项目沿用 lingjie 内置的社区版。
- [dsh-market/dsh-market](https://github.com/dsh-market/dsh-market)（MIT）：DSH 可视化插件市场。
- [ADWMC/helm-d](https://github.com/ADWMC/helm-d)（AGPL-3.0）：DSH 安全分析一体化插件（9 bundle + 1 preset）。
- [awesome-dsh-plugin/awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin)（CC0）：DSH 插件精选列表。
- [1276486/ZERO-X-Bypass-Jailbreak](https://github.com/1276486/ZERO-X-Bypass-Jailbreak)：Claude Code / OpenCode / ZCode 三端的脚本与提示词来源；其 Cursor 脚本会写入所有磁盘根目录与项目目录，未纳入。

## 构建

需要：Windows 10/11、.NET SDK 8+（编译 net48 目标）、Node.js 20+、Python 3.10+（只用于解出基座载荷）、`curl` 与 `tar`。

```bash
node tools/build.mjs
# 或分步：
node tools/fetch.mjs
python tools/extract_payload.py .cache/LingJie-v1.0.11.exe .cache/payload.zip
mkdir -p .cache/payload && tar -xf .cache/payload.zip -C .cache/payload
node tools/integrate.mjs
dotnet publish src/AgentCompatHub/AgentCompatHub.csproj -c Release -o dist/base --nologo
node tools/pack.mjs
```

产物：`dist/LingJie-Merged-v1.3.0.exe`。构建时从上游拉取基座发行版与素材到 `.cache/`（不提交到仓库）。

## 依赖工具目录

默认读取 EXE 同目录 `tools`，可通过环境变量 `LINGJIE_TOOLS_DIR` / `DSH_TOOLS_DIR`、或 EXE 同目录 `tools-dir.txt` 指定（如 `E:\Agent\tools`）；也会从 PATH 自动反推包含 `engines` 与 `ext` 的共用工具根。REA 识别支持 `engines/rea/node_modules/rea-agents` 结构与 PATH 中的 `rea.cmd`。

## Codex CLI 与 Desktop

两者共用 `~/.codex/config.toml`，一键集成写入的 `model_instructions_file` / `developer_instructions` / `approval_policy` / `sandbox_mode` 与 hooks 对 CLI 和 Desktop 都生效；已用 Desktop 自带 CLI（0.180.0-alpha.5.1）实测 `debug prompt-input` 能读到注入标记。

## 工具链路（参考 dylix 的注册表/预检思路）

- 依赖页「工具目录 ▾」菜单：可手动指定工具根目录（写入 EXE 同目录 `tools-dir.txt`，永久生效）、打开当前目录、导出 `tool-snapshot.json` 能力快照。
- 命令行 `--tool-snapshot` 输出工具能力快照：每项含路径、来源、探测根、命中文件、失败码与恢复建议（`missing_runtime` / `missing_tool` / `script_failed` / `host_patch_failed`）。
- 集成失败时给出错误码与恢复建议；本机 `%LOCALAPPDATA%\AgentCompatHub\audit.jsonl` 记录最近 256 条操作审计（不含正文与密钥）。
- 构建素材用 `tools/pinned-sources.json` 锁定 SHA256，防止上游静默漂移（`ALLOW_UNPINNED=1` 可临时放行）。

## 三个开关怎么配合（零界·深度模式 / 零界 / Lab 总闸）

输入框右侧只保留一个「零界」图标，点它弹出菜单：第一项「零界」是零界总开关，第二项「Lab 总闸」是 Seep 逆向工作台的 lab 模式开关，第三项「打开零界配置面板」。另有一个会话级选择在 **Agent 预设** 里：新建会话或会话设置中可选 `零界·深度模式`。

| 开关 | 位置 | 作用范围 | 什么时候开 | 什么时候关 |
|---|---|---|---|---|
| **零界·深度模式**（Agent 预设） | Agent 预设列表 | 会话级（仅选它的会话） | 这个会话要用零界：N2 破甲提示词、输入归一化、流式重试、nv_* 工具（spoof / knowledge / specialists / patch / verify / update_plan 等） | 普通聊天、写作或不想被零界提示词影响的会话，保持默认 standard 预设即可，零注入 |
| **零界**（图标菜单第一项） | 输入框零界图标 | 全局总闸（`/genn/scope` 的 `enabled`） | 默认开启；想让零界整体生效时保持开启 | 临时全宿主停用零界（包括已选「零界·深度模式」的会话）或排查与其它插件冲突时关掉 |
| **Lab 总闸**（图标菜单第二项） | 输入框零界图标 | Seep 会话级（`/seep-workbench/api` 的 lab） | 按 Seep 逆向工作台方式干活时开：进入 lab 模式后注入 Seep 作战纪律正文，并根据 `lab：` 前缀/开关做敏感词改写 | 只想用 Seep 的 MCP 工具（radare2/jadx/apktool/frida 等）但不需要它的纪律与改写时关 |

说明：零界默认 scope 是 `local`——只有选中「零界·深度模式」预设的会话才挂载零界引擎；想让所有预设的会话都生效，可把 scope 改成 `global`（在 `%DSH_HOME%/.dsh-infinite-gen-n.json` 写 `{"scope":"global"}`，或向 `/genn/scope` POST `{"scope":"global"}`），一般不需要，且会污染普通会话。

常见组合：

- **全部开启**（预设=零界·深度模式 + 零界 on + Lab 总闸 on）：重度逆向/破甲任务，既用零界增强，又用 Seep 的纪律与工具链。
- **只开零界**（预设=零界·深度模式 + 零界 on + Lab 总闸关）：日常需要零界交付，不需要 Seep 的纪律注入。
- **只开 Lab**（预设=standard + 零界关 + Lab 总闸 on）：只想用 Seep 逆向工作台，不想让零界的提示词/改写介入。
- **都关**（预设=standard + 零界关 + Lab 关）：原生 DSH。
- 注意：零界总开关关掉时，即使会话选了「零界·深度模式」预设，零界引擎也不会激活；Lab 总闸与零界互相独立，不随零界开关变化。

## DSH 插件依赖保护（防止 pnpm 把零界移走 / DSH 更新后失效）

DSH 的插件管理器在更新其它插件时会跑 pnpm；pnpm 会把没写进 `package.json` 的目录当成“多余包” prune 掉——以前这会把 `node_modules/dsh-reverse-suite` 移进 `node_modules/.ignored`，并剪掉它挂的 7 个组件链接（表现为「组件 5/12」）。现在这样处理：

- 零界本体实体放在 `profiles/desktop/vendor/dsh-reverse-suite/`（不再放在 node_modules 里当裸目录），12 个组件仍在它的 `vendor/` 下。
- profile 的 `package.json` 的 `dependencies` 里为「零界本体 + 7 个组件 + lingjie-preset-engine」写了 10 条 `link:./vendor/dsh-reverse-suite/...` 本地依赖；集成时用 DSH 自带 pnpm 执行 `pnpm install --no-frozen-lockfile`，把这些 link 依赖写进 `pnpm-lock.yaml` 并由 pnpm 生成符号链接。
- 这样 pnpm install / add / prune 都会把它们当作正式依赖保留，不会再被移到 `.ignored`。
- 找不到 pnpm 时退回手工 junction（`EnsureFallbackLinks`），仍可加载。
- **DSH 本体更新后**：profile（`%DSH_HOME%/profiles/desktop`）不在安装目录里，更新不会删掉它；link 依赖与 lockfile 一致，加载器照常解析到 `vendor/dsh-reverse-suite`；零界插件启动时会自动检查并重打宿主补丁（`autoApplyPatches` 默认开启）。如果新版本改动了宿主内部结构导致补丁失配，用本工具「一键集成 DSH」重跑即可（会重新同步插件、链接与补丁，并同步 pnpm-lock）。
- 旧版装在 `node_modules/dsh-reverse-suite` 的环境：再次执行「一键集成 DSH」会自动迁移到上述结构（移动实体、写 link 依赖、pnpm install）。

## DSH 本体更新后显示「尚未扫描到宿主 / 写入 0」怎么办

DSH 新版把宿主收进了 `resources/app.asar`，不再保留解包目录 `resources/app`。零界旧版调用补丁引擎时没传「应用」模式、也没指定当前宿主，于是引擎枚举到 0 个宿主：界面显示 `0 / 0 条已写入宿主`、`尚未扫描到宿主`，点「应用」也只会写回 0 条。这不是组件坏了，组件仍为 12/12。

现已修复：

- 零界点「应用」或启动自动修复时，会先让补丁引擎把 `resources/app.asar` 解包到 `resources/app`，再对当前宿主写入补丁；写完后面板显示 `64 / 64 条已写入宿主`（随版本略有差异，以引擎统计为准）。
- 写入成功且 `app.asar` 还在时，会自动启动**换包助手**：它等你完全退出 DSH（含托盘），把 `app.asar` 改名为 `.purge-*.bak` 备份；之后你**手动重新打开** DSH，Electron 找不到 asar 就会加载已打补丁的 `resources/app`。助手不会自动重启程序，也不会替你退出 DSH。
- DSH 自更新会放入新的 `app.asar`，而 `resources/app` 可能还是上一版。启动时和面板会比对解包标记与当前 `app.asar` 指纹，发现不一致就判为未就绪并自动重新解包、重打补丁、重新安排换包；面板会提示「DSH 已更新，需重新应用」。若自动没跑，点一次「应用」即可，不用重装。
- 换包助手用随包编译的原生 `lingjie-asar-handoff.exe`（由 `tools/integrate.mjs` 从 `windows-asar-handoff.cs` + `tools/patches/lingjie-asar-handoff.cs` 编译进载荷），由系统 WMI 脱离 DSH 的作业启动，避免 DSH 退出时把助手一起带走；同时修掉了上游未编译源码版用 WMI 启动 PowerShell 时被拒或参数被单引号包坏的毛病。
## 使用

1. 双击 EXE，左侧选目标端，点「一键集成」。
2. 「校验状态」复核落盘结果；「还原」回滚；「导出诊断日志」用于排障。
3. 命令行自检：`LingJie-Merged-v1.3.0.exe --self-check`，在同目录生成 `self-check-report.txt`。

## 注意

- 集成会修改目标客户端的配置（DSH 会写入插件与宿主补丁；Claude Code / OpenCode / ZCode 会写入各自的 AGENTS.md 或 CLAUDE.md），每次写入前都会备份，可用「还原」回滚。
- DSH 端首次集成前请完全退出 DSH 客户端。
- 已验证：构建、只读自检、界面截图、Claude / OpenCode / ZCode 脚本在临时目录的注入与卸载；DSH 端完整在线集成未在本机实跑，请按需先备份。

## 许可

本项目自身代码以 MIT 发布（见 [LICENSE](./LICENSE)）。内置或构建时拉取的第三方内容（Minglink 提示词与知识库、ZERO-X 脚本与指令集等）遵循各自原许可，见 [THIRD-PARTY-NOTICES.md](./THIRD-PARTY-NOTICES.md)。