#AI-assisted, not vibe-voded
from typing import Literal
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from dsa import BhausLinkedList, linear_search, merge_sort

app = FastAPI(title="Boarding House Finder API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class BhausCreate(BaseModel):
    name: str
    location: str
    distance_from_school: int = Field(ge=0)
    gender: Literal["male", "female", "mixed"] = "mixed"
    rent: int = Field(ge=0)
    wifi: bool = False
    visitors: bool = False
    aircon: bool = False
    curfew: int = Field(default=0, ge=0, le=24)
    ratings: int = Field(default=5, ge=1, le=5)


class BhausUpdate(BaseModel):
    name: str | None = None
    location: str | None = None
    distance_from_school: int | None = Field(default=None, ge=0)
    gender: Literal["male", "female", "mixed"] | None = None
    rent: int | None = Field(default=None, ge=0)
    wifi: bool | None = None
    visitors: bool | None = None
    aircon: bool | None = None
    curfew: int | None = Field(default=None, ge=0, le=24)
    ratings: int | None = Field(default=None, ge=1, le=5)


bhaus_list = BhausLinkedList()

bhaus_list.insert({
    "name": "Tibanga Student Lodge",
    "location": "Andres Bonifacio Ave, Tibanga",
    "distance_from_school": 150,
    "gender": "mixed",
    "rent": 2500,
    "wifi": True,
    "visitors": True,
    "aircon": False,
    "curfew": 22,
    "ratings": 4,
})
bhaus_list.insert({
    "name": "Greenview Ladies Dorm",
    "location": "San Miguel, Tibanga",
    "distance_from_school": 400,
    "gender": "female",
    "rent": 2000,
    "wifi": True,
    "visitors": False,
    "aircon": False,
    "curfew": 21,
    "ratings": 5,
})
bhaus_list.insert({
    "name": "Campus Edge Residences",
    "location": "Tominobo Rd",
    "distance_from_school": 850,
    "gender": "male",
    "rent": 3500,
    "wifi": True,
    "visitors": True,
    "aircon": True,
    "curfew": 0,
    "ratings": 4,
})


@app.get("/bhaus")
def get_all_bhaus(
    q: str | None = Query(default=None, description="Search by name or location"),
    max_distance: int | None = Query(default=None, ge=0),
    max_rent: int | None = Query(default=None, ge=0),
    gender: Literal["male", "female", "mixed"] | None = None,
    wifi: bool | None = None,
    visitors: bool | None = None,
    aircon: bool | None = None,
    min_rating: int | None = Query(default=None, ge=1, le=5),
    sort_by: Literal["distance_from_school", "rent", "ratings"] = "distance_from_school",
    order: Literal["asc", "desc"] = "asc",
):
    all_items = bhaus_list.to_list()
    filtered = linear_search(
        all_items,
        query=q,
        max_distance=max_distance,
        max_rent=max_rent,
        gender=gender,
        wifi=wifi,
        visitors=visitors,
        aircon=aircon,
        min_rating=min_rating,
    )
    return merge_sort(filtered, key=sort_by, reverse=(order == "desc"))


@app.get("/bhaus/{bhaus_id}")
def get_bhaus(bhaus_id: int):
    record = bhaus_list.get_by_id(bhaus_id)
    if not record:
        raise HTTPException(status_code=404, detail="Boarding house not found")
    return record


@app.post("/bhaus", status_code=201)
def create_bhaus(payload: BhausCreate):
    return bhaus_list.insert(payload.model_dump())


@app.patch("/bhaus/{bhaus_id}")
def update_bhaus(bhaus_id: int, payload: BhausUpdate):
    updated = bhaus_list.update(bhaus_id, payload.model_dump(exclude_unset=True))
    if not updated:
        raise HTTPException(status_code=404, detail="Boarding house not found")
    return updated


@app.delete("/bhaus/{bhaus_id}", status_code=204)
def delete_bhaus(bhaus_id: int):
    deleted = bhaus_list.delete(bhaus_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Boarding house not found")
