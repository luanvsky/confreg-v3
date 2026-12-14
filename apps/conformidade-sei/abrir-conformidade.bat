@echo off
setlocal
title Conformidade SEI - pre-analise
set "PORTA=8100"
set "PASTA=D:\conformidade-sei\app"
set "URL=http://127.0.0.1:%PORTA%"

echo ============================================================
echo   Conformidade SEI - pre-analise de processos
echo ============================================================
echo.

netstat -ano | findstr ":%PORTA%" | findstr "LISTENING" >nul 2>&1
if not errorlevel 1 goto abrir

echo   Servidor nao esta rodando. Subindo...
start "Conformidade SEI" /min cmd /c "cd /d %PASTA% && node servidor.mjs"

set /a tentativas=0
:esperar
timeout /t 1 /nobreak >nul
netstat -ano | findstr ":%PORTA%" | findstr "LISTENING" >nul 2>&1
if not errorlevel 1 goto abrir
set /a tentativas+=1
if %tentativas% lss 20 goto esperar

echo.
echo   AVISO: o app nao respondeu na porta %PORTA% em 20 segundos.
echo          Para ver o erro, abra um terminal e rode:
echo              cd /d %PASTA%
echo              node servidor.mjs
echo.
pause
exit /b 1

:abrir
echo   Abrindo %URL% ...
start "" "%URL%"
echo.
echo   Pronto. Esta janela pode ser fechada.
timeout /t 4 /nobreak >nul
exit /b 0
