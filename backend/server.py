from fastapi import FastAPI, APIRouter, HTTPException, Query
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Car Model
class Car(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    brand: str
    model: str
    year: int
    price: float
    mileage: int  # in kilometers
    fuel_type: str  # "Essence", "Diesel", "Électrique", "Hybride"
    transmission: str  # "Manuelle", "Automatique"
    color: str
    description: str
    image_url: str
    is_sold: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CarCreate(BaseModel):
    brand: str
    model: str
    year: int
    price: float
    mileage: int
    fuel_type: str
    transmission: str
    color: str
    description: str
    image_url: str

class CarUpdate(BaseModel):
    brand: Optional[str] = None
    model: Optional[str] = None
    year: Optional[int] = None
    price: Optional[float] = None
    mileage: Optional[int] = None
    fuel_type: Optional[str] = None
    transmission: Optional[str] = None
    color: Optional[str] = None
    description: Optional[str] = None
    image_url: Optional[str] = None
    is_sold: Optional[bool] = None

# Define Models
class StatusCheck(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class StatusCheckCreate(BaseModel):
    client_name: str

def prepare_for_mongo(data):
    """Convert datetime objects to ISO strings for MongoDB storage"""
    if isinstance(data.get('created_at'), datetime):
        data['created_at'] = data['created_at'].isoformat()
    return data

def parse_from_mongo(item):
    """Parse datetime strings back from MongoDB"""
    if isinstance(item.get('created_at'), str):
        item['created_at'] = datetime.fromisoformat(item['created_at'])
    return item

# Basic routes
@api_router.get("/")
async def root():
    return {"message": "API de Vente de Voitures"}

@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_dict = input.dict()
    status_obj = StatusCheck(**status_dict)
    status_data = prepare_for_mongo(status_obj.dict())
    _ = await db.status_checks.insert_one(status_data)
    return status_obj

@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    status_checks = await db.status_checks.find().to_list(1000)
    return [StatusCheck(**parse_from_mongo(status_check)) for status_check in status_checks]

# Car CRUD endpoints
@api_router.post("/cars", response_model=Car, status_code=201)
async def create_car(car_data: CarCreate):
    car_obj = Car(**car_data.dict())
    car_dict = prepare_for_mongo(car_obj.dict())
    result = await db.cars.insert_one(car_dict)
    if result.inserted_id:
        return car_obj
    raise HTTPException(status_code=400, detail="Erreur lors de la création de la voiture")

@api_router.get("/cars", response_model=List[Car])
async def get_cars(
    brand: Optional[str] = Query(None, description="Filtrer par marque"),
    min_price: Optional[float] = Query(None, description="Prix minimum"),
    max_price: Optional[float] = Query(None, description="Prix maximum"),
    min_year: Optional[int] = Query(None, description="Année minimum"),
    max_year: Optional[int] = Query(None, description="Année maximum"),
    fuel_type: Optional[str] = Query(None, description="Type de carburant"),
    max_mileage: Optional[int] = Query(None, description="Kilométrage maximum"),
    is_sold: Optional[bool] = Query(False, description="Inclure les voitures vendues")
):
    # Build filter query
    filter_query = {}
    
    if not is_sold:
        filter_query["is_sold"] = False
        
    if brand:
        filter_query["brand"] = {"$regex": brand, "$options": "i"}
    
    if min_price is not None or max_price is not None:
        price_filter = {}
        if min_price is not None:
            price_filter["$gte"] = min_price
        if max_price is not None:
            price_filter["$lte"] = max_price
        filter_query["price"] = price_filter
    
    if min_year is not None or max_year is not None:
        year_filter = {}
        if min_year is not None:
            year_filter["$gte"] = min_year
        if max_year is not None:
            year_filter["$lte"] = max_year
        filter_query["year"] = year_filter
    
    if fuel_type:
        filter_query["fuel_type"] = fuel_type
    
    if max_mileage is not None:
        filter_query["mileage"] = {"$lte": max_mileage}
    
    cars = await db.cars.find(filter_query).sort("created_at", -1).to_list(1000)
    return [Car(**parse_from_mongo(car)) for car in cars]

@api_router.get("/cars/{car_id}", response_model=Car)
async def get_car(car_id: str):
    car = await db.cars.find_one({"id": car_id})
    if car:
        return Car(**parse_from_mongo(car))
    raise HTTPException(status_code=404, detail="Voiture non trouvée")

@api_router.put("/cars/{car_id}", response_model=Car)
async def update_car(car_id: str, car_update: CarUpdate):
    existing_car = await db.cars.find_one({"id": car_id})
    if not existing_car:
        raise HTTPException(status_code=404, detail="Voiture non trouvée")
    
    update_data = {k: v for k, v in car_update.dict().items() if v is not None}
    
    if update_data:
        await db.cars.update_one({"id": car_id}, {"$set": update_data})
        
    updated_car = await db.cars.find_one({"id": car_id})
    return Car(**parse_from_mongo(updated_car))

@api_router.delete("/cars/{car_id}")
async def delete_car(car_id: str):
    result = await db.cars.delete_one({"id": car_id})
    if result.deleted_count == 1:
        return {"message": "Voiture supprimée avec succès"}
    raise HTTPException(status_code=404, detail="Voiture non trouvée")

# Get car statistics
@api_router.get("/cars/stats/overview")
async def get_cars_stats():
    total_cars = await db.cars.count_documents({"is_sold": False})
    sold_cars = await db.cars.count_documents({"is_sold": True})
    
    # Average price
    pipeline = [
        {"$match": {"is_sold": False}},
        {"$group": {"_id": None, "avg_price": {"$avg": "$price"}}}
    ]
    avg_result = await db.cars.aggregate(pipeline).to_list(1)
    avg_price = avg_result[0]["avg_price"] if avg_result else 0
    
    return {
        "total_available": total_cars,
        "total_sold": sold_cars,
        "average_price": round(avg_price, 2) if avg_price else 0
    }

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()