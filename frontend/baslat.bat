@echo off
title Earthquake Coordination Network - Frontend
cd /d "%~dp0"

echo.
echo Frontend baslatiliyor... http://localhost:3000
echo Tarayicida bu adresi acin. Kapatmak icin bu pencerede Ctrl+C yazin.
echo.

if exist ".next\dev\lock" del ".next\dev\lock"
call npm run dev

echo.
echo Sunucu kapandi.
pause
