@echo off
REM Convenience wrapper so you can run:  generate.bat "a 5-second neon countdown"
REM It forwards all arguments to the Node generator.
node "%~dp0generate.mjs" %*
