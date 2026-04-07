@echo off
echo Stopping all Coinnswap services...
taskkill /fi "WINDOWTITLE eq Coinnswap Backend" /f >nul 2>&1
taskkill /fi "WINDOWTITLE eq Coinnswap Frontend" /f >nul 2>&1
taskkill /fi "WINDOWTITLE eq Coinnswap Admin" /f >nul 2>&1
echo Done.
pause
