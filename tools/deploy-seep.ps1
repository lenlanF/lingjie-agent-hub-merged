# 手动部署 Seep-Reverse-Lab 到 DSH（与 exe 里「逆向工作台 (Seep) 一键部署」同一套已验证步骤）
# 用法：powershell -NoProfile -ExecutionPolicy Bypass -File tools\deploy-seep.ps1 [-Profile desktop] [-Dir <目录>] [-SkipDownload]
param([string]$Profile = 'desktop', [string]$Dir = '', [switch]$SkipDownload)
$ErrorActionPreference = 'Stop'
if (-not $Dir) {
  $toolsDir = $env:LINGJIE_TOOLS_DIR; if (-not $toolsDir) { $toolsDir = $env:DSH_TOOLS_DIR }
  if (-not $toolsDir) { $toolsDir = 'E:\Agent\tools' }
  $Dir = Join-Path $toolsDir 'seep'
}
$marker = Join-Path $Dir 'setup\dsh-plugin-setup.py'
$zip = Join-Path $env:LOCALAPPDATA 'AgentCompatHub\seep-repo.zip'

if (-not (Test-Path $marker)) {
  if ($SkipDownload) { throw "仓库未就绪且指定了 -SkipDownload: $Dir" }
  Write-Host '[Seep] 下载 ZIP（约 230MB；codeload 不支持 Range，单次最长 60 分钟；git clone 实测会中断）...'
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $zip) | Out-Null
  & curl.exe -L --retry 5 --retry-delay 3 --max-time 3600 -o $zip 'https://codeload.github.com/angusdevgo/Seep-Reverse-Lab/zip/refs/heads/main'
  if ($LASTEXITCODE -ne 0) { throw 'ZIP 下载失败；可在浏览器打开 https://github.com/angusdevgo/Seep-Reverse-Lab 下载 ZIP 解压到 ' + $Dir + ' 后加 -SkipDownload 重跑' }
  if (Test-Path $Dir) { Remove-Item $Dir -Recurse -Force }
  New-Item -ItemType Directory -Force -Path $Dir | Out-Null
  & tar.exe -xf $zip -C $Dir --strip-components=1
  if (-not (Test-Path $marker)) { throw "ZIP 解压后未找到 setup\dsh-plugin-setup.py: $Dir" }
}

# seep-lab 技能 provider 改名，避免与宿主默认 filesystem provider 同名冲突
$seepIdx = Join-Path $Dir 'packages\seep-lab\lib\index.js'
if (Test-Path $seepIdx) {
  $code = [IO.File]::ReadAllText($seepIdx)
  if ($code.Contains('ctx.plugin(SkillFilesystem, { customSkillDirs: skillDirs });')) {
    [IO.File]::WriteAllText($seepIdx, $code.Replace('ctx.plugin(SkillFilesystem, { customSkillDirs: skillDirs });', "ctx.plugin(SkillFilesystem, { providerName: 'seep-filesystem', customSkillDirs: skillDirs });"), [Text.UTF8Encoding]::new($false))
    Write-Host '[Seep] 已设置独立 providerName=seep-filesystem'
  }
}

# 去掉 seep-lab 单独注册的会话栏 Lab 按钮：Lab 总闸已整合进零界图标菜单
$seepClient = Join-Path $Dir 'packages\seep-lab\lib\client.js'
if (Test-Path $seepClient) {
  $cc = [IO.File]::ReadAllText($seepClient)
  if ($cc.Contains('conversation.input.right')) {
    $pattern = '(?s)      // 入口〇：输入框右侧的 Lab 开关.*?ctx\.slots\.register\(\s*\{ name: ''conversation\.input\.right'', id: `\$\{NS\}-lab`, order: 20 \},\s*LabToggle,\s*\),\s*\);\r?\n'
    $new = [regex]::Replace($cc, $pattern, "      // Lab 开关已整合进零界图标菜单，不再单独注册 conversation.input.right`r`n")
    if ($new -ne $cc) { [IO.File]::WriteAllText($seepClient, $new, [Text.UTF8Encoding]::new($false)); Write-Host '[Seep] 已移除单独 Lab 按钮（整合进零界图标菜单）' }
  }
}

# DSH 0.4.0-rc.1 自带 dsh.cmd 指向不存在的 app.asar 路径；转发生成指向解包 cli.js 并显式传 resources\runtime
$install = if ($env:DSH_INSTALL_DIR) { $env:DSH_INSTALL_DIR } else { Join-Path $env:ProgramFiles 'DeepSeek Harness' }
$exe = Join-Path $install 'DeepSeek Harness.exe'
$cli = Join-Path $install 'resources\app\dsh\node_modules\@deepseek-ai\dsh-desktop-host\lib\cli.js'
$rt = Join-Path $install 'resources\runtime'
$bin = Join-Path $env:LOCALAPPDATA 'AgentCompatHub\bin'
New-Item -ItemType Directory -Force -Path $bin | Out-Null
$dshCmd = Join-Path $bin 'dsh.cmd'
if ((Test-Path $exe) -and (Test-Path $cli) -and (Test-Path $rt)) {
  $cliUrl = ([Uri]$cli).AbsoluteUri
  $mjs = 'import { runDesktopCli } from ' + (ConvertTo-Json $cliUrl) + ';' + "`n" + 'await runDesktopCli(' + (ConvertTo-Json $rt) + ');' + "`n"
  Set-Content -LiteralPath (Join-Path $bin 'dsh-shim.mjs') -Value $mjs -Encoding UTF8
  Set-Content -LiteralPath $dshCmd -Encoding ASCII -Value @(
    '@echo off',
    'setlocal',
    'set "ELECTRON_RUN_AS_NODE=1"',
    ('"' + $exe + '" --expose-internals "%~dp0dsh-shim.mjs" %*'),
    'exit /b %errorlevel%'
  )
  $env:PATH = $bin + ';' + $env:PATH
  Write-Host "[Seep] dsh 转发: $dshCmd"
}

