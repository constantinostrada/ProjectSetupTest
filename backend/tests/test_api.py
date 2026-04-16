import pytest
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_create_user():
    """Test user creation."""
    user_data = {"name": "John Doe", "email": "john@example.com"}
    response = client.post("/api/users", json=user_data)
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == user_data["name"]
    assert data["email"] == user_data["email"]
    assert "id" in data
    assert "created_at" in data


def test_get_users():
    """Test getting all users."""
    # First create a user
    user_data = {"name": "Jane Doe", "email": "jane@example.com"}
    client.post("/api/users", json=user_data)
    
    # Then get all users
    response = client.get("/api/users")
    assert response.status_code == 200
    users = response.json()
    assert isinstance(users, list)


def test_create_duplicate_email():
    """Test creating user with duplicate email."""
    user_data = {"name": "Test User", "email": "test@example.com"}
    
    # Create first user
    response1 = client.post("/api/users", json=user_data)
    assert response1.status_code == 200
    
    # Try to create second user with same email
    response2 = client.post("/api/users", json=user_data)
    assert response2.status_code == 400
    assert "Email already registered" in response2.json()["detail"]


def test_get_user_by_id():
    """Test getting a user by ID."""
    # Create a user first
    user_data = {"name": "Get User Test", "email": "getuser@example.com"}
    create_response = client.post("/api/users", json=user_data)
    user_id = create_response.json()["id"]
    
    # Get the user by ID
    response = client.get(f"/api/users/{user_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == user_id
    assert data["name"] == user_data["name"]
    assert data["email"] == user_data["email"]


def test_get_nonexistent_user():
    """Test getting a user that doesn't exist."""
    response = client.get("/api/users/9999")
    assert response.status_code == 404
    assert "User not found" in response.json()["detail"]


def test_delete_user():
    """Test deleting a user."""
    # Create a user first
    user_data = {"name": "Delete Test", "email": "delete@example.com"}
    create_response = client.post("/api/users", json=user_data)
    user_id = create_response.json()["id"]
    
    # Delete the user
    response = client.delete(f"/api/users/{user_id}")
    assert response.status_code == 200
    data = response.json()
    assert "deleted successfully" in data["message"]
    
    # Verify user is deleted
    get_response = client.get(f"/api/users/{user_id}")
    assert get_response.status_code == 404