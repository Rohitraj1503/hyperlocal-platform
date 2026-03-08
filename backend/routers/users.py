from fastapi import APIRouter, HTTPException
from typing import Optional
from models import UserRegister, UserLogin
from database import supabase

router = APIRouter(prefix="/users", tags=["users"])


@router.post("/register", status_code=201)
async def register_user(user: UserRegister):
    """
    Register a new user profile in Supabase users table.
    Called on signup from the login page.
    """
    if not supabase:
        raise HTTPException(status_code=503, detail="Database not connected")
    
    # Check if email already exists
    existing = supabase.table("users").select("id, name, role, email").eq("email", user.email).execute()
    if existing.data:
        return existing.data[0]  # Return existing profile (idempotent)
    
    row = {
        "name": user.name,
        "role": user.role,
        "email": user.email,
        "phone": user.phone,
        "is_active": True,
    }
    response = supabase.table("users").insert(row).execute()
    if not response.data:
        raise HTTPException(status_code=500, detail="Failed to create user")
    return response.data[0]


@router.post("/login")
async def login_user(user: UserLogin):
    """
    Look up a user profile by email + role.
    Returns user data to store in localStorage.
    """
    if not supabase:
        # Return a demo profile if DB not connected
        return {"id": None, "name": "Demo User", "email": user.email, "role": user.role}
    
    response = supabase.table("users").select("*").eq("email", user.email).eq("role", user.role).execute()
    if not response.data:
        # User not found — still allow login with a default profile
        return {"id": None, "name": user.email.split("@")[0], "email": user.email, "role": user.role, "is_new": True}
    
    return response.data[0]


@router.get("/")
async def get_users(role: Optional[str] = None):
    """Get all users, optionally filtered by role."""
    if not supabase:
        return []
    query = supabase.table("users").select("id, name, role, email, is_active")
    if role:
        query = query.eq("role", role)
    response = query.execute()
    return response.data or []


@router.get("/nearby")
async def get_nearby_users(lat: float, lon: float, radius: float = 2000, role: str = 'rider'):
    """Find nearby riders/merchants using PostGIS ST_DWithin."""
    if not supabase:
        return []
    try:
        response = supabase.rpc("get_nearby_users", {
            "origin": f"POINT({lon} {lat})",
            "search_radius_meters": radius,
            "user_role": role,
        }).execute()
        return response.data or []
    except Exception as e:
        return []  # PostGIS may not be set up; graceful fallback
