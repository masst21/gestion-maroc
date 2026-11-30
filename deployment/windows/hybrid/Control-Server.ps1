#Requires -RunAsAdministrator
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$private=Join-Path $env:ProgramData 'MonMagasinServer'
$target=Join-Path $env:ProgramFiles 'Mon Magasin Serveur'
$m=Get-Content (Join-Path $private 'installation.json') -Raw | ConvertFrom-Json
$f=New-Object Windows.Forms.Form;$f.Text='Centre de controle Mon Magasin';$f.Width=700;$f.Height=460;$f.StartPosition='CenterScreen'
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
Button 'Guide serveur' 448 303 {Start-Process (Join-Path $target 'app\public\guides\serveur-hybride.html')}
Button 'Certificat et acces LAN' 12 351 {Start-Process explorer.exe (Join-Path $target 'Acces-LAN')}
Button 'Installer Tailscale' 230 351 {Start-Process 'https://tailscale.com/download/windows'}
Button 'Dossier sauvegardes' 448 351 {Start-Process explorer.exe $m.backup}
Refresh-Status;[void]$f.ShowDialog()