# 对齐 pnpm store-dir（profile 在 E:，既有 node_modules 的 store 在 C:，不齐会 ERR_PNPM_UNEXPECTED_STORE）
$dshHome = $env:DSH_HOME; if (-not $dshHome) { $dshHome = Join-Path $env:USERPROFILE '.dsh' }
$env:DSH_HOME = $dshHome
$modulesYaml = Join-Path $dshHome "profiles\$Profile\node_modules\.modules.yaml"
if (Test-Path $modulesYaml) {
  $m = [regex]::Match((Get-Content -Raw $modulesYaml), '"storeDir"\s*:\s*"([^"]+)"')
  if ($m.Success) {
    $pnpm = Join-Path $install 'resources\runtime\primary-runtime\dependencies\pnpm\bin\pnpm.mjs'
    if (Test-Path $pnpm) { $env:ELECTRON_RUN_AS_NODE = '1'; & $exe --expose-internals $pnpm config set store-dir $m.Groups[1].Value --global; Remove-Item Env:\ELECTRON_RUN_AS_NODE }
  }
}

# 独立 venv 装 Python 依赖
$venv = Join-Path $env:USERPROFILE '.pi\agent\seep-venv'
$venvPy = Join-Path $venv 'Scripts\python.exe'
$py = $env:SEEP_PYTHON; if (-not $py) { $py = 'python' }
if (-not (Test-Path $venvPy)) { & $py -m venv $venv; $venvPy = Join-Path $venv 'Scripts\python.exe' }
$env:SEEP_PYTHON = $venvPy
& powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $Dir 'setup\extract-deps.ps1')
& powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $Dir 'setup\install-python.ps1')
& $venvPy (Join-Path $Dir 'setup\dsh-plugin-setup.py') --profile $Profile --root $Dir
if ($LASTEXITCODE -ne 0) { throw "dsh-plugin-setup.py 失败（退出码 $LASTEXITCODE）" }

# pnpm 可能以副本安装 seep-lab：把带补丁的 lib 文件同步进 profile 副本
$seepLibSrc = Join-Path $Dir 'packages\seep-lab\lib'
$seepLibDst = Join-Path $dshHome "profiles\$Profile\node_modules\seep-lab\lib"
if ((Test-Path $seepLibSrc) -and (Test-Path $seepLibDst)) {
  foreach ($fn in @('index.js','client.js')) {
    $a = Join-Path $seepLibSrc $fn; $b = Join-Path $seepLibDst $fn
    if ((Test-Path $a) -and ((Test-Path $b) -eq $false -or (Get-FileHash $a).Hash -ne (Get-FileHash $b).Hash)) { Copy-Item $a $b -Force; Write-Host "[Seep] 已同步修补后的 $fn 到 profile 副本" }
  }
}

# pnpm 会把未在 package.json 里的零界插件移到 .ignored，并剪掉 vendor 组件链接：移回并补齐链接
$nm = Join-Path $dshHome "profiles\$Profile\node_modules"
$ignored = Join-Path $nm '.ignored\dsh-reverse-suite'
$live = Join-Path $nm 'dsh-reverse-suite'
if ((Test-Path $ignored) -and -not (Test-Path $live)) { Move-Item $ignored $live; Write-Host '[Seep] 已恢复 dsh-reverse-suite' }
$vendor = Join-Path $live 'vendor'
if (Test-Path $vendor) {
  $relinked = 0
  foreach ($vd in Get-ChildItem -LiteralPath $vendor -Directory) {
    if ($vd.Name.StartsWith('@')) {
      foreach ($sub in Get-ChildItem -LiteralPath $vd.FullName -Directory) {
        $link = Join-Path (Join-Path $nm $vd.Name) $sub.Name
        if (Test-Path $link) { continue }
        New-Item -ItemType Directory -Force -Path (Split-Path -Parent $link) | Out-Null
        New-Item -ItemType Junction -Path $link -Target $sub.FullName | Out-Null; $relinked++
      }
    } else {
      $link = Join-Path $nm $vd.Name
      if (Test-Path $link) { continue }
      New-Item -ItemType Junction -Path $link -Target $vd.FullName | Out-Null; $relinked++
    }
  }
  if ($relinked -gt 0) { Write-Host "[Seep] 已恢复被 pnpm 剪掉的 $relinked 个零界组件链接" }
}

# 把 Seep 技能复制进 DSH 默认技能目录
foreach ($sd in @((Join-Path $Dir 'Tool\skill'), (Join-Path $Dir 'Tool\skill\safe-skills'))) {
  if (-not (Test-Path $sd)) { continue }
  foreach ($sub in Get-ChildItem -LiteralPath $sd -Directory) {
    if ($sub.Name -eq 'safe-skills') { continue }
    if (-not (Test-Path (Join-Path $sub.FullName 'SKILL.md'))) { continue }
    foreach ($t in @((Join-Path $dshHome 'skills'), (Join-Path $env:USERPROFILE '.agents\skills'))) {
      $dst = Join-Path $t $sub.Name
      if (-not (Test-Path $dst)) { New-Item -ItemType Directory -Force -Path $t | Out-Null; Copy-Item $sub.FullName $dst -Recurse -Force }
    }
  }
}

& $venvPy (Join-Path $Dir 'setup\verify-dsh.py') --profile $Profile
Write-Host '[Seep] 完成。若 DSH 已在运行，请重启 DSH 让插件重新注册技能。'