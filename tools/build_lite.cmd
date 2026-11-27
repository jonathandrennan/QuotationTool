@echo off
rem Double-click to build the lite release (runs build_lite.sh in Git Bash, not WSL).
"%ProgramFiles%\Git\bin\bash.exe" "%~dp0build_lite.sh" %*
echo.
pause
