@echo off
echo.
echo ========================================
echo   Coinnswap - INSTALL
echo ========================================
echo.

if not exist "backend\.env" (
    echo [!] File backend\.env not found
    echo [!] Creating from template...
    copy backend\.env.example backend\.env >nul
    echo.
    echo ========================================
    echo   OPEN backend\.env AND CHANGE:
    echo   TVOJ_PAROL = your PostgreSQL password
    echo ========================================
    echo.
    echo   After editing .env run INSTALL.bat again
    echo.
    pause
    exit /b 0
)

echo [1/5] Installing backend...
cd backend
call npm install
cd ..

echo.
echo [2/5] Seeding database...
cd backend
call npm run db:seed
cd ..

echo.
echo [3/5] Installing frontend...
cd frontend
call npm install
cd ..

echo.
echo [4/5] Installing admin panel...
cd admin
call npm install
cd ..

echo.
echo ========================================
echo   [5/5] DONE! Everything installed.
echo.
echo   Now run START.bat to launch.
echo ========================================
echo.
pause
