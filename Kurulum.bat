@echo off
chcp 65001 >nul
title Dinamik Ada - Kurulum
cd /d "%~dp0"

echo ==================================================
echo    Dinamik Ada (Dynamic Island for Windows)
echo    Otomatik Kurulum
echo ==================================================
echo.

where npm >nul 2>&1
if errorlevel 1 (
    echo [HATA] Node.js bulunamadi.
    echo Lutfen https://nodejs.org adresinden Node.js LTS surumunu kurup tekrar deneyin.
    pause
    exit /b 1
)

where python >nul 2>&1
if errorlevel 1 (
    echo [HATA] Python 3 bulunamadi.
    echo Lutfen https://www.python.org/downloads adresinden Python 3 kurup tekrar deneyin.
    pause
    exit /b 1
)

echo [1/3] Electron bagimliliklari kuruluyor...
call npm install --no-audit --no-fund
if errorlevel 1 (
    echo [HATA] npm install basarisiz oldu.
    pause
    exit /b 1
)

echo.
echo [2/3] Python sanal ortami ve medya paketleri kuruluyor...
if not exist ".venv\Scripts\python.exe" (
    python -m venv .venv
)
".venv\Scripts\python.exe" -m pip install -r backend\requirements.txt --quiet
if errorlevel 1 (
    echo [HATA] Python paketleri kurulamadi.
    pause
    exit /b 1
)

echo.
echo [3/3] Dinamik Ada baslatiliyor...
start "" "%~dp0node_modules\electron\dist\electron.exe" "%~dp0"

echo.
echo Kurulum tamamlandi! Sonraki kullanimlar icin start.bat dosyasina cift tiklayabilirsiniz.
timeout /t 4 >nul
exit /b 0
