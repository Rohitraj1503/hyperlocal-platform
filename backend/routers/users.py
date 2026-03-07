from fastapi import APIRouter, HTTPException
from typing import List
from models import UserModel

router = APIRouter(prefix="/users", tags=["users"])

@router.get("/", response_model=List[UserModel])
async def get_users():
    # TODO: Connect to supabase to fetch real data
    # stub logic
    return []

@router.post("/", response_model=UserModel)
async def create_user(user: UserModel):
    # TODO: Create user via Supabase
    return user

@router.get("/nearby", response_model=List[dict])
async def get_nearby_users(lat: float, lon: float, radius: float = 2000, role: str = 'rider'):
    # TODO: Execute PostGIS function 'get_nearby_users'
    return []
