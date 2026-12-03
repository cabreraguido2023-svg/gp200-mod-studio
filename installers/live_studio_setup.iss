; Live Studio - Instalador oficial para Windows 10/11 (Inno Setup 6)
#ifndef AppVersion
  #define AppVersion "1.5.8"
#endif

[Setup]
AppId={{B7F4E2C1-89A3-4D6E-91B5-3C8A1F7D2E90}
AppName=Live Studio
AppVersion={#AppVersion}
AppVerName=Live Studio {#AppVersion}
AppPublisher=LiveStage Labs
AppPublisherURL=https://livestage-labs.github.io/
AppSupportURL=https://github.com/livestage-labs/gp200-mod-studio
AppUpdatesURL=https://livestage-labs.github.io/
DefaultDirName={autopf}\Live Studio
DefaultGroupName=Live Studio
AllowNoIcons=yes
PrivilegesRequired=lowest
PrivilegesRequiredOverridesAllowed=dialog
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir=..\dist
OutputBaseFilename=Live-Studio-Windows-Setup
SetupIconFile=live_studio.ico
UninstallDisplayIcon={app}\LiveStudio.exe
UninstallDisplayName=Live Studio
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
CloseApplications=yes
RestartApplications=no

[Languages]
Name: "spanish"; MessagesFile: "compiler:Languages\Spanish.isl"
Name: "english"; MessagesFile: "compiler:Default.isl"
Name: "portuguese"; MessagesFile: "compiler:Languages\BrazilianPortuguese.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"

[Files]
Source: "..\dist\LiveStudio\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\Live Studio"; Filename: "{app}\LiveStudio.exe"; IconFilename: "{app}\LiveStudio.exe"; Comment: "Live Studio - Editor y Control para Valeton GP-200"
Name: "{group}\Desinstalar Live Studio"; Filename: "{uninstallexe}"
Name: "{autodesktop}\Live Studio"; Filename: "{app}\LiveStudio.exe"; IconFilename: "{app}\LiveStudio.exe"; Tasks: desktopicon; Comment: "Live Studio - Editor y Control para Valeton GP-200"

[Run]
Filename: "{app}\LiveStudio.exe"; Description: "{cm:LaunchProgram,Live Studio}"; Flags: nowait postinstall skipifsilent
