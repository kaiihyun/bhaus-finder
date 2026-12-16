# AI-assisted, not vibe-coded
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from dsa import BhausLinkedList, linear_search, merge_sort

# INPUT VERIFIER: the only valid inputs. Anything else is rejected (error 422).
Tenant = Literal["Female", "Male", "BOTH"]
Curfew = Literal["None", "9:00 PM", "10:00 PM", "11:00 PM", "12:00 AM"]
Amenity = Literal["Free Wi-Fi", "Water & Electricity", "Own Bathroom", "Kitchen", "Laundry Area"]
Rating = Literal[1, 2, 3, 4, 5]

app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


class Bhaus(BaseModel):
    name: str = Field(min_length=1)
    location: str = Field(min_length=1)
    type: Tenant
    price: float = Field(gt=0, allow_inf_nan=False)  # any positive number
    curfew: Curfew
    amenities: list[Amenity] = []
    ratings: Rating
    image: str = "images/maingate.jpg"


bhaus_list = BhausLinkedList()

# name, location, type, price, curfew, amenities (by number), rating
A = ["Free Wi-Fi", "Water & Electricity", "Own Bathroom", "Kitchen", "Laundry Area"]
SEEDS = [
    ("Greenview Student Residence", "Tibanga, 3 mins walk from Main Gate", "Female", 2500, "10:00 PM", [0, 1], 4),
    ("Santos Brothers Dormitory", "San Miguel Street, near the highway", "Male", 2000, "11:00 PM", [0, 3, 4], 3),
    ("Sunrise Suites & Boarding", "Pala-o, near the IIT back gate", "BOTH", 4500, "None", [0, 2, 3], 5),
    ("Villa Esperanza Pad", "Poblacion, behind City Plaza", "Female", 3200, "11:00 PM", [0, 1, 3], 4),
    ("Mahayahay Scholars' Lodge", "Mahayahay, 5 mins by jeep to campus", "Male", 1800, "10:00 PM", [1, 4], 4),
    ("Hinaplanon Garden Rooms", "Hinaplanon, along the main road", "BOTH", 3800, "12:00 AM", [0, 1, 2, 4], 4),
    ("Tubod Student Haven", "Tubod, near the public market", "Female", 2800, "10:00 PM", [0, 3, 2], 4),
    ("Tibanga Budget Bunks", "Tibanga, 7 mins walk from Main Gate", "Male", 1500, "None", [1], 3),
]
for name, location, kind, price, curfew, amenities, rating in SEEDS:
    bhaus_list.insert(Bhaus(name=name, location=location, type=kind, price=price, curfew=curfew, 
                            amenities=[A[i] for i in amenities], ratings=rating).model_dump())


@app.get("/bhaus")
def get_all(
    q: str = "",
    bh_type: str = Query(default="", alias="type"),
    max_price: float | None = None,
    amenities: str = "",
    sort_by: Literal["id", "price", "ratings"] = "id",
    order: Literal["asc", "desc"] = "asc",
):
    wanted = amenities.split(",") if amenities else []
    found = linear_search(bhaus_list.to_list(), q, max_price, bh_type, wanted)
    return merge_sort(found, sort_by, order == "desc")


@app.post("/bhaus", status_code=201)
def create(payload: Bhaus):
    return bhaus_list.insert(payload.model_dump())


@app.patch("/bhaus/{bhaus_id}")
def update(bhaus_id: int, payload: Bhaus):  # the edit form sends every field
    record = bhaus_list.update(bhaus_id, payload.model_dump())
    if record is None:
        raise HTTPException(404, "Boarding house not found")
    return record


@app.delete("/bhaus/{bhaus_id}", status_code=204)
def delete(bhaus_id: int):
    if not bhaus_list.delete(bhaus_id):
        raise HTTPException(404, "Boarding house not found")


app.mount("/", StaticFiles(directory=Path(__file__).parent, html=True))
