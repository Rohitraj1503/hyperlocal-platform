from fastapi import APIRouter, HTTPException
from typing import List, Optional
from models import OrderCreate
from database import supabase

router = APIRouter(prefix="/orders", tags=["orders"])


@router.get("/")
async def get_orders(
    status: Optional[str] = None,
    store_name: Optional[str] = None,
    customer_name: Optional[str] = None,
    limit: int = 100
):
    """Fetch orders, optionally filtered by status, store, or customer."""
    if not supabase:
        raise HTTPException(status_code=503, detail="Database not connected")
    
    query = supabase.table("orders").select("*, order_items(*)").order("created_at", desc=True).limit(limit)
    if status:
        query = query.eq("status", status)
    if store_name:
        query = query.eq("store_name", store_name)
    if customer_name:
        query = query.eq("customer_name", customer_name)
    
    response = query.execute()
    return response.data or []


@router.post("/", status_code=201)
async def create_order(order: OrderCreate):
    """
    Create a new order in Supabase. Also inserts order_items rows.
    No UUID auth required — uses customer_name and store_name as text identifiers.
    """
    if not supabase:
        raise HTTPException(status_code=503, detail="Database not connected")
    
    # Insert main order row
    order_row = {
        "customer_name": order.customer_name,
        "store_name": order.store_name,
        "delivery_address": order.delivery_address,
        "delivery_lat": order.delivery_lat,
        "delivery_lng": order.delivery_lng,
        "status": order.status,
        "total_amount": order.total_amount,
    }
    order_resp = supabase.table("orders").insert(order_row).execute()
    if not order_resp.data:
        raise HTTPException(status_code=500, detail="Failed to create order")
    
    created_order = order_resp.data[0]
    order_id = created_order["id"]
    
    # Insert order_items if provided
    if order.items:
        item_rows = []
        for item in order.items:
            item_rows.append({
                "order_id": order_id,
                "inventory_id": item.get("inventory_id"),  # optional
                "item_name": item.get("name", ""),
                "quantity": item.get("quantity", 1),
                "price_at_time": item.get("price", 0.0),
            })
        if item_rows:
            supabase.table("order_items").insert(item_rows).execute()
    
    return {**created_order, "items": order.items or []}


@router.patch("/{order_id}/status")
async def update_order_status(order_id: str, status: str):
    """Update the status of an order (pending → assigned → picked_up → delivered)."""
    allowed = {"pending", "assigned", "picked_up", "delivered", "cancelled"}
    if status not in allowed:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {allowed}")
    
    if not supabase:
        raise HTTPException(status_code=503, detail="Database not connected")
    
    response = supabase.table("orders").update({"status": status}).eq("id", order_id).execute()
    if not response.data:
        raise HTTPException(status_code=404, detail="Order not found")
    return response.data[0]


@router.get("/{order_id}")
async def get_order(order_id: str):
    """Get a single order by ID."""
    if not supabase:
        raise HTTPException(status_code=503, detail="Database not connected")
    
    response = supabase.table("orders").select("*, order_items(*)").eq("id", order_id).single().execute()
    if not response.data:
        raise HTTPException(status_code=404, detail="Order not found")
    return response.data
