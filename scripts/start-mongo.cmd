@echo off
cd /d "%~dp0.."
"C:\Users\ASUS\Downloads\mongodb-windows-x86_64-9.0.8\mongodb-win32-x86_64-windows-9.0.8\bin\mongod.exe" --dbpath "%~dp0..\.data\mongo" --port 27017 --bind_ip 127.0.0.1 --logpath "%~dp0..\.data\mongod.log" --logappend
