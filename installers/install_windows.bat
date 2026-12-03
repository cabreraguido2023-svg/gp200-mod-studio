@echo off
setlocal enabledelayedexpansion
title Live Studio - Instalador para Windows 10/11

echo ==========================================
echo    Live Studio - Instalador Windows
echo ==========================================
echo.

where python >nul 2>nul
if errorlevel 1 (
  echo [!] No se encontro Python 3 en tu PC.
  echo     Descargalo desde https://www.python.org/downloads/ (marca "Add Python to PATH") y volve a ejecutar este instalador.
  pause
  exit /b 1
)

set "INSTALL_DIR=%LOCALAPPDATA%\LiveStudio"
set "ZIP_FILE=%TEMP%\live-studio-main.zip"
set "ZIP_URL=https://github.com/livestage-labs/gp200-mod-studio/archive/refs/heads/main.zip"

echo -^> Descargando ultima version de Live Studio...
powershell -NoProfile -ExecutionPolicy Bypass -Command "Invoke-WebRequest -Uri '%ZIP_URL%' -OutFile '%ZIP_FILE%'"
if errorlevel 1 (
  echo [!] Error descargando Live Studio. Verifica tu conexion a internet.
  pause
  exit /b 1
)

echo -^> Instalando en %INSTALL_DIR%...
if exist "%INSTALL_DIR%" rmdir /s /q "%INSTALL_DIR%"
powershell -NoProfile -ExecutionPolicy Bypass -Command "Expand-Archive -Path '%ZIP_FILE%' -DestinationPath '%TEMP%\ls_extract' -Force; Move-Item -Path '%TEMP%\ls_extract\gp200-mod-studio-main' -Destination '%INSTALL_DIR%' -Force; Remove-Item -Path '%TEMP%\ls_extract','%ZIP_FILE%' -Recurse -Force"

echo -^> Creando acceso directo en el Escritorio...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ws = New-Object -ComObject WScript.Shell; $s = $ws.CreateShortcut([Environment]::GetFolderPath('Desktop') + '\Live Studio.lnk'); $s.TargetPath = '%INSTALL_DIR%\launch_windows.bat'; $s.WorkingDirectory = '%INSTALL_DIR%'; $s.Description = 'Live Studio - Editor Valeton GP-200'; $s.Save()"

echo.
echo [OK] Live Studio instalado correctamente en %INSTALL_DIR%
echo      Ya tenes el acceso directo "Live Studio" en tu Escritorio.
echo.
start "" "%INSTALL_DIR%\launch_windows.bat"
exit /b 0
