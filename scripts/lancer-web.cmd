@echo off
rem Double-cliquez pour lancer l'API et le site web (http://localhost:8081).
rem L'API est donnee par l'IP du PC (et non localhost) : l'iPhone peut aussi utiliser ce serveur.
cd /d "%~dp0.."
for /f "usebackq delims=" %%i in (`powershell -NoProfile -Command "(Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up' } | Select-Object -First 1).IPv4Address.IPAddress"`) do set IP=%%i
if "%IP%"=="" set IP=localhost
set REACT_NATIVE_PACKAGER_HOSTNAME=%IP%
set EXPO_PUBLIC_API_URL=http://%IP%:3001
echo.
echo IP du PC : %IP%  -  API : http://%IP%:3001
echo.
start "API Corsica" cmd /k npm run dev:api
start "" cmd /c "timeout /t 15 /nobreak >nul & start http://localhost:8081"
npm run dev:web
pause
