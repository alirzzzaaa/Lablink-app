@echo off
REM Forwards phone localhost:8000 -> laptop backend:8000 (USB + USB debugging).
REM 1) Plug phone in, allow USB debugging
REM 2) Run this script
REM 3) In LabLinkMobile/src/utils/constants.js set USE_USB_REVERSE = true
REM 4) Reload Expo Go, then Test backend connection

set ADB=%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe
if not exist "%ADB%" set ADB=adb

echo Waiting for device...
"%ADB%" wait-for-device
"%ADB%" reverse tcp:8000 tcp:8000
"%ADB%" reverse --list
echo.
echo OK. Set USE_USB_REVERSE = true in constants.js, reload the app, and test again.
pause
