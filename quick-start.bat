@echo off
chcp 65001 >/dev/null

echo ========================================
echo   Coal Dispatch System - Quick Start
echo ========================================
echo.

echo [1/2] Starting Mock Service...
start "Mock Service" cmd /k "cd /d %~dp0mock-server && npm start"
timeout /t 3 >/dev/null

echo [2/2] Starting Frontend Service...
start "Frontend Service" cmd /k "cd /d %~dp0frontend && npm run dev"
timeout /t 5 >/dev/null

echo.
echo ========================================
echo   Services Started!
echo ========================================
echo.
echo   Mock Service: http://localhost:3001
echo   Frontend: http://localhost:5173
echo.
echo   Tips:
echo   - Close this window won't stop services
echo   - Use stop.bat to stop all services
echo   - Use start.bat for management menu
echo.

echo Opening browser...
timeout /t 2 >/dev/null
start http://localhost:5173

pause
