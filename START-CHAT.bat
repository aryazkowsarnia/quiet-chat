@echo off
setlocal
cd /d "%~dp0"
title Quiet Chat Server
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Please install Node.js LTS, then double-click this file again.
  pause
  exit /b 1
)
if not exist "node_modules" (
  echo First-time setup: installing Quiet Chat files...
  call npm install
  if errorlevel 1 (
    echo.
    echo Installation failed. Check your internet connection and try again.
    pause
    exit /b 1
  )
)
start "Quiet Chat Browser" powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 3; Start-Process 'http://localhost:3000'"
echo Quiet Chat is starting. Keep this window open while you chat.
echo To stop the server, close this window.
call npm start
if errorlevel 1 pause
