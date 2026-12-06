@echo off
setlocal
cd /d "%~dp0api"
if not defined PORT set PORT=5186
echo BLOCK HAVEN: http://127.0.0.1:%PORT%/blockhaven/
echo Dong may chu WebCraft cu neu cong nay dang duoc su dung.
call npm run start:blockhaven
pause
