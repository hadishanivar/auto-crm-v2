<#
.SYNOPSIS
    ساخت کامل فایل نصبی ویندوز (.exe) برای «اتو CRM» — نسخهٔ SQLite.

.DESCRIPTION
    همهٔ مراحل با یک دستور:
      1) نصب وابستگی‌ها (و نصب خودکار Electron در صورت نبودن)
      2) بیلد Next.js در حالت standalone
      3) آماده‌سازی بستهٔ dist-app (سرور + استاتیک + public + درایور SQLite)
      4) دانلود Node قابل‌حمل برای بسته (تا کاربر نیازی به نصب Node نداشته باشد)
      5) ساخت نصب‌کنندهٔ NSIS و نسخهٔ Portable با electron-builder

    پایگاه دادهٔ برنامه SQLite است و در اولین اجرا خودکار ساخته می‌شود؛
    بنابراین هیچ نیازی به نصب PostgreSQL یا هر سرویس دیگری نیست.

    خروجی در پوشهٔ release\ قرار می‌گیرد.

.PARAMETER SkipInstall
    اگر وابستگی‌ها قبلاً نصب شده‌اند، npm install انجام نمی‌شود.

.PARAMETER NodeVersion
    نسخهٔ Node قابل‌حملی که داخل بسته قرار می‌گیرد.

.PARAMETER SkipNodeRuntime
    Node قابل‌حمل دانلود نشود (برنامه از رانتایم داخلی Electron استفاده می‌کند).

.EXAMPLE
    powershell -ExecutionPolicy Bypass -File scripts\build-exe.ps1
#>

[CmdletBinding()]
param(
    [switch]$SkipInstall,
    [string]$NodeVersion = "22.14.0",
    [switch]$SkipNodeRuntime
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot

function Write-Step($Message) {
    Write-Host ""
    Write-Host "==> $Message" -ForegroundColor Cyan
}

Push-Location $Root
try {
    Write-Host ""
    Write-Host "==============================================" -ForegroundColor DarkCyan
    Write-Host "  Auto CRM (SQLite) - Windows EXE Builder" -ForegroundColor White
    Write-Host "==============================================" -ForegroundColor DarkCyan

    # --------------------------------------------------------- 0) prerequisites
    Write-Step "بررسی پیش‌نیازها..."
    $NodeCurrent = (& node --version)
    if ($LASTEXITCODE -ne 0) { throw "Node.js نصب نیست. نسخهٔ ۲۰ یا بالاتر را نصب کنید." }
    Write-Host "Node.js نصب‌شده: $NodeCurrent"
    Write-Host "پایگاه داده    : SQLite (بدون نیاز به نصب سرویس)"

    if (-not (Test-Path (Join-Path $Root "desktop\icon.png"))) {
        throw "desktop\icon.png پیدا نشد. electron-builder به یک آیکون نیاز دارد."
    }

    # -------------------------------------------------------- 1) dependencies
    if ($SkipInstall) {
        Write-Step "نصب وابستگی‌ها رد شد (-SkipInstall)."
    }
    else {
        Write-Step "نصب وابستگی‌ها..."
        & npm install
        if ($LASTEXITCODE -ne 0) { throw "npm install ناموفق بود." }
    }

    if (-not (Test-Path (Join-Path $Root "node_modules\electron"))) {
        Write-Step "Electron پیدا نشد؛ در حال نصب خودکار..."
        & npm install -D electron@33.2.1 electron-builder@25.1.8
        if ($LASTEXITCODE -ne 0) { throw "نصب Electron ناموفق بود." }
    }

    # ------------------------------------------------------------- 2) build
    Write-Step "بیلد Next.js (حالت standalone)..."
    & npm run build
    if ($LASTEXITCODE -ne 0) { throw "next build ناموفق بود." }

    # ---------------------------------------------------- 3) prepare payload
    Write-Step "آماده‌سازی بستهٔ dist-app..."
    & node scripts/prepare-standalone.mjs
    if ($LASTEXITCODE -ne 0) { throw "prepare-standalone ناموفق بود." }

    # ------------------------------------------------- 4) portable node runtime
    if ($SkipNodeRuntime) {
        Write-Step "دانلود Node قابل‌حمل رد شد (-SkipNodeRuntime)."
    }
    else {
        Write-Step "دانلود Node قابل‌حمل v$NodeVersion برای بسته..."
        $RuntimeDir = Join-Path $Root "dist-app\runtime"
        $NodeExe = Join-Path $RuntimeDir "node.exe"

        if (Test-Path $NodeExe) {
            Write-Host "node.exe از قبل وجود دارد؛ دانلود انجام نمی‌شود." -ForegroundColor Yellow
        }
        else {
            $ZipName = "node-v$NodeVersion-win-x64.zip"
            $ZipUrl = "https://nodejs.org/dist/v$NodeVersion/$ZipName"
            $TempZip = Join-Path $env:TEMP $ZipName
            $TempExtract = Join-Path $env:TEMP "node-runtime-extract"

            [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
            Invoke-WebRequest -Uri $ZipUrl -OutFile $TempZip -UseBasicParsing

            if (Test-Path $TempExtract) { Remove-Item $TempExtract -Recurse -Force }
            Expand-Archive -Path $TempZip -Force -DestinationPath $TempExtract

            New-Item -ItemType Directory -Force -Path $RuntimeDir | Out-Null
            $ExtractedNode = Join-Path $TempExtract "node-v$NodeVersion-win-x64\node.exe"
            if (-not (Test-Path $ExtractedNode)) { throw "node.exe داخل فایل دانلودی پیدا نشد." }
            Copy-Item -Path $ExtractedNode -Destination $NodeExe -Force

            Remove-Item $TempZip -Force -ErrorAction SilentlyContinue
            Remove-Item $TempExtract -Recurse -Force -ErrorAction SilentlyContinue
            Write-Host "Node قابل‌حمل در dist-app\runtime\node.exe قرار گرفت." -ForegroundColor Green
        }
    }

    # ---------------------------------------------------- 5) electron-builder
    Write-Step "ساخت فایل نصبی ویندوز با electron-builder..."
    & npx electron-builder --win --x64
    if ($LASTEXITCODE -ne 0) { throw "electron-builder ناموفق بود." }

    Write-Host ""
    Write-Host "==============================================" -ForegroundColor Green
    Write-Host "  ساخت با موفقیت انجام شد!" -ForegroundColor Green
    Write-Host "==============================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "خروجی‌ها در پوشهٔ: $Root\release" -ForegroundColor White
    Get-ChildItem -Path (Join-Path $Root "release") -Filter "*.exe" -ErrorAction SilentlyContinue |
        ForEach-Object { Write-Host ("  - {0}  ({1:N1} MB)" -f $_.Name, ($_.Length / 1MB)) -ForegroundColor Gray }
    Write-Host ""
    Write-Host "اجرای سریع برای تست:" -ForegroundColor Yellow
    Write-Host "  release\win-unpacked\`"Auto CRM.exe`"" -ForegroundColor White
    Write-Host ""
}
finally {
    Pop-Location
}
