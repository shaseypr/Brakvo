@echo off
chcp 65001 >nul
title Instalar Brakvo
echo ============================================================
echo   Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
echo ============================================================
echo.
set "DEST=%LOCALAPPDATA%\Brakvo"
if not exist "%DEST%" mkdir "%DEST%"
copy /Y "%~dp0brakvo.exe" "%DEST%\brakvo.exe" >nul
copy /Y "%~dp0hola.brakvo" "%DEST%\hola.brakvo" >nul
copy /Y "%~dp0LEEME.txt" "%DEST%\LEEME.txt" >nul
copy /Y "%~dp0LICENSE.txt" "%DEST%\LICENSE.txt" >nul
copy /Y "%~dp0Brakvo-Facil.html" "%DEST%\Brakvo-Facil.html" >nul
copy /Y "%~dp0Desinstalar-Brakvo.bat" "%DEST%\Desinstalar-Brakvo.bat" >nul
if errorlevel 1 (
  echo Hubo un problema copiando los archivos. Intenta de nuevo.
  pause
  exit /b 1
)
rem --- Abrir archivos .brakvo con doble clic (ventana se queda abierta) ---
> "%DEST%\Abrir-Brakvo.bat" echo @echo off
>> "%DEST%\Abrir-Brakvo.bat" echo chcp 65001 ^>nul
>> "%DEST%\Abrir-Brakvo.bat" echo "%DEST%\brakvo.exe" ejecutar "%%~1"
>> "%DEST%\Abrir-Brakvo.bat" echo.
>> "%DEST%\Abrir-Brakvo.bat" echo pause
reg add "HKCU\Software\Classes\.brakvo" /ve /d "BrakvoArchivo" /f >nul
reg add "HKCU\Software\Classes\BrakvoArchivo" /ve /d "Programa Brakvo" /f >nul
reg add "HKCU\Software\Classes\BrakvoArchivo\shell\open\command" /ve /d "\"%DEST%\Abrir-Brakvo.bat\" \"%%1\"" /f >nul
rem --- Anadir Brakvo al PATH del usuario (sin duplicar) ---
powershell -NoProfile -Command "$d='%LOCALAPPDATA%\Brakvo'; $p=[Environment]::GetEnvironmentVariable('Path','User'); if([string]::IsNullOrEmpty($p)){$p=''}; if(($p -split ';') -notcontains $d){[Environment]::SetEnvironmentVariable('Path',(($p.TrimEnd(';')+';'+$d).TrimStart(';')),'User')}"
rem --- Ejemplo en el Escritorio (sin sobrescribir si ya existe) ---
if not exist "%USERPROFILE%\Desktop\hola.brakvo" copy /Y "%~dp0hola.brakvo" "%USERPROFILE%\Desktop\hola.brakvo" >nul
if not exist "%USERPROFILE%\Desktop\Brakvo-Facil.html" copy /Y "%~dp0Brakvo-Facil.html" "%USERPROFILE%\Desktop\Brakvo-Facil.html" >nul
echo Brakvo quedo instalado en: %DEST%
echo.
echo Prueba ahora mismo:
"%DEST%\brakvo.exe" ejecutar "%DEST%\hola.brakvo"
echo.
echo Como usarlo:
echo   PRINCIPIANTE: doble clic en Brakvo-Facil.html en tu Escritorio (editor visual, sin terminal).
echo   1. Doble clic en cualquier archivo .brakvo (ejemplo: hola.brakvo en tu Escritorio).
echo   2. O abre una terminal NUEVA y escribe:  brakvo ejecutar hola.brakvo
echo.
echo Para quitarlo: doble clic en Desinstalar-Brakvo.bat
echo.
pause
