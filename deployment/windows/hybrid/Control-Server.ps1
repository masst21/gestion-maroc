#Requires -Version 5.1
$ErrorActionPreference='Stop'
$identity=[Security.Principal.WindowsIdentity]::GetCurrent()
$principal=New-Object Security.Principal.WindowsPrincipal($identity)
if(!$principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)){
 Start-Process powershell.exe -Verb RunAs -ArgumentList ('-NoProfile -ExecutionPolicy RemoteSigned -File "'+$PSCommandPath+'"');exit
}
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$private=Join-Path $env:ProgramData 'MonMagasinServer'
$target=Join-Path $env:ProgramFiles 'Mon Magasin Serveur'
$m=Get-Content (Join-Path $private 'installation.json') -Raw | ConvertFrom-Json
$f=New-Object Windows.Forms.Form;$f.Text='Centre de controle Mon Magasin';$f.Width=700;$f.Height=515;$f.StartPosition='CenterScreen'
$status=New-Object Windows.Forms.TextBox;$status.Multiline=$true;$status.ReadOnly=$true;$status.ScrollBars='Vertical';$status.SetBounds(12,12,655,230);$f.Controls.Add($status)
function Refresh-Status {
 $lines=@();foreach($n in @('MonMagasinServer','MonMagasinLAN','MonMagasinBackup')){$t=Get-ScheduledTask -TaskName $n -ErrorAction SilentlyContinue;$lines+=($n+': '+$t.State)}
 $lines+=('PostgreSQL: '+(Get-Service MonMagasinPostgreSQL).Status)
 try{$null=Invoke-WebRequest "http://127.0.0.1:$($m.appPort)/login" -UseBasicParsing -TimeoutSec 3;$lines+='Application: OK'}catch{$lines+='Application: indisponible'}
 $lines+=@('LAN HTTPS:')+$m.lanAddresses
 $latest=Get-ChildItem $m.backup -Filter '*.dump' | Sort-Object LastWriteTime -Descending | Select-Object -First 1
 $lines+=('Derniere sauvegarde: '+$latest.LastWriteTime);$status.Lines=$lines
}
function Button($label,$x,$y,$action){$b=New-Object Windows.Forms.Button;$b.Text=$label;$b.SetBounds($x,$y,205,38);$b.Add_Click({try{& $action;Refresh-Status}catch{[Windows.Forms.MessageBox]::Show($_.Exception.Message)|Out-Null}}.GetNewClosure());$f.Controls.Add($b)}
Button 'Actualiser / diagnostic' 12 255 {Refresh-Status}
Button 'Demarrer le serveur' 230 255 {Start-Service MonMagasinPostgreSQL;Start-ScheduledTask MonMagasinServer;Start-ScheduledTask MonMagasinLAN}
Button 'Arreter le serveur' 448 255 {if([Windows.Forms.MessageBox]::Show('Interrompre les postes clients ?','Confirmation','YesNo') -eq 'Yes'){Stop-ScheduledTask MonMagasinLAN;Stop-ScheduledTask MonMagasinServer}}
Button 'Sauvegarder maintenant' 12 303 {Start-ScheduledTask MonMagasinBackup}
Button 'Ouvrir Mon Magasin' 230 303 {Start-Process "http://127.0.0.1:$($m.appPort)/login"}
Button 'Guide serveur' 448 303 {Start-Process "http://127.0.0.1:$($m.appPort)/guides/serveur-hybride.html"}
Button 'Certificat et acces LAN' 12 351 {Start-Process explorer.exe (Join-Path $target 'Acces-LAN')}
Button 'Installer Tailscale' 230 351 {
 if(Get-Service Tailscale -ErrorAction SilentlyContinue){[Windows.Forms.MessageBox]::Show('Tailscale est deja installe. Connectez-vous avec votre compte.')|Out-Null;return}
 if([Windows.Forms.MessageBox]::Show('Installer Tailscale maintenant ? La connexion personnelle restera necessaire.','Confirmation','YesNo') -ne 'Yes'){return}
 $msi=Join-Path $target 'optional\tailscale.msi'
 $s=Get-AuthenticodeSignature $msi
 if($s.Status -ne 'Valid' -or $s.SignerCertificate.Subject -notmatch 'Tailscale'){throw 'Signature Tailscale non valide.'}
 $r=Start-Process msiexec.exe -ArgumentList ('/i "'+$msi+'" /qn /norestart') -Wait -PassThru
 if($r.ExitCode -notin @(0,3010)){throw 'Installation Tailscale interrompue.'}
 [Windows.Forms.MessageBox]::Show('Connectez-vous depuis l icone Tailscale, puis cliquez sur Activer acces distant prive.')|Out-Null
}
Button 'Dossier sauvegardes' 448 351 {Start-Process explorer.exe $m.backup}
Button 'Activer acces distant prive' 12 399 {
 $ts=Join-Path $env:ProgramFiles 'Tailscale\tailscale.exe'
 if(!(Test-Path $ts)){throw 'Installez Tailscale puis connectez-vous.'}
 $state=(& $ts status --json | ConvertFrom-Json)
 if($LASTEXITCODE -ne 0 -or $state.BackendState -ne 'Running'){throw 'Connectez-vous d abord a Tailscale.'}
 $current=(& $ts serve status --json | Out-String).Trim()
 if($LASTEXITCODE -ne 0 -or ($current -and $current -ne '{}' -and $current -ne 'null')){throw 'Configuration Serve existante ou non verifiable. Ne sera pas remplacee.'}
 if([Windows.Forms.MessageBox]::Show('Confirmez que les regles de votre tailnet limitent l acces aux personnes autorisees. Activer HTTPS prive ?','Confirmation','YesNo') -ne 'Yes'){return}
 & $ts serve --bg ("http://127.0.0.1:"+$m.appPort)
 if($LASTEXITCODE -ne 0){throw 'Activation Serve non validee. Verifiez les autorisations HTTPS Tailscale.'}
 [Windows.Forms.MessageBox]::Show('Acces prive configure. Verifiez depuis un autre appareil Tailscale : https://'+$state.Self.DNSName.TrimEnd('.'))|Out-Null
}
Refresh-Status;[void]$f.ShowDialog()
