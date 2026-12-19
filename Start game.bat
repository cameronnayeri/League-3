@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js is needed first. Opening the download page. Install it, then run this again. & start https://nodejs.org & pause & exit /b)
if not exist node_modules\ws call npm install --omit=dev
start "" http://localhost:8787
node server.js
pause
