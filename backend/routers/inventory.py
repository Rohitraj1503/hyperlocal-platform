from fastapi import APIRouter, HTTPException, UploadFile, File, Query
from typing import List, Annotated, Optional
import csv
import io
from models import InventoryCreate
from database import supabase

router = APIRouter(prefix="/inventory", tags=["inventory"])


@router.get("/")
async def get_inventory(
    category: Optional[str] = None,
    search: Optional[str] = None,
    in_stock: bool = True
):
    """Fetch all inventory items from Supabase, with optional filters."""
    if not supabase:
        raise HTTPException(status_code=503, detail="Database not connected")
    
    query = supabase.table("inventory").select("*")
    if in_stock:
        query = query.gt("quantity", 0)
    if category:
        query = query.eq("category", category)
    if search:
        query = query.ilike("name", f"%{search}%")
    
    response = query.order("category").execute()
    return response.data or []


@router.post("/", status_code=201)
async def add_inventory(item: InventoryCreate):
    """Insert a single inventory item into Supabase."""
    if not supabase:
        raise HTTPException(status_code=503, detail="Database not connected")
    
    data = item.model_dump(exclude_none=True)
    response = supabase.table("inventory").insert(data).execute()
    
    if not response.data:
        raise HTTPException(status_code=500, detail="Failed to insert item")
    return response.data[0]


@router.patch("/{item_id}")
async def update_inventory(item_id: str, updates: dict):
    """Update an existing inventory item (e.g., quantity adjustment)."""
    if not supabase:
        raise HTTPException(status_code=503, detail="Database not connected")
    
    response = supabase.table("inventory").update(updates).eq("id", item_id).execute()
    if not response.data:
        raise HTTPException(status_code=404, detail="Item not found")
    return response.data[0]


@router.delete("/{item_id}")
async def delete_inventory(item_id: str):
    """Remove an inventory item."""
    if not supabase:
        raise HTTPException(status_code=503, detail="Database not connected")
    
    supabase.table("inventory").delete().eq("id", item_id).execute()
    return {"message": "Item deleted"}


@router.post("/upload-csv")
async def upload_inventory_csv(
    file: Annotated[UploadFile, File(...)],
    store_name: Optional[str] = Query(None)
):
    """Bulk import inventory items from a CSV file."""
    if not supabase:
        raise HTTPException(status_code=503, detail="Database not connected")

    if not file.filename or not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are supported")

    try:
        contents = await file.read()
        decoded = contents.decode("utf-8-sig")  # Handle BOM
        reader = csv.DictReader(io.StringIO(decoded))
        rows = list(reader)

        if not rows:
            raise HTTPException(status_code=400, detail="CSV file is empty")

        # Normalize header names
        headers = [h.strip().lower() for h in rows[0].keys()]
        required = {"name", "category", "price", "quantity"}
        missing = required - set(headers)
        if missing:
            raise HTTPException(status_code=400, detail=f"CSV missing required columns: {missing}")

        records = []
        for row in rows:
            norm = {k.strip().lower(): v.strip() for k, v in row.items() if k}
            if not norm.get("name") or not norm.get("category"):
                continue
            records.append({
                "store_name": norm.get("store_name") or store_name or "Unknown Store",
                "name": norm["name"],
                "category": norm["category"],
                "type": norm.get("type") or None,
                "quantity": int(norm.get("quantity", 0) or 0),
                "price": float(norm.get("price", 0.0) or 0.0),
            })

        if not records:
            raise HTTPException(status_code=400, detail="No valid rows found in CSV")

        response = supabase.table("inventory").upsert(records).execute()
        return {
            "message": f"Successfully imported {len(records)} items",
            "count": len(records),
            "data": response.data
        }

    except HTTPException:
        raise
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=f"Data validation error: {str(ve)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing CSV: {str(e)}")
