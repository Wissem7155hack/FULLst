@echo off
cd /d "%~dp0..\frontend"
npm run dev > "%~dp0..\.data\frontend.log" 2>&1
