@echo off
cd /d "%~dp0..\backend"
npm run dev > "%~dp0..\.data\backend.log" 2>&1
