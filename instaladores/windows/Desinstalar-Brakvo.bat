@echo off
chcp 65001 >nul
title Desinstalar Brakvo
echo Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
echo.
set "DEST=%LOCALAPPDATA%\Brakvo"
reg delete "HKCU\Software\Classes\.brakvo" /f >nul 2>nul
reg delete "HKCU\Software\Classes\BrakvoArchivo" /f >nul 2>nul
powershell -NoProfile -Command "$d='%LOCALAPPDATA%\Brakvo'; $p=[Environment]::GetEnvironmentVariable('Path','User'); if($p){[Environment]::SetEnvironmentVariable('Path',(($p -split ';' | Where-Object {$_ -ne $d -and $_ -ne ''}) -join ';'),'User')}"
cd /d "%TEMP%"
if exist "%DEST%" rmdir /s /q "%DEST%"
echo Brakvo fue desinstalado. Tus archivos .brakvo se quedan donde estan.
echo.
pause
