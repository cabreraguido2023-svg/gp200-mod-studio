@echo off
title GP-200 Mod Studio (Windows)
cd /d "%~dp0"
where python >nul 2>nul
if %errorlevel% neq 0 (
  echo [ERROR] Python 3.10+ no esta instalado o no esta en el PATH.
  echo Descargalo desde https://www.python.org/downloads/windows/
  pause
  exit /b 1
)
python native_windows.py
