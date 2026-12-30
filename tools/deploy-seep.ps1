# 手动部署 Seep-Reverse-Lab 到 DSH（与 exe 里「逆向工作台 (Seep) 一键部署」同一套步骤）
# 用法：powershell -NoProfile -ExecutionPolicy Bypass -File tools\deploy-seep.ps1 [-Profile desktop] [-Dir <目录>] [-SkipDownload]
param([string]$Profile = 'desktop', [string]$Dir = '', [switch]$SkipDownload)
$ErrorActionPreference = 'Stop'
if (-not $Dir) { $Dir = Join-Path $env:LOCALAPPDATA 'AgentCompatHub\Seep-Reverse-Lab' }
$marker = Join-Path $Dir 'setup\dsh-plugin-setup.py'
$zip = Join-Path $env:LOCALAPPDATA 'AgentCompatHub\seep-repo.zip'

if (-not (Test-Path $marker)) {
  if ($SkipDownload) { throw "仓库未就绪且指定了 -SkipDownload: $Dir" }
  Write-Host '[Seep] 下载 ZIP（约 230MB，支持断点续传；本机实测 git clone 会因连接中断失败）...'
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $zip) | Out-Null
  & curl.exe -L --retry 5 -C - --max-time 2400 -o $zip 'https://codeload.github.com/angusdevgo/Seep-Reverse-Lab/zip/refs/heads/main'
  if ($LASTEXITCODE -ne 0) { throw 'ZIP 下载失败；可在浏览器打开 https://github.com/angusdevgo/Seep-Reverse-Lab 下载 ZIP 解压到 ' + $Dir + ' 后加 -SkipDownload 重跑' }
  if (Test-Path $Dir) { Remove-Item $Dir -Recurse -Force }
  New-Item -ItemType Directory -Force -Path $Dir | Out-Null
  & tar.exe -xf $zip -C $Dir --strip-components=1
  if (-not (Test-Path $marker)) { throw "ZIP 解压后未找到 setup\dsh-plugin-setup.py: $Dir" }
}

# 生成 dsh.cmd 转发脚本（DSH 0.4.0-rc.1 自带 dsh.cmd 指向 app.asar，解包安装下不可用）
$dshCmd = $null
try { $c = Get-Command dsh -ErrorAction SilentlyContinue; if ($c) { & $c.Source --version *> $null; if ($LASTEXITCODE -eq 0) { $dshCmd = $c.Source } } } catch {}
if (-not $dshCmd) {
  $install = if ($env:DSH_INSTALL_DIR) { $env:DSH_INSTALL_DIR } else { Join-Path $env:ProgramFiles 'DeepSeek Harness' }
  $exe = Join-Path $install 'DeepSeek Harness.exe'
  $cli = Join-Path $install 'resources\app\dsh\node_modules\@deepseek-ai\dsh-desktop-host\lib\cli.js'
  if ((Test-Path $exe) -and (Test-Path $cli)) {
    $bin = Join-Path $env:LOCALAPPDATA 'AgentCompatHub\bin'
    New-Item -ItemType Directory -Force -Path $bin | Out-Null
    $dshCmd = Join-Path $bin 'dsh.cmd'
    Set-Content -LiteralPath $dshCmd -Encoding ASCII -Value @(
      '@echo off',
      'setlocal',
      'set "ELECTRON_RUN_AS_NODE=1"',
      ('"' + $exe + '" --expose-internals "' + $cli + '" %*'),
      'exit /b %errorlevel%'
    )
  }
}
if ($dshCmd) { $env:PATH = (Split-Path -Parent $dshCmd) + ';' + $env:PATH; Write-Host "[Seep] dsh 命令: $dshCmd" }
else { Write-Warning '未找到可用的 dsh 命令，dsh-plugin-setup.py 可能报 PATH 里找不到 dsh' }

$py = $env:SEEP_PYTHON; if (-not $py) { $py = 'python' }
if (Test-Path (Join-Path $Dir 'setup\extract-deps.ps1')) { & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $Dir 'setup\extract-deps.ps1') }
if (Test-Path (Join-Path $Dir 'setup\install-python.ps1')) { & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $Dir 'setup\install-python.ps1') }
& $py (Join-Path $Dir 'setup\dsh-plugin-setup.py') --profile $Profile --root $Dir
if ($LASTEXITCODE -ne 0) { throw "dsh-plugin-setup.py 失败（退出码 $LASTEXITCODE）" }
if (Test-Path (Join-Path $Dir 'setup\verify-dsh.py')) { & $py (Join-Path $Dir 'setup\verify-dsh.py') }
Write-Host "[Seep] 完成。重启 DSH 后在「Seep Lab」面板查看。"
