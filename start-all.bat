@echo off
echo Starting PennyWise Application...
echo.
echo Opening Backend Server in new window...
start "PennyWise Backend" cmd /k "cd server && python manage.py runserver 8080"
timeout /t 2 /nobreak >nul
echo Opening Frontend Server in new window...
start "PennyWise Frontend" cmd /k "cd client && python -m http.server 5500"
timeout /t 3 /nobreak >nul
echo.
echo Both servers are starting...
echo Backend: http://127.0.0.1:8080
echo Frontend: http://localhost:5500
echo.
echo Opening browser...
timeout /t 2 /nobreak >nul
start http://localhost:5500
