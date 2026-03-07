from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List
from datetime import datetime
from uuid import UUID

class UserModel(BaseModel):
    id: Optional[UUID] = None
    role: str
    name: str
    email: str
    phone: Optional[str] = None
    is_active: bool = True
    # location stored as WKT or GeoJSON depending on the serialization; here we'll assume a dict for GeoJSON
    location: Optional[dict] = None
    
    model_config = ConfigDict(from_attributes=True)

class InventoryModel(BaseModel):
    id: Optional[UUID] = None
    merchant_id: UUID
    category: str
    type: Optional[str] = None
    name: str
    quantity: int = 0
    price: float
    
    model_config = ConfigDict(from_attributes=True)

class OrderItemModel(BaseModel):
    id: Optional[UUID] = None
    inventory_id: UUID
    quantity: int
    price_at_time: float

    model_config = ConfigDict(from_attributes=True)

class OrderModel(BaseModel):
    id: Optional[UUID] = None
    customer_id: UUID
    merchant_id: UUID
    rider_id: Optional[UUID] = None
    status: str = 'pending' # pending, assigned, picked_up, delivered
    total_amount: float
    pickup_location: Optional[dict] = None
    dropoff_location: Optional[dict] = None
    items: Optional[List[OrderItemModel]] = []

    model_config = ConfigDict(from_attributes=True)
