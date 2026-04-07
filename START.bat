@echo off
echo.
echo ========================================
echo   Coinnswap - START
echo ========================================
echo.

if not exist "backend\node_modules" (
    echo [!] Not installed yet. Run INSTALL.bat first!
    pause
    exit /b 1
)

echo Starting Backend on port 3001...
start "Coinnswap Backend" cmd /k "cd backend && node server.js"

timeout /t 3 /nobreak >nul

echo Starting Frontend on port 3000...
start "Coinnswap Frontend" cmd /k "cd frontend && npm start"

echo Starting Admin Panel on port 3002...
start "Coinnswap Admin" cmd /k "cd admin && npm start"

echo.
echo ========================================
echo   All services starting!
echo.
echo   Site:     http://localhost:3000
echo   Admin:    http://localhost:3002
echo   API:      http://localhost:3001
echo.
echo   Admin login: admin / admin123
echo.
echo   Close the 3 windows to stop.
echo ========================================
echo.
pause
