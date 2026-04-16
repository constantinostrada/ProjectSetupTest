# ProjectSetupTest

A full-stack application with Python backend and Next.js frontend.

## Tech Stack

- **Frontend**: Next.js 14 with TypeScript
- **Backend**: Python with FastAPI
- **Styling**: Tailwind CSS
- **Code Quality**: ESLint, Prettier, Black, isort

## Project Structure

```
├── frontend/          # Next.js application
├── backend/           # Python FastAPI application
├── .gitignore
└── README.md
```

## Setup Instructions

### Prerequisites

- Node.js 18+ and npm
- Python 3.8+
- pip

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Create a virtual environment:
   ```bash
   python -m venv venv
   ```

3. Activate the virtual environment:
   ```bash
   # On Windows
   venv\Scripts\activate
   
   # On macOS/Linux
   source venv/bin/activate
   ```

4. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

5. Start the development server:
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```

The backend will be available at http://localhost:8000

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

The frontend will be available at http://localhost:3000

## Available Scripts

### Frontend
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint issues
- `npm run format` - Format code with Prettier

### Backend
- `uvicorn app.main:app --reload` - Start development server
- `python -m pytest` - Run tests
- `black .` - Format code with Black
- `isort .` - Sort imports
- `flake8 .` - Lint code

## API Documentation

When the backend is running, visit http://localhost:8000/docs for interactive API documentation.

## License

MIT