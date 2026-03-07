from fastapi import APIRouter, HTTPException, UploadFile, File
from typing import List, Annotated
import csv
import io
from models import InventoryModel
from database import supabase

router = APIRouter(prefix="/inventory", tags=["inventory"])

@router.get("/", response_model=List[InventoryModel])
async def get_inventory():
    if not supabase:
        return []
    response = await supabase.table("inventory").select("*").execute()
    return response.data

@router.post("/", response_model=InventoryModel)
async def add_inventory(item: InventoryModel):
    if not supabase:
        return item
    data = item.model_dump(exclude_none=True)
    response = await supabase.table("inventory").insert(data).execute()
    return response.data[0] if response.data else item

@router.post("/upload-csv")
async def upload_inventory_csv(file: Annotated[UploadFile, File(...)]):
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase connection not initialized")
    
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are supported")

    try:
        contents = await file.read()
        decoded = contents.decode("utf-8")
        reader = csv.DictReader(io.StringIO(decoded))
        rows = list(reader)

        # Required columns validation
        required_cols = {"merchant_id", "name", "category", "price", "quantity"}
        if rows and not required_cols.issubset(set(rows[0].keys())):
            missing = required_cols - set(rows[0].keys())
            raise HTTPException(status_code=400, detail=f"CSV missing required columns: {missing}")

        # Build records mapping to Supabase Table structure
        records = []
        for row in rows:
            # Skip completely empty rows
            if not any(row.values()):
                continue
            record = {
                "merchant_id": str(row.get("merchant_id", "")).strip(),
                "name": str(row.get("name", "")).strip(),
                "category": str(row.get("category", "")).strip(),
                "type": str(row.get("type", "")).strip() or None,
                "quantity": int(row.get("quantity", 0) or 0),
                "price": float(row.get("price", 0.0) or 0.0)
            }
            records.append(record)

        # Bulk upsert to Supabase
        if records:
            response = await supabase.table("inventory").upsert(records).execute()
            return {"message": f"Successfully imported {len(records)} items", "data": response.data}
        else:
            return {"message": "No valid records found in CSV"}

    except ValueError as ve:
        raise HTTPException(status_code=400, detail=f"Data validation error (check numeric fields): {str(ve)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing CSV: {str(e)}")

