@echo off
REM ProjectSetupTest Development Setup Script for Windows

echo 🚀 Setting up ProjectSetupTest development environment...

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js 18+ from https://nodejs.org/
    pause
    exit /b 1
)

REM Check if Python is installed
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Python is not installed. Please install Python 3.8+ from https://python.org/
    pause
    exit /b 1
)

echo 📦 Installing frontend dependencies...
cd frontend
call npm install
if %errorlevel% neq 0 (
    echo ❌ Failed to install frontend dependencies
    pause
    exit /b 1
)
echo ✅ Frontend dependencies installed successfully
cd ..

echo 🐍 Setting up Python virtual environment...
cd backend
python -m venv venv
if %errorlevel% neq 0 (
    echo ❌ Failed to create virtual environment
    pause
    exit /b 1
)
echo ✅ Virtual environment created

echo 🔧 Activating virtual environment and installing dependencies...
call venv\Scripts\activate
pip install -r requirements.txt
if %errorlevel% neq 0 (
    echo ❌ Failed to install backend dependencies
    pause
    exit /b 1
)
echo ✅ Backend dependencies installed successfully
cd ..

echo.
echo ✅ Setup completed successfully!
echo.
echo 🎯 Next steps:
echo.
echo 1. Start the backend server:
echo    cd backend
echo    venv\Scripts\activate
echo    uvicorn app.main:app --reload --port 8000
echo.
echo 2. In another terminal, start the frontend:
echo    cd frontend
echo    npm run dev
echo.
echo 3. Open your browser to:
echo    Frontend: http://localhost:3000
echo    Backend API docs: http://localhost:8000/docs
echo.
echo ⚠️  Make sure to activate the Python virtual environment before running the backend!
pause