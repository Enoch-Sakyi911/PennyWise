@echo off
echo Starting PennyWise Frontend Server...
cd client
python -m http.server 5500
