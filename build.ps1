param(
  [string] $Web = (Join-Path $PSScriptRoot './viewer/dist'),
  [string] $Jdk = (Join-Path $PSScriptRoot '../keban-checks/toolchain/jdk17.0.21_1'),
  [string] $Tools = (Join-Path $PSScriptRoot '../keban-checks/toolchain/android-16'),
  [string] $Platform = (Join-Path $PSScriptRoot '../keban-checks/toolchain/android-36/android.jar'),
  [string] $Destination = (Join-Path $PSScriptRoot '../广财学伴.apk'),
  [string] $SigningDirectory = (Join-Path $PSScriptRoot '.signing-local')
)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$web = (Resolve-Path -LiteralPath $Web).Path
$jdk = (Resolve-Path -LiteralPath $Jdk).Path
$tools = (Resolve-Path -LiteralPath $Tools).Path
$platform = (Resolve-Path -LiteralPath $Platform).Path
$java=Join-Path $jdk 'bin/java.exe'
$aapt=Join-Path $Tools 'aapt2.exe'
$signer=Join-Path $Tools 'lib/apksigner.jar'
$build = Join-Path $PSScriptRoot ('build/' + [System.Guid]::NewGuid().ToString('N'))
$identity = $SigningDirectory
New-Item -ItemType Directory -Force -Path "$build/assets","$build/obj","$build/dex",$identity | Out-Null
Push-Location $build
try {
  Copy-Item -LiteralPath "$Web/style.css","$Web/icon.svg","$Web/campus.png","$Web/app.js","$PSScriptRoot/reader.js","$PSScriptRoot/gateway.js","$PSScriptRoot/login.js" -Destination "$build/assets"
  $utf8 = New-Object System.Text.UTF8Encoding($false)
  [IO.File]::WriteAllText((Join-Path $build 'assets/core.js'), ((Get-Content -Raw -LiteralPath "$Web/core.js" -Encoding utf8) -replace "if \(typeof module==='object'\)module.exports=createKebanCore\(\);",""), $utf8)
  [IO.File]::WriteAllText((Join-Path $build 'assets/index.html'), ((Get-Content -Raw -LiteralPath "$Web/index.html" -Encoding utf8).Replace('content="web"', 'content="android"')), $utf8)
  Copy-Item -LiteralPath "$PSScriptRoot/res" -Destination 'res' -Recurse
  Copy-Item -LiteralPath "$PSScriptRoot/AndroidManifest.xml",$Platform -Destination '.'
  & $aapt compile --dir res -o compiled.zip
  & $aapt link -I android.jar --manifest AndroidManifest.xml -A assets -o plain.apk compiled.zip
  & "$jdk/bin/javac.exe" -encoding UTF-8 -source 8 -target 8 -bootclasspath "$Tools\core-lambda-stubs.jar;$Platform" -d obj "$PSScriptRoot/src/MainActivity.java" "$PSScriptRoot/src/LoginPanel.java" "$PSScriptRoot/src/CredentialSetup.java" "$PSScriptRoot/src/Vault.java" "$PSScriptRoot/src/AcademicRecords.java" "$PSScriptRoot/src/AcademicStore.java" "$PSScriptRoot/src/RecordCipher.java" "$PSScriptRoot/src/SchoolPages.java" "$PSScriptRoot/src/SyncQueue.java" "$PSScriptRoot/src/UpdateProvider.java" "$PSScriptRoot/src/UpdateDownloadService.java" "$PSScriptRoot/src/DownloadRange.java"
  & "$jdk/bin/jar.exe" cf java.jar -C obj .
  & $java -cp "$Tools/lib/d8.jar" com.android.tools.r8.D8 --min-api 28 --lib $Platform --output dex java.jar
  & "$jdk/bin/jar.exe" uf plain.apk -C dex classes.dex
  & "$tools/zipalign.exe" -f 4 plain.apk aligned.apk
  $store=Join-Path $identity 'local.p12'
  $protection=Join-Path $identity 'user.dpapi'
  if (!(Test-Path -LiteralPath $protection)) {
    if (Test-Path -LiteralPath $store){throw 'Cannot recover signing password, original key retained.'}
    $bytes=[System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32)
    [IO.File]::WriteAllBytes($protection,[System.Security.Cryptography.ProtectedData]::Protect($bytes,$null,[System.Security.Cryptography.DataProtectionScope]::CurrentUser))
  }
  if (-not $env:KEBAN_LOCAL_SIGN) {
    $env:KEBAN_LOCAL_SIGN=[convert]::ToBase64String([System.Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($protection),$null,[System.Security.Cryptography.DataProtectionScope]::CurrentUser))
  }
  if (!(Test-Path -LiteralPath $store)) {
    & "$jdk/bin/keytool.exe" -genkeypair -keystore $store -storetype PKCS12 -storepass:env KEBAN_LOCAL_SIGN -keypass:env KEBAN_LOCAL_SIGN -alias keban -keyalg RSA -keysize 3072 -validity 9000 -dname 'CN=Keban Personal Android,OU=Local Build'
  }
  & $java -jar $signer sign --ks $store --ks-pass env:KEBAN_LOCAL_SIGN --ks-key-alias keban --v4-signing-enabled false --out signed.apk aligned.apk
  & $java -jar $signer verify --verbose signed.apk
  & "$tools/zipalign.exe" -c 4 signed.apk
  & $aapt dump badging signed.apk | Select-String "^package:|^sdkVersion|^targetSdkVersion|^application-label:|^launchable-activity|^uses-permission"
  Copy-Item -LiteralPath signed.apk -Destination $Destination -Force
  Get-Item -LiteralPath $Destination | Select-Object Name,Length
} finally {
  $env:KEBAN_LOCAL_SIGN=$null
  Pop-Location
}

