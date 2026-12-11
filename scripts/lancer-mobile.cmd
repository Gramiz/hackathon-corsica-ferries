@echo off
rem Double-cliquez pour lancer l'API et l'app mobile (development build) : scannez le QR code avec l'iPhone.
rem L'IP est celle du reseau actif (Wi-Fi ou partage de connexion de l'iPhone), WSL et VirtualBox exclus.
cd /d "%~dp0.."
for /f "usebackq delims=" %%i in (`powershell -NoProfile -Command "(Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up' } | Select-Object -First 1).IPv4Address.IPAddress"`) do set IP=%%i
if "%IP%"=="" (
  echo Aucun reseau actif trouve. Connectez le PC au Wi-Fi ou au partage de connexion de l'iPhone.
  pause
  exit /b 1
)
set REACT_NATIVE_PACKAGER_HOSTNAME=%IP%
set EXPO_PUBLIC_API_URL=http://%IP%:3001
echo.
echo IP du PC : %IP%  -  test depuis Safari sur l'iPhone : http://%IP%:8081
echo.
start "API Corsica" cmd /k npm run dev:api
npm run dev:mobile
pause
