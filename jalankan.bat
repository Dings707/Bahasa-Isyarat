@echo off
cd /d "%~dp0"
where python >nul 2>nul && (python server.py & goto :eof)
where py >nul 2>nul && (py server.py & goto :eof)
echo Python belum terpasang. Unduh di https://www.python.org/downloads/ (centang "Add Python to PATH"),
echo atau buka folder ini di VS Code dan pakai ekstensi Live Server.
pause
