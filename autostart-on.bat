@echo off
rem Makes the feedback system start automatically when this computer is switched on
rem (adds a shortcut to start.bat in your Windows Startup folder). Undo with autostart-off.bat.
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$s=(New-Object -ComObject WScript.Shell).CreateShortcut([IO.Path]::Combine([Environment]::GetFolderPath('Startup'),'Faculty Feedback System.lnk'));" ^
  "$s.TargetPath='%~dp0start.bat'; $s.WorkingDirectory='%~dp0'; $s.WindowStyle=7; $s.Description='Anonymous Faculty Feedback System'; $s.Save()"
if errorlevel 1 (echo Could not create the startup shortcut.) else (echo Done. The feedback system will start automatically when you sign in to Windows.)
pause
