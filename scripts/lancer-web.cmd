@echo off
rem Double-cliquez pour lancer l'API et le site web, puis ouvrir http://localhost:8081 dans le navigateur.
cd /d "%~dp0.."
set EXPO_PUBLIC_API_URL=http://localhost:3001
start "API Corsica" cmd /k npm run dev:api
start "" cmd /c "timeout /t 15 /nobreak >nul & start http://localhost:8081"
npm run dev:web
pause
