@echo off
setlocal
cd /d "%~dp0"
docker info --format "{{.OSType}}" 2>nul | findstr /x linux >nul
if errorlevel 1 (
 echo Docker Desktop doit etre demarre en mode conteneurs Linux.
 pause
 exit /b 1
)
docker container inspect monmagasin-video-demo >nul 2>&1
if not errorlevel 1 (
 echo Une demonstration existe deja. Utilisez Arreter-DEMO.cmd avant de la recreer.
 pause
 exit /b 1
)
docker build -t monmagasin-video-demo:905a629 .
if errorlevel 1 goto fail
docker run --rm -d --init --name monmagasin-video-demo -p 127.0.0.1:3310:3310 monmagasin-video-demo:905a629
if errorlevel 1 goto fail
echo Attente du serveur de test...
powershell -NoProfile -Command "$ok=$false; for($i=0;$i -lt 90;$i++){try{if((Invoke-WebRequest -UseBasicParsing http://127.0.0.1:3310/login -TimeoutSec 2).StatusCode -eq 200){$ok=$true;break}}catch{};Start-Sleep -Seconds 2};if(!$ok){exit 1}"
if errorlevel 1 goto fail
docker exec monmagasin-video-demo cat /run/monmagasin-demo/login.txt
if errorlevel 1 goto fail
start "" "http://127.0.0.1:3310/surveillance"
echo Connectez-vous avec le compte de demonstration ci-dessus.
pause
exit /b 0
:fail
echo Le demarrage de la demonstration a echoue. Ne modifiez pas votre installation habituelle.
echo Consultez docker logs monmagasin-video-demo si le conteneur existe.
pause
exit /b 1
