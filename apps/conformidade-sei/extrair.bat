@echo off
setlocal
title Extrator de processo SEI - conformidade
set "FERRAMENTA=D:\conformidade-sei\extrair-processo.mjs"

if "%~1"=="" (
  echo.
  echo   Arraste o PDF do processo do SEI sobre este arquivo .bat
  echo   ^(ou passe o caminho por linha de comando^).
  echo.
  echo   Para varios arquivos, arraste todos de uma vez ou aponte uma pasta.
  echo.
  pause
  exit /b 1
)

echo.
echo   Extraindo...
echo.
node "%FERRAMENTA%" %*
if errorlevel 1 (
  echo.
  echo   Falhou. Veja a mensagem acima.
  pause
  exit /b 1
)

echo.
echo   Pronto. Abrindo a pasta com o dossie...
for %%F in (%1) do set "PRIMEIRO=%%~dpF"
start "" "%PRIMEIRO%analise-sei"
echo.
pause
