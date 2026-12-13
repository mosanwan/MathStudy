[CmdletBinding()]
param(
    [string]$HtmlPath,
    [switch]$TestBuild
)

$ErrorActionPreference = 'Stop'
if (-not $HtmlPath) { $HtmlPath = Join-Path $PSScriptRoot '..\喵爪奇遇岛.html' }
if (-not $env:JAVA_HOME -or -not $env:ANDROID_HOME) {
    throw 'Set JAVA_HOME and ANDROID_HOME first.'
}
$source = Get-Item -LiteralPath $HtmlPath
if ($source.PSIsContainer -or $source.Length -eq 0) { throw 'Expected a nonempty single-file HTML game.' }
$javaBin = Join-Path $env:JAVA_HOME 'bin'
$tools = Join-Path $env:ANDROID_HOME 'build-tools\35.0.0'
$androidJar = Join-Path $env:ANDROID_HOME 'platforms\android-35\android.jar'
$signing = Join-Path $PSScriptRoot '.signing'
$store = Join-Path $signing 'preview.p12'
$passFile = Join-Path $signing 'preview.pass'
$outputDir = Join-Path $PSScriptRoot 'build'
if ($TestBuild) { $outputDir = Join-Path $outputDir 'smoke' }
$apk = Join-Path $outputDir 'dongting-preview.apk'

function Invoke-AndroidBuildTool([string]$ToolPath, [string[]]$ToolArgs) {
    & $ToolPath @ToolArgs
    if ($LASTEXITCODE -ne 0) { throw "$ToolPath failed with exit code $LASTEXITCODE" }
}

# Reuse the same signing identity so reinstalling over the preview preserves game progress.
New-Item -ItemType Directory -Force -Path $signing, $outputDir | Out-Null
if (-not (Test-Path -LiteralPath $store)) {
    $bytes = New-Object byte[] 32
    $random = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try { $random.GetBytes($bytes) } finally { $random.Dispose() }
    [IO.File]::WriteAllText($passFile, [Convert]::ToBase64String($bytes), [Text.Encoding]::ASCII)
    Invoke-AndroidBuildTool "$javaBin\keytool.exe" @(
        '-genkeypair', '-alias', 'preview', '-storetype', 'PKCS12', '-keystore', $store,
        '-storepass:file', $passFile, '-keypass:file', $passFile, '-keyalg', 'RSA',
        '-keysize', '2048', '-validity', '10000', '-dname', 'CN=Dongting Preview', '-noprompt'
    )
}

$work = Join-Path $outputDir ([Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path "$work\assets", "$work\classes" | Out-Null
try {
    Copy-Item -LiteralPath $source.FullName -Destination "$work\assets\index.html"
    Invoke-AndroidBuildTool "$tools\aapt2.exe" @('compile', '--dir', "$PSScriptRoot\res", '-o', "$work\res.zip")
    Invoke-AndroidBuildTool "$tools\aapt2.exe" @(
        'link', '-I', $androidJar, '--manifest', "$PSScriptRoot\AndroidManifest.xml",
        '-A', "$work\assets", '-o', "$work\game.apk", "$work\res.zip"
    )
    Invoke-AndroidBuildTool "$javaBin\javac.exe" @(
        '-encoding', 'UTF-8', '-source', '8', '-target', '8',
        '-bootclasspath', "$androidJar;$tools\core-lambda-stubs.jar",
        '-d', "$work\classes", "$PSScriptRoot\src\MainActivity.java"
    )
    Invoke-AndroidBuildTool "$javaBin\jar.exe" @('cf', "$work\code.jar", '-C', "$work\classes", '.')
    Invoke-AndroidBuildTool "$tools\d8.bat" @('--lib', $androidJar, '--min-api', '26', '--output', $work, "$work\code.jar")
    Invoke-AndroidBuildTool "$javaBin\jar.exe" @('uf0', "$work\game.apk", '-C', $work, 'classes.dex')
    Invoke-AndroidBuildTool "$tools\zipalign.exe" @('4', "$work\game.apk", "$work\aligned.apk")
    Invoke-AndroidBuildTool "$tools\apksigner.bat" @(
        'sign', '--ks', $store, '--ks-key-alias', 'preview', '--ks-pass', "file:$passFile",
        '--v4-signing-enabled', 'false', '--out', "$work\signed.apk", "$work\aligned.apk"
    )
    Invoke-AndroidBuildTool "$tools\apksigner.bat" @('verify', "$work\signed.apk")
    Invoke-AndroidBuildTool "$tools\zipalign.exe" @('-c', '4', "$work\signed.apk")
    Copy-Item -LiteralPath "$work\signed.apk" -Destination $apk -Force
    Write-Output $apk
} finally {
    $resolved = (Resolve-Path -LiteralPath $work).ProviderPath
    if ((Split-Path -Path $resolved -Parent) -eq $outputDir -and (Split-Path -Path $resolved -Leaf) -match '^[0-9a-f]{32}$') {
        Remove-Item -LiteralPath $resolved -Recurse -Force
    }
}
