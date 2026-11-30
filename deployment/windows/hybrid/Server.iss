[Setup]
AppId=MonMagasinHybridServer12
AppName=Mon Magasin Serveur Hybride
AppVersion=1.2.0
DefaultDirName={autopf}\Mon Magasin Serveur
DisableDirPage=yes
DisableProgramGroupPage=yes
PrivilegesRequired=admin
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir=..\..\..\dist-server
OutputBaseFilename=Mon-Magasin-Serveur-Hybride-1.2.0-x64
Compression=lzma2
SolidCompression=yes
Uninstallable=no
CreateAppDir=no
SetupLogging=yes
[Languages]
Name: "french"; MessagesFile: "compiler:Languages\French.isl"
[Files]
Source: "..\..\..\candidate\*"; DestDir: "{tmp}\MonMagasinPayload"; Flags: recursesubdirs createallsubdirs ignoreversion deleteafterinstall
[Code]
procedure CurStepChanged(CurStep: TSetupStep);
var ResultCode: Integer;
begin
  if CurStep = ssPostInstall then begin
    if not Exec(ExpandConstant('{sys}\WindowsPowerShell\v1.0\powershell.exe'), '-NoProfile -ExecutionPolicy Bypass -File "' + ExpandConstant('{tmp}\MonMagasinPayload\windows\hybrid\Install-Hybrid.ps1') + '"', '', SW_SHOW, ewWaitUntilTerminated, ResultCode) then
      RaiseException('Impossible de lancer l''assistant serveur.');
    if ResultCode <> 0 then
      RaiseException('Installation interrompue. Conservez les dossiers et demandez un diagnostic.');
  end;
end;
