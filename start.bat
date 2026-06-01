@echo off
echo Starting BrailleVision AI...
echo.

:: Start backend
cd backend
call venv\Scripts\activate
start "BrailleVision Backend" cmd /k "python main.py"

:: Start frontend
cd ..\frontend
start "BrailleVision Frontend" cmd /k "npm run dev"

echo.
echo Both servers starting...
echo Backend:  http://localhost:8000
echo Frontend: http://localhost:3000
echo.
pause
