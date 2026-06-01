@echo off
chcp 65001 >/dev/null
setlocal enabledelayedexpansion

echo ========================================
echo   Coal Dispatch System - Service Manager
echo ========================================
echo.

title Coal Dispatch System Service Manager

:MENU
echo Please select an option:
echo.
echo   1. Start All Services
echo   2. Stop All Services
echo   3. Restart All Services
echo   4. Start Mock Service Only
echo   5. Start Frontend Service Only
echo   6. Stop Mock Service Only
echo   7. Stop Frontend Service Only
echo   8. Check Service Status
echo   9. Exit
echo.
set /p choice=Enter option (1-9):

if "%choice%"=="1" goto START_ALL
if "%choice%"=="2" goto STOP_ALL
if "%choice%"=="3" goto RESTART_ALL
if "%choice%"=="4" goto START_MOCK
if "%choice%"=="5" goto START_FRONTEND
if "%choice%"=="6" goto STOP_MOCK
if "%choice%"=="7" goto STOP_FRONTEND
if "%choice%"=="8" goto STATUS
if "%choice%"=="9" goto EXIT

echo Invalid option, please try again
echo.
goto MENU

:START_ALL
echo.
echo [START] Starting all services...
echo.
echo [1/2] Starting Mock Service (Port 3001)...
start "Mock Service" cmd /k "cd /d %~dp0mock-server && npm start"
timeout /t 2 >/dev/null
echo [2/2] Starting Frontend Service (Port 5173)...
start "Frontend Service" cmd /k "cd /d %~dp0frontend && npm run dev"
timeout /t 3 >/dev/null
echo.
echo [DONE] All services started!
echo   - Mock Service: http://localhost:3001
echo   - Frontend Service: http://localhost:5173
echo.
pause
goto MENU

:STOP_ALL
echo.
echo [STOP] Stopping all services...
call :STOP_MOCK_SERVICE
call :STOP_FRONTEND_SERVICE
echo.
echo [DONE] All services stopped!
echo.
pause
goto MENU

:RESTART_ALL
echo.
echo [RESTART] Restarting all services...
call :STOP_MOCK_SERVICE
call :STOP_FRONTEND_SERVICE
timeout /t 2 >/dev/null
echo.
echo [START] Starting services...
start "Mock Service" cmd /k "cd /d %~dp0mock-server && npm start"
timeout /t 2 >/dev/null
start "Frontend Service" cmd /k "cd /d %~dp0frontend && npm run dev"
timeout /t 3 >/dev/null
echo.
echo [DONE] All services restarted!
echo   - Mock Service: http://localhost:3001
echo   - Frontend Service: http://localhost:5173
echo.
pause
goto MENU

:START_MOCK
echo.
echo [START] Starting Mock Service (Port 3001)...
start "Mock Service" cmd /k "cd /d %~dp0mock-server && npm start"
timeout /t 2 >/dev/null
echo.
echo [DONE] Mock Service started: http://localhost:3001
echo.
pause
goto MENU

:START_FRONTEND
echo.
echo [START] Starting Frontend Service (Port 5173)...
start "Frontend Service" cmd /k "cd /d %~dp0frontend && npm run dev"
timeout /t 3 >/dev/null
echo.
echo [DONE] Frontend Service started: http://localhost:5173
echo.
pause
goto MENU

:STOP_MOCK
echo.
echo [STOP] Stopping Mock Service...
call :STOP_MOCK_SERVICE
echo.
echo [DONE] Mock Service stopped!
echo.
pause
goto MENU

:STOP_FRONTEND
echo.
echo [STOP] Stopping Frontend Service...
call :STOP_FRONTEND_SERVICE
echo.
echo [DONE] Frontend Service stopped!
echo.
pause
goto MENU

:STATUS
echo.
echo ========================================
echo   Service Status Check
echo ========================================
echo.
echo Mock Service (Port 3001):
netstat -ano | findstr :3001 | findstr LISTENING >/dev/null
if %errorlevel%==0 (
    echo   Status: Running
    for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3001 ^| findstr LISTENING') do echo   PID: %%a
) else (
    echo   Status: Not Running
)
echo.
echo Frontend Service (Port 5173):
netstat -ano | findstr :5173 | findstr LISTENING >/dev/null
if %errorlevel%==0 (
    echo   Status: Running
    for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5173 ^| findstr LISTENING') do echo   PID: %%a
) else (
    echo   Status: Not Running
)
echo.
echo ========================================
echo.
pause
goto MENU

:STOP_MOCK_SERVICE
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3001 ^| findstr LISTENING') do (
    echo   Stopping process %%a ...
    taskkill /F /PID %%a >/dev/null 2>&1
)
exit /b

:STOP_FRONTEND_SERVICE
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5173 ^| findstr LISTENING') do (
    echo   Stopping process %%a ...
    taskkill /F /PID %%a >/dev/null 2>&1
)
exit /b

:EXIT
echo.
echo Goodbye!
exit
