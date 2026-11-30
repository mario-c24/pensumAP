@echo off
echo === Centro Academico: generando instalador ===
where node >nul 2>nul || (echo Instala Node.js LTS desde https://nodejs.org y vuelve a ejecutar. & pause & exit /b 1)
call npm install || (echo Fallo npm install & pause & exit /b 1)
call npm test || (echo Fallaron las pruebas & pause & exit /b 1)
call npm run dist || (echo Fallo la compilacion & pause & exit /b 1)
echo.
echo Listo. El instalador esta en la carpeta "dist".
start "" dist
pause
