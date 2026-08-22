@echo off
cd /d "%~dp0"
call run.bat stop %*
exit /b %ERRORLEVEL%
