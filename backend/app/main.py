from datetime import datetime
from typing import Dict

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.models import HealthResponse
from app.routers import api

app = FastAPI(
    title="ProjectSetupTest API",
    description="A Python FastAPI backend for ProjectSetupTest",
    version="1.0.0",
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # Frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API routes
app.include_router(api.router, prefix="/api")


@app.get("/")
async def root() -> Dict[str, str]:
    """Root endpoint."""
    return {"message": "ProjectSetupTest API is running"}


@app.get("/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    """Health check endpoint."""
    return HealthResponse(
        message="API is healthy",
        timestamp=datetime.now().isoformat(),
    )