from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class HealthResponse(BaseModel):
    """Health check response model."""
    
    message: str
    timestamp: str


class UserCreate(BaseModel):
    """User creation model."""
    
    name: str
    email: str


class User(BaseModel):
    """User model."""
    
    id: int
    name: str
    email: str
    created_at: datetime


class MessageResponse(BaseModel):
    """Generic message response model."""
    
    message: str
    data: Optional[dict] = None