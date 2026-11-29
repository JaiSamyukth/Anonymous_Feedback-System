@echo off
rem Stops the feedback system from starting automatically (removes the Startup shortcut).
powershell -NoProfile -Command "Remove-Item -ErrorAction SilentlyContinue ([IO.Path]::Combine([Environment]::GetFolderPath('Startup'),'Faculty Feedback System.lnk'))"
echo Done. The feedback system will no longer start automatically.
pause
