@echo off
rem Double-cliquez pour effacer les cabines choisies sur le plan (voir effacer-cabines.ps1).
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0effacer-cabines.ps1" %*
if "%~1"=="" pause
