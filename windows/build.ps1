param([string]$Destination=(Join-Path $PSScriptRoot '../build/windows-2.0.2'))
$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$version='1.0.4370.26'
$expected='1c0dacac84b70109b3fd42f90c53a0ba942abc3a87590d7a4e0ccd86e4a06cf4'
$cache=Join-Path $root 'build/webview2.nupkg'
$sdk=Join-Path $root 'build/webview2'
New-Item -ItemType Directory -Force (Split-Path $cache),$Destination | Out-Null
if(!(Test-Path -LiteralPath $cache)){
    Invoke-WebRequest "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg" -OutFile $cache
}
if((Get-FileHash -Algorithm SHA256 -LiteralPath $cache).Hash.ToLowerInvariant() -ne $expected){throw 'WebView2 SDK hash mismatch'}
if(!(Test-Path -LiteralPath (Join-Path $sdk 'lib/net462/Microsoft.Web.WebView2.Core.dll'))){
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    [IO.Compression.ZipFile]::ExtractToDirectory($cache,$sdk)
}
$Destination=(Resolve-Path $Destination).Path
$view=Join-Path $Destination 'Viewer'
$school=Join-Path $Destination 'School'
New-Item -ItemType Directory -Force $view,$school | Out-Null
foreach($name in 'core.js','style.css','campus.png','icon.svg'){Copy-Item -LiteralPath (Join-Path $root "viewer/dist/$name") -Destination $view -Force}
$utf8=[Text.UTF8Encoding]::new($false)
$css=[IO.File]::ReadAllText((Join-Path $view 'style.css'))+"`n"+[IO.File]::ReadAllText((Join-Path $PSScriptRoot 'desktop.css'))
[IO.File]::WriteAllText((Join-Path $view 'style.css'),$css,$utf8)
$html=[IO.File]::ReadAllText((Join-Path $root 'viewer/dist/index.html')).Replace('name="client" content="web"','name="client" content="windows"').Replace('<html lang="zh-CN">','<html lang="zh-CN" class="windows-client">')
[IO.File]::WriteAllText((Join-Path $view 'index.html'),$html,$utf8)
$app=[IO.File]::ReadAllText((Join-Path $root 'viewer/dist/app.js'))
$app=$app.Replace("const APP_VERSION='2.0.3';", "const APP_VERSION='2.0.2';").Replace("content==='android'","content==='windows'").Replace('安卓端','Windows 端').Replace('Android 密钥库','Windows DPAPI').Replace('手机锁屏','Windows 帐户锁屏').Replace('手机设置锁屏','Windows 设置锁屏').Replace('应用私有目录','当前 Windows 用户本机应用目录').Replace('不进入系统备份','不上传云端').Replace('首次可在学伴原生登录页输入账号密码并加密记住','可在校方登录窗口点击「记住账号」并加密保存').Replace('未勾选时只保存学号。','未保存账号时使用校方原页登录。').Replace('未勾选时只记住学号，下次输入密码即可。','未保存账号时直接使用校方原页登录。').Replace('勾选「自动登录」后','点击「记住账号」后').Replace('勾选「自动登录」','点击「记住账号」').Replace('联网时会向 GitHub 请求公开版本信息以检查更新，不发送账号、学号、密码或学业数据。','Windows 端从项目 GitHub 页面下载新版；不上传学号、密码或学业数据。').Replace('联网时自动检查','手动核对版本')
$app=$app.Replace('window.__kebanDownload=applyDownload;','window.__kebanDownload=applyDownload;window.__kebanNativeNotice=toast;')
$app=$app.Replace('function checkUpdate(manual=false){','function checkUpdate(manual=false){if(native){if(manual)cmd("check-update");return;}')
[IO.File]::WriteAllText((Join-Path $view 'app.js'),$app,$utf8)
Copy-Item -LiteralPath (Join-Path $root 'gateway.js'),(Join-Path $root 'reader.js'),(Join-Path $PSScriptRoot 'src/login-win.js') -Destination $school -Force
$lib=Join-Path $sdk 'lib/net462'
foreach($name in 'Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll'){Copy-Item -LiteralPath (Join-Path $lib $name) -Destination $Destination -Force}
Copy-Item -LiteralPath (Join-Path $sdk 'runtimes/win-x64/native/WebView2Loader.dll') -Destination $Destination -Force
Copy-Item -LiteralPath (Join-Path $sdk 'LICENSE.txt') -Destination (Join-Path $Destination 'Microsoft.WebView2-LICENSE.txt') -Force
Copy-Item -LiteralPath (Join-Path $sdk 'NOTICE.txt') -Destination (Join-Path $Destination 'Microsoft.WebView2-NOTICE.txt') -Force
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'README.md') -Destination (Join-Path $Destination 'README.md') -Force
$csc=Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
if(!(Test-Path -LiteralPath $csc)){throw 'Windows .NET Framework 4.8 compiler missing'}
$sources=@(Get-ChildItem -File -LiteralPath (Join-Path $PSScriptRoot 'src') -Filter '*.cs' | ForEach-Object FullName)
$exe=Join-Path $Destination 'GuangcaiXueban.exe'
$refs=@('/r:System.dll','/r:System.Core.dll','/r:System.Drawing.dll','/r:System.Windows.Forms.dll','/r:System.Web.Extensions.dll','/r:System.Security.dll',("/r:"+ (Join-Path $lib 'Microsoft.Web.WebView2.Core.dll')),("/r:"+ (Join-Path $lib 'Microsoft.Web.WebView2.WinForms.dll')))
& $csc /nologo /target:winexe /platform:x64 /optimize+ /codepage:65001 "/win32icon:$PSScriptRoot/app.ico" "/win32manifest:$PSScriptRoot/app.manifest" "/out:$exe" @refs @sources
if($LASTEXITCODE -ne 0){throw "Windows build failed: $LASTEXITCODE"}
Get-Item -LiteralPath $exe | Select-Object FullName,Length
