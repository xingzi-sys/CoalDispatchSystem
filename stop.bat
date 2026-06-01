@echo off
chcp 65001 >/dev/null

echo ========================================
echo   Coal Dispatch System - Quick Stop
echo ========================================
echo.

echo Stopping Mock Service (Port 3001)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3001 ^| findstr LISTENING') do (
    taskkill /F /PID %%a >/dev/null 2>&1
    echo   Stopped process %%a
)

echo Stopping Frontend Service (Port 5173)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5173 ^| findstr LISTENING') do (
    taskkill /F /PID %%a >/dev/null 2>&1
    echo   Stopped process %%a
)

echo.
echo [DONE] All services stopped!
echo.
pause
