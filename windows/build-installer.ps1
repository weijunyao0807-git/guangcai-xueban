param(
  [Parameter(Mandatory=$true)][string]$Compiler,
  [string]$Payload=(Join-Path $PSScriptRoot '../build/windows-2.0.2'),
  [string]$Destination=(Join-Path $PSScriptRoot '../build/multiplatform-release')
)
$ErrorActionPreference='Stop'
$Compiler=(Resolve-Path -LiteralPath $Compiler).Path
$Payload=(Resolve-Path -LiteralPath $Payload).Path
New-Item -ItemType Directory -Force $Destination | Out-Null
$Destination=(Resolve-Path -LiteralPath $Destination).Path
& $Compiler "/DPayload=$Payload" "/DOutputFolder=$Destination" (Join-Path $PSScriptRoot 'installer.iss')
if($LASTEXITCODE -ne 0){throw "Installer compiler failed: $LASTEXITCODE"}
$package=Join-Path $Destination 'guangcai-xueban-windows-2.0.2-preview-x64-setup.exe'
if(!(Test-Path -LiteralPath $package)){throw 'Setup executable not found'}
$hash=(Get-FileHash -LiteralPath $package -Algorithm SHA256).Hash.ToLowerInvariant()
"$hash  $([IO.Path]::GetFileName($package))" | Set-Content -Encoding ascii (Join-Path $Destination 'SHA256SUMS-Windows-Setup-2.0.2.txt')
Get-Item -LiteralPath $package