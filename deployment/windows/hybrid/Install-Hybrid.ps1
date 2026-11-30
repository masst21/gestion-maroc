#Requires -RunAsAdministrator
param([string]$InputFile)
$ErrorActionPreference='Stop'
$root=Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$target=Join-Path $env:ProgramFiles 'Mon Magasin Serveur'
$private=Join-Path $env:ProgramData 'MonMagasinServer'
$pgHome=Join-Path $env:ProgramFiles 'MonMagasinPostgreSQL'
$pgData=Join-Path $env:ProgramData 'MonMagasinPostgreSQL'
$pgSvc='MonMagasinPostgreSQL'
$utf8=New-Object System.Text.UTF8Encoding($false)
function Fail([string]$m){throw $m}
function ACL([string]$p,[string]$access=''){
 $a=@($p,'/inheritance:r','/grant:r','*S-1-5-32-544:(OI)(CI)F','*S-1-5-18:(OI)(CI)F');if($access){$a+=$access}
 & icacls @a | Out-Null;if($LASTEXITCODE -ne 0){Fail 'Protection du dossier impossible.'}
}
function Secret(){ $b=New-Object byte[] 32;$rng=[Security.Cryptography.RandomNumberGenerator]::Create();try{$rng.GetBytes($b)}finally{$rng.Dispose()};return ([BitConverter]::ToString($b).Replace('-','').ToLowerInvariant()+'Aa1!') }
function FreePort([int]$first){for($n=$first;$n -lt ($first+50);$n++){ $l=$null;try{$l=[Net.Sockets.TcpListener]::new([Net.IPAddress]::Any,$n);$l.Start();return $n}catch{}finally{if($l){$l.Stop()}}};Fail 'Aucun port disponible.'}
function Task([string]$name,[string]$exe,[string]$arguments,[object]$trigger){
 $a=New-ScheduledTaskAction -Execute $exe -Argument $arguments -WorkingDirectory $target
 $p=New-ScheduledTaskPrincipal -UserId 'S-1-5-19' -LogonType ServiceAccount -RunLevel Limited
 $s=New-ScheduledTaskSettingsSet -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1) -ExecutionTimeLimit ([TimeSpan]::Zero) -MultipleInstances IgnoreNew -StartWhenAvailable
 Register-ScheduledTask -TaskName $name -Action $a -Trigger $trigger -Principal $p -Settings $s | Out-Null
}
function FormInput {
 Add-Type -AssemblyName System.Windows.Forms
 Add-Type -AssemblyName System.Drawing
 $form=New-Object Windows.Forms.Form;$form.Text='Mon Magasin - Nouveau serveur 1.2.0';$form.Width=580;$form.Height=390;$form.StartPosition='CenterScreen';$form.FormBorderStyle='FixedDialog';$form.MaximizeBox=$false
 $labels=@('Nom du magasin','Nom de l administrateur','Adresse e-mail','Mot de passe (12 caracteres minimum)','Confirmer le mot de passe')
 $boxes=@()
 for($i=0;$i -lt 5;$i++){$y=20+52*$i;$label=New-Object Windows.Forms.Label;$label.Text=$labels[$i];$label.SetBounds(16,$y,535,20);$form.Controls.Add($label);$box=New-Object Windows.Forms.TextBox;$box.SetBounds(16,($y+21),535,25);if($i -ge 3){$box.UseSystemPasswordChar=$true};$form.Controls.Add($box);$boxes+=$box}
 $ok=New-Object Windows.Forms.Button;$ok.Text='Installer';$ok.SetBounds(350,290,95,32);$ok.DialogResult='OK';$form.Controls.Add($ok);$form.AcceptButton=$ok
 $cancel=New-Object Windows.Forms.Button;$cancel.Text='Annuler';$cancel.SetBounds(455,290,95,32);$cancel.DialogResult='Cancel';$form.Controls.Add($cancel);$form.CancelButton=$cancel
 if($form.ShowDialog() -ne 'OK'){Fail 'Installation annulee.'}
 if($boxes[3].Text -cne $boxes[4].Text){Fail 'Les mots de passe ne correspondent pas.'}
 return @{store=$boxes[0].Text;fullName=$boxes[1].Text;email=$boxes[2].Text;password=$boxes[3].Text}
}
if(-not [Environment]::Is64BitOperatingSystem){Fail 'Windows 64 bits requis.'}
if((Get-CimInstance Win32_OperatingSystem).TotalVisibleMemorySize -lt 3700000){Fail '4 Go de RAM minimum requis.'}
if((Get-PSDrive -Name ([IO.Path]::GetPathRoot($target).Substring(0,1))).Free -lt 8GB){Fail '8 Go libres minimum requis.'}
foreach($p in @($target,$private,$pgHome,$pgData)){if(Test-Path $p){Fail 'Installation ou donnees existantes detectees. Aucun ecrasement.'}}
if(Get-Service $pgSvc -ErrorAction SilentlyContinue){Fail 'Service PostgreSQL Mon Magasin deja present.'}
foreach($name in @('MonMagasinServer','MonMagasinLAN','MonMagasinBackup')){if(Get-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue){Fail 'Tache Mon Magasin deja presente.'}}
if(Get-NetFirewallRule -Name 'MonMagasinLANHTTPS' -ErrorAction SilentlyContinue){Fail 'Regle reseau Mon Magasin deja presente.'}
if($InputFile){$info=Get-Content -LiteralPath $InputFile -Raw -Encoding UTF8 | ConvertFrom-Json}else{$info=FormInput}
if(!$info.store -or $info.store.Length -gt 200 -or !$info.fullName -or $info.fullName.Length -gt 200 -or $info.email -notmatch '^\S+@\S+\.\S+$' -or $info.email.Length -gt 254 -or $info.password.Length -lt 12 -or [Text.Encoding]::UTF8.GetByteCount($info.password) -gt 72 -or $info.password -cnotmatch '[a-z]' -or $info.password -cnotmatch '[A-Z]' -or $info.password -notmatch '[0-9]' -or $info.password -notmatch '[\W_]'){Fail 'Informations administrateur invalides.'}
$pgPort=FreePort 55432;$appPort=FreePort 3010;$httpsPort=FreePort 8443
$installer=Join-Path $root 'dependencies\postgresql.exe'
if(!(Test-Path $installer) -or (Get-FileHash $installer -Algorithm SHA256).Hash -ne 'dd526f2d32c9acc1cb54dee8d7265e7b8e12519934731201df13eb0c2c58e128'){Fail 'Integrite PostgreSQL non valide.'}
Write-Host '[1/6] PostgreSQL'
New-Item -ItemType Directory -Path $private | Out-Null;ACL $private '*S-1-5-19:(OI)(CI)RX'
$adminDir=Join-Path $private 'administration';New-Item -ItemType Directory -Path $adminDir | Out-Null;ACL $adminDir
$super=Secret;$serviceSecret=Secret;$dbSecret=Secret
$optionFile=Join-Path $adminDir 'postgres-options.txt'
$options=@('mode=unattended','unattendedmodeui=none',('prefix='+$pgHome),('datadir='+$pgData),('serverport='+$pgPort),('servicename='+$pgSvc),'serviceaccount=gm_pgsvc',('servicepassword='+$serviceSecret),'superaccount=postgres',('superpassword='+$super),'enable-components=server,commandlinetools','disable-components=pgAdmin,stackbuilder','install_runtimes=1','enable_acledit=1','create_shortcuts=0','debuglevel=0')
[IO.File]::WriteAllLines($optionFile,$options,$utf8)
try{$p=Start-Process -FilePath $installer -ArgumentList ('--optionfile "'+$optionFile+'"') -Wait -PassThru;if($p.ExitCode -ne 0){Fail 'Installation PostgreSQL interrompue.'}}finally{Remove-Item -LiteralPath $optionFile -Force -ErrorAction SilentlyContinue}
$psql=Join-Path $pgHome 'bin\psql.exe'
if(!(Test-Path $psql) -or !(Get-Service $pgSvc -ErrorAction SilentlyContinue)){Fail 'PostgreSQL non installe.'}
Add-Content -LiteralPath (Join-Path $pgData 'postgresql.conf') -Value @("listen_addresses = '127.0.0.1'","password_encryption = 'scram-sha-256'") -Encoding ASCII
[IO.File]::WriteAllLines((Join-Path $pgData 'pg_hba.conf'),@('host all all 127.0.0.1/32 scram-sha-256'),$utf8)
Restart-Service $pgSvc;Set-Service $pgSvc -StartupType Automatic
$env:PGHOST='127.0.0.1';$env:PGPORT=[string]$pgPort;$env:PGDATABASE='postgres';$env:PGUSER='postgres';$env:PGPASSWORD=$super;$env:PGCONNECT_TIMEOUT='10'
try{
 ("CREATE ROLE monmagasin LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION PASSWORD '"+$dbSecret+"';") | & $psql -X -w -q -v ON_ERROR_STOP=1
 if($LASTEXITCODE -ne 0){Fail 'Creation du compte PostgreSQL impossible.'}
 'CREATE DATABASE monmagasin OWNER monmagasin;' | & $psql -X -w -q -v ON_ERROR_STOP=1
 if($LASTEXITCODE -ne 0){Fail 'Creation de la base impossible.'}
 Add-Type -AssemblyName System.Security
 $encrypted=[Security.Cryptography.ProtectedData]::Protect([Text.Encoding]::UTF8.GetBytes($super),$null,[Security.Cryptography.DataProtectionScope]::LocalMachine)
 [IO.File]::WriteAllBytes((Join-Path $adminDir 'postgres-recovery.dpapi'),$encrypted)
}finally{foreach($n in @('PGHOST','PGPORT','PGDATABASE','PGUSER','PGPASSWORD','PGCONNECT_TIMEOUT')){Remove-Item "Env:$n" -ErrorAction SilentlyContinue};$super=$null;$serviceSecret=$null}
Write-Host '[2/6] Application et base vide'
New-Item -ItemType Directory -Path $target | Out-Null;ACL $target '*S-1-5-19:(OI)(CI)RX'
foreach($name in @('app','runtime','windows','video','start-server.cjs','setup-server.cjs','config.cjs','schema-fresh.sql','schema-checks.sql','server.env.example')){Copy-Item -LiteralPath (Join-Path $root $name) -Destination $target -Recurse}
$optional=Join-Path $target 'optional';New-Item -ItemType Directory -Path $optional | Out-Null
Copy-Item -LiteralPath (Join-Path $root 'dependencies\tailscale.msi') -Destination $optional
$cache=Join-Path $target 'app\.next\cache';New-Item -ItemType Directory -Path $cache -Force | Out-Null
& icacls $cache /grant:r '*S-1-5-19:(OI)(CI)M' | Out-Null;if($LASTEXITCODE -ne 0){Fail 'Cache inaccessible.'}
$cfg=Join-Path $private 'server.env'
[IO.File]::WriteAllLines($cfg,@(("DATABASE_URL=postgresql://monmagasin:"+[Uri]::EscapeDataString($dbSecret)+"@127.0.0.1:"+$pgPort+"/monmagasin"),("PORT="+$appPort),'HOSTNAME=127.0.0.1','MON_MAGASIN_VIDEO_ENABLED=false'),$utf8)
$node=Join-Path $target 'runtime\node.exe';$env:Path=(Join-Path $pgHome 'bin')+';'+$env:Path
$setup=@{confirm="127.0.0.1:$pgPort/monmagasin";store=$info.store;fullName=$info.fullName;email=$info.email;password=$info.password}|ConvertTo-Json -Compress
$psi=New-Object Diagnostics.ProcessStartInfo;$psi.FileName=$node;$psi.Arguments='"'+(Join-Path $target 'setup-server.cjs')+'" "'+$cfg+'" new --input-stdin';$psi.UseShellExecute=$false;$psi.RedirectStandardInput=$true
$proc=[Diagnostics.Process]::Start($psi);$bytes=$utf8.GetBytes($setup);$proc.StandardInput.BaseStream.Write($bytes,0,$bytes.Length);$proc.StandardInput.Close();$proc.WaitForExit()
$setup=$null;$info=$null;$dbSecret=$null
if($proc.ExitCode -ne 0){Fail 'Initialisation du magasin impossible.'}
Write-Host '[3/6] Demarrage automatique'
Task 'MonMagasinServer' $node ('"'+(Join-Path $target 'start-server.cjs')+'" "'+$cfg+'"') (New-ScheduledTaskTrigger -AtStartup)
Start-ScheduledTask MonMagasinServer
$ready=$false;for($i=0;$i -lt 60;$i++){try{$r=Invoke-WebRequest "http://127.0.0.1:$appPort/login" -UseBasicParsing -TimeoutSec 3;if($r.StatusCode -eq 200){$ready=$true;break}}catch{};Start-Sleep 1}
if(!$ready){Fail 'Le serveur ne repond pas.'}
Write-Host '[4/6] HTTPS LAN'
$lanDir=Join-Path $private 'lan';New-Item -ItemType Directory -Path $lanDir | Out-Null
$publicDir=Join-Path $target 'Acces-LAN';New-Item -ItemType Directory -Path $publicDir | Out-Null
$ips=@(Get-NetIPAddress -AddressFamily IPv4 | Where-Object {$_.IPAddress -notmatch '^(127\.|169\.254\.)' -and $_.AddressState -eq 'Preferred' -and $_.InterfaceAlias -notmatch 'Tailscale|Loopback'} | Select-Object -ExpandProperty IPAddress -Unique)
$hosts=@('localhost',$env:COMPUTERNAME.ToLowerInvariant(),'127.0.0.1')+$ips
$san='2.5.29.17={text}DNS=localhost&DNS='+$env:COMPUTERNAME.ToLowerInvariant()+'&IPAddress=127.0.0.1';foreach($ip in $ips){$san+='&IPAddress='+$ip}
$ca=New-SelfSignedCertificate -Type Custom -Subject ('CN=Mon Magasin LAN '+[guid]::NewGuid().ToString('N').Substring(0,10)) -CertStoreLocation Cert:\LocalMachine\My -KeyAlgorithm RSA -KeyLength 3072 -HashAlgorithm SHA256 -KeyUsage CertSign,CRLSign -KeyExportPolicy NonExportable -TextExtension @('2.5.29.19={critical}{text}ca=TRUE&pathlength=0') -NotAfter (Get-Date).AddYears(8)
try{
 $leaf=New-SelfSignedCertificate -Type Custom -Subject ('CN='+$env:COMPUTERNAME.ToLowerInvariant()) -Signer $ca -CertStoreLocation Cert:\LocalMachine\My -KeyAlgorithm RSA -KeyLength 2048 -HashAlgorithm SHA256 -KeyExportPolicy Exportable -KeyUsage DigitalSignature,KeyEncipherment -TextExtension @($san,'2.5.29.37={text}1.3.6.1.5.5.7.3.1') -NotAfter (Get-Date).AddYears(2)
 $pw=Secret;Export-PfxCertificate -Cert $leaf -FilePath (Join-Path $lanDir 'server.pfx') -Password (ConvertTo-SecureString $pw -AsPlainText -Force) | Out-Null
 Export-Certificate -Cert $ca -FilePath (Join-Path $publicDir 'MonMagasin-LAN-CA.cer') | Out-Null
 Import-Certificate -FilePath (Join-Path $publicDir 'MonMagasin-LAN-CA.cer') -CertStoreLocation Cert:\LocalMachine\Root | Out-Null
 $lan=@{port=$httpsPort;appPort=$appPort;hosts=$hosts;password=$pw}|ConvertTo-Json -Compress
 [IO.File]::WriteAllText((Join-Path $lanDir 'proxy.json'),$lan,$utf8)
}finally{
 if($leaf){Remove-Item -LiteralPath ('Cert:\LocalMachine\My\'+$leaf.Thumbprint) -DeleteKey -ErrorAction SilentlyContinue}
 if($ca){Remove-Item -LiteralPath ('Cert:\LocalMachine\My\'+$ca.Thumbprint) -DeleteKey -ErrorAction SilentlyContinue}
}
Task 'MonMagasinLAN' $node ('"'+(Join-Path $target 'windows\hybrid\lan-proxy.cjs')+'" "'+$lanDir+'"') (New-ScheduledTaskTrigger -AtStartup)
New-NetFirewallRule -Name MonMagasinLANHTTPS -DisplayName 'Mon Magasin HTTPS LAN' -Direction Inbound -Action Allow -Protocol TCP -LocalPort $httpsPort -Profile Private,Domain -RemoteAddress LocalSubnet -Program $node | Out-Null
Start-ScheduledTask MonMagasinLAN
$ready=$false;for($i=0;$i -lt 30;$i++){try{$r=Invoke-WebRequest "https://localhost:$httpsPort/login" -UseBasicParsing -TimeoutSec 3;if($r.StatusCode -eq 200){$ready=$true;break}}catch{};Start-Sleep 1}
if(!$ready){Fail 'HTTPS local non valide.'}
Write-Host '[5/6] Sauvegarde quotidienne'
$backup=Join-Path $private 'backups';New-Item -ItemType Directory -Path $backup | Out-Null;ACL $backup '*S-1-5-19:(OI)(CI)M'
$settings=@{pgHome=$pgHome;pgPort=$pgPort;appPort=$appPort;httpsPort=$httpsPort;backup=$backup;lanAddresses=@($ips|ForEach-Object{"https://$($_):$httpsPort"});caThumbprint=$ca.Thumbprint}|ConvertTo-Json
[IO.File]::WriteAllText((Join-Path $private 'installation.json'),$settings,$utf8)
Task 'MonMagasinBackup' $node ('"'+(Join-Path $target 'windows\hybrid\backup.cjs')+'" "'+$private+'"') (New-ScheduledTaskTrigger -Daily -At (Get-Date -Hour 2 -Minute 0 -Second 0))
Start-ScheduledTask MonMagasinBackup
$ready=$false;for($i=0;$i -lt 60;$i++){if(Get-ChildItem $backup -Filter '*.dump' -ErrorAction SilentlyContinue | Where-Object Length -gt 0){$ready=$true;break};Start-Sleep 1}
if(!$ready){Fail 'Premiere sauvegarde non valide.'}
Write-Host '[6/6] Raccourci et guide'
$w=New-Object -ComObject WScript.Shell
$link=$w.CreateShortcut((Join-Path ([Environment]::GetFolderPath('CommonDesktopDirectory')) 'Mon Magasin Serveur.lnk'))
$link.TargetPath=(Join-Path $PSHOME 'powershell.exe');$link.Arguments='-NoProfile -ExecutionPolicy RemoteSigned -File "'+(Join-Path $target 'windows\hybrid\Control-Server.ps1')+'"';$link.WorkingDirectory=$target;$link.Save()
Write-Host "Serveur: http://127.0.0.1:$appPort ; HTTPS: https://localhost:$httpsPort"
Write-Host 'Importer le certificat CA public sur les postes autorises. Voir le centre de controle.'
