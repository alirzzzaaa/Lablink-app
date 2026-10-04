@echo off
:: Right-click this file → Run as administrator
echo Opening Windows Firewall for LabLink backend (port 8000)...
netsh advfirewall firewall delete rule name="LabLink Backend 8000" >nul 2>&1
netsh advfirewall firewall add rule name="LabLink Backend 8000" dir=in action=allow protocol=TCP localport=8000
if %ERRORLEVEL% EQU 0 (
  echo SUCCESS: Port 8000 is now allowed.
) else (
  echo FAILED: You must Run as administrator.
)
pause
