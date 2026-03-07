from fastapi import APIRouter, HTTPException, UploadFile, File
from typing import List, Annotated
import pandas as pd
import io
import math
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
        df = pd.read_csv(io.BytesIO(contents))
        
        # Clean DataFrame (drop completely empty rows, replace NaN with None for JSON compat)
        df.dropna(how='all', inplace=True)
        df = df.replace({float('nan'): None})

        # Required columns validation
        required_cols = {"merchant_id", "name", "category", "price", "quantity"}
        if not required_cols.issubset(set(df.columns)):
            missing = required_cols - set(df.columns)
            raise HTTPException(status_code=400, detail=f"CSV missing required columns: {missing}")
        
        # Build records mapping to Supabase Table structure
        records = []
        for _, row in df.iterrows():
            record = {
                "merchant_id": str(row["merchant_id"]),
                "name": str(row.get("name", "")).strip(),
                "category": str(row.get("category", "")).strip(),
                "type": str(row.get("type", "")) if row.get("type") else None,
                "quantity": int(row.get("quantity", 0)),
                "price": float(row.get("price", 0.0))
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
