from fastapi import APIRouter, HTTPException
from typing import List
from models import OrderModel

router = APIRouter(prefix="/orders", tags=["orders"])

@router.get("/", response_model=List[OrderModel])
async def get_orders():
    return []

@router.post("/", response_model=OrderModel)
async def create_order(order: OrderModel):
    return order

@router.patch("/{order_id}/status", response_model=OrderModel)
async def update_order_status(order_id: str, status: str):
    # Status updates: pending -> assigned -> picked_up -> delivered
    # TODO: Integrate with Supabase Realtime to broadcast changes
    return OrderModel(
        id=order_id,
        customer_id="00000000-0000-0000-0000-000000000000",
        merchant_id="00000000-0000-0000-0000-000000000000",
        status=status,
        total_amount=0.0
    )
