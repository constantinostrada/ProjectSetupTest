from datetime import datetime
from typing import Dict, List

from fastapi import APIRouter, HTTPException

from app.models import HealthResponse, MessageResponse, User, UserCreate

router = APIRouter()

# In-memory storage for demo purposes
users_db: List[User] = []
user_id_counter = 1


@router.get("/health", response_model=HealthResponse)
async def api_health() -> HealthResponse:
    """API health check endpoint."""
    return HealthResponse(
        message="API is healthy and ready",
        timestamp=datetime.now().isoformat(),
    )


@router.get("/users", response_model=List[User])
async def get_users() -> List[User]:
    """Get all users."""
    return users_db


@router.post("/users", response_model=User)
async def create_user(user: UserCreate) -> User:
    """Create a new user."""
    global user_id_counter
    
    # Check if email already exists
    if any(existing_user.email == user.email for existing_user in users_db):
        raise HTTPException(status_code=400, detail="Email already registered")
    
    new_user = User(
        id=user_id_counter,
        name=user.name,
        email=user.email,
        created_at=datetime.now(),
    )
    
    users_db.append(new_user)
    user_id_counter += 1
    
    return new_user


@router.get("/users/{user_id}", response_model=User)
async def get_user(user_id: int) -> User:
    """Get a user by ID."""
    user = next((user for user in users_db if user.id == user_id), None)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.delete("/users/{user_id}", response_model=MessageResponse)
async def delete_user(user_id: int) -> MessageResponse:
    """Delete a user by ID."""
    global users_db
    
    user_index = next(
        (index for index, user in enumerate(users_db) if user.id == user_id), None
    )
    
    if user_index is None:
        raise HTTPException(status_code=404, detail="User not found")
    
    deleted_user = users_db.pop(user_index)
    
    return MessageResponse(
        message=f"User '{deleted_user.name}' deleted successfully",
        data={"deleted_user_id": user_id},
    )