#define AppVersion "2.0.2"
#ifndef Payload
  #define Payload "..\build\windows-2.0.2"
#endif
#ifndef OutputFolder
  #define OutputFolder "..\build\multiplatform-release"
#endif
[Setup]
AppId={{74C786E0-75A5-4D93-ADF0-C75D307AB2A9}
AppName=广财学伴
AppVersion={#AppVersion}
AppPublisher=广财学伴（非官方）
AppPublisherURL=https://github.com/weijunyao0807-git/guangcai-xueban
AppSupportURL=https://github.com/weijunyao0807-git/guangcai-xueban/issues
AppUpdatesURL=https://github.com/weijunyao0807-git/guangcai-xueban/releases
DefaultDirName={localappdata}\Programs\GuangcaiXueban
DefaultGroupName=广财学伴
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0
UninstallDisplayIcon={app}\GuangcaiXueban.exe
OutputDir={#OutputFolder}
OutputBaseFilename=guangcai-xueban-windows-2.0.2-preview-x64-setup
SetupIconFile=app.ico
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
CloseApplications=yes
RestartApplications=no
VersionInfoVersion=2.0.2.0
VersionInfoDescription=广财学伴 Windows 安装程序
VersionInfoProductName=广财学伴
[Languages]
Name: "chinesesimplified"; MessagesFile: "compiler:Languages\ChineseSimplified.isl"
[Tasks]
Name: "desktopicon"; Description: "创建桌面快捷方式"; GroupDescription: "快捷方式"
[Files]
Source: "{#Payload}\GuangcaiXueban.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#Payload}\Microsoft.Web.WebView2.Core.dll"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#Payload}\Microsoft.Web.WebView2.WinForms.dll"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#Payload}\Microsoft.WebView2-LICENSE.txt"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#Payload}\Microsoft.WebView2-NOTICE.txt"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#Payload}\README.md"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#Payload}\WebView2Loader.dll"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#Payload}\School\gateway.js"; DestDir: "{app}\School"; Flags: ignoreversion
Source: "{#Payload}\School\login-win.js"; DestDir: "{app}\School"; Flags: ignoreversion
Source: "{#Payload}\School\reader.js"; DestDir: "{app}\School"; Flags: ignoreversion
Source: "{#Payload}\Viewer\app.js"; DestDir: "{app}\Viewer"; Flags: ignoreversion
Source: "{#Payload}\Viewer\campus.png"; DestDir: "{app}\Viewer"; Flags: ignoreversion
Source: "{#Payload}\Viewer\core.js"; DestDir: "{app}\Viewer"; Flags: ignoreversion
Source: "{#Payload}\Viewer\icon.svg"; DestDir: "{app}\Viewer"; Flags: ignoreversion
Source: "{#Payload}\Viewer\index.html"; DestDir: "{app}\Viewer"; Flags: ignoreversion
Source: "{#Payload}\Viewer\style.css"; DestDir: "{app}\Viewer"; Flags: ignoreversion
[Icons]
Name: "{group}\广财学伴"; Filename: "{app}\GuangcaiXueban.exe"; WorkingDir: "{app}"
Name: "{autodesktop}\广财学伴"; Filename: "{app}\GuangcaiXueban.exe"; WorkingDir: "{app}"; Tasks: desktopicon
[Run]
Filename: "{app}\GuangcaiXueban.exe"; Description: "打开广财学伴"; Flags: nowait postinstall skipifsilent