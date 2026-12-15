#AI-assisted, not vibe-coded
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from dsa import (
    ALLOWED_AMENITIES,
    BhausLinkedList,
    linear_search,
    merge_sort,
    normalize_amenity_list,
    normalize_curfew_text,
    normalize_tenant_type,
)

BASE_DIR = Path(__file__).resolve().parent
IMAGES_DIR = BASE_DIR / "images"
DEFAULT_IMAGE = "images/silahis.jpg"
_INTERNAL_KEYS = ("_name_lower", "_location_lower", "_amenities_set")

app = FastAPI(title="Boarding House Finder API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

if IMAGES_DIR.exists() and IMAGES_DIR.is_dir():
    app.mount("/images", StaticFiles(directory=str(IMAGES_DIR)), name="images")


class BhausCreate(BaseModel):
    name: str
    location: str
    type: str = "BOTH"
    price: float = Field(ge=0)
    curfew: str = "None"
    contact: str = ""
    amenities: list[str] = []
    ratings: float = Field(default=4.0, ge=0, le=5)
    image: str = DEFAULT_IMAGE


class BhausUpdate(BaseModel):
    name: str | None = None
    location: str | None = None
    type: str | None = None
    price: float | None = Field(default=None, ge=0)
    curfew: str | None = None
    contact: str | None = None
    amenities: list[str] | None = None
    ratings: float | None = Field(default=None, ge=0, le=5)
    image: str | None = None


def _attach_search_cache(record: dict[str, Any]) -> dict[str, Any]:
    record["_name_lower"] = record["name"].lower()
    record["_location_lower"] = record["location"].lower()
    record["_amenities_set"] = set(record["amenities"])
    return record


def _to_public_record(record: dict[str, Any]) -> dict[str, Any]:
    return {k: v for k, v in record.items() if k not in _INTERNAL_KEYS}


def normalize_record(data: dict[str, Any]) -> dict[str, Any]:
    clean_name = str(data.get("name", "")).strip()
    clean_location = str(data.get("location", "")).strip()
    clean_amenities = normalize_amenity_list(data.get("amenities", []))

    record = {
        "name": clean_name,
        "location": clean_location,
        "type": normalize_tenant_type(data.get("type", "BOTH")),
        "price": float(data.get("price", 0)),
        "curfew": normalize_curfew_text(data.get("curfew", "None")),
        "contact": str(data.get("contact", "")).strip(),
        "amenities": clean_amenities,
        "ratings": max(0.0, min(5.0, float(data.get("ratings", 0.0)))),
        "image": str(data.get("image") or DEFAULT_IMAGE).strip(),
    }
    return _attach_search_cache(record)


bhaus_list = BhausLinkedList()

initial_seeds = [
    {
        "name": "Greenview Student Residence",
        "location": "Tibanga, 3 mins walk from Main Gate",
        "type": "Female",
        "price": 2500,
        "curfew": "10:00 PM",
        "contact": "0917-555-0101 (Ate Maria)",
        "amenities": ["Free Wi-Fi", "Water & Electricity"],
        "ratings": 4.2,
    },
    {
        "name": "Santos Brothers Dormitory",
        "location": "San Miguel Street, near the highway",
        "type": "Male",
        "price": 2000,
        "curfew": "11:00 PM",
        "contact": "0918-555-0142 (Kuya Jun)",
        "amenities": ["Free Wi-Fi", "Kitchen", "Laundry Area"],
        "ratings": 3.2,
    },
    {
        "name": "Sunrise Suites & Boarding",
        "location": "Pala-o, near the IIT back gate",
        "type": "BOTH",
        "price": 4500,
        "curfew": "None",
        "contact": "0920-555-0199 (Ms. Claire)",
        "amenities": ["Free Wi-Fi", "Own Bathroom", "Kitchen"],
        "ratings": 4.6,
    },
    {
        "name": "Villa Esperanza Pad",
        "location": "Poblacion, behind City Plaza",
        "type": "Female",
        "price": 3200,
        "curfew": "10:30 PM",
        "contact": "0917-555-0188 (Nanay Rosa)",
        "amenities": ["Free Wi-Fi", "Water & Electricity", "Kitchen"],
        "ratings": 3.9,
    },
    {
        "name": "Mahayahay Scholars' Lodge",
        "location": "Mahayahay, 5 mins by jeep to campus",
        "type": "Male",
        "price": 1800,
        "curfew": "10:00 PM",
        "contact": "0919-555-0123 (Kuya Ben)",
        "amenities": ["Water & Electricity", "Laundry Area"],
        "ratings": 3.6,
    },
    {
        "name": "Hinaplanon Garden Rooms",
        "location": "Hinaplanon, along the main road",
        "type": "BOTH",
        "price": 3800,
        "curfew": "11:30 PM",
        "contact": "0921-555-0167 (Ate Lyn)",
        "amenities": ["Free Wi-Fi", "Water & Electricity", "Own Bathroom", "Laundry Area"],
        "ratings": 4.4,
    },
    {
        "name": "Tubod Student Haven",
        "location": "Tubod, near the public market",
        "type": "Female",
        "price": 2800,
        "curfew": "9:30 PM",
        "contact": "0916-555-0155 (Mrs. Dela Cruz)",
        "amenities": ["Free Wi-Fi", "Kitchen", "Own Bathroom"],
        "ratings": 4.0,
    },
    {
        "name": "Tibanga Budget Bunks",
        "location": "Tibanga, 7 mins walk from Main Gate",
        "type": "Male",
        "price": 1500,
        "curfew": "None",
        "contact": "0930-555-0178 (Kuya Rey)",
        "amenities": ["Water & Electricity"],
        "ratings": 2.8,
    },
]

for seed in initial_seeds:
    bhaus_list.insert(normalize_record(seed))


def resolve_sort_key(sort_by: str) -> str:
    if sort_by in {"price", "price-asc", "price-desc"}:
        return "price"
    if sort_by in {"ratings", "rating-desc"}:
        return "ratings"
    if sort_by == "name":
        return "_name_lower"
    return "id"


@app.get("/health")
def health_check():
    return {"status": "ok", "allowed_amenities": ALLOWED_AMENITIES}


@app.get("/bhaus")
def get_all_bhaus(
    q: str = "",
    bh_type: str = Query(default="", alias="type"),
    max_price: float | None = Query(default=None, ge=0),
    amenities: str = "",
    min_rating: float | None = Query(default=None, ge=0, le=5),
    sort_by: str = "id",
    order: str = "asc",
):
    req_amenities = [a.strip() for a in amenities.split(",") if a.strip()] if amenities else []
    filtered = linear_search(
        bhaus_list.to_list(),
        query=q,
        max_price=max_price,
        bh_type=bh_type,
        amenities=req_amenities,
        min_rating=min_rating,
    )
    if len(filtered) > 1:
        sort_field = resolve_sort_key(sort_by)
        reverse_sort = (order.lower() == "desc") or (sort_by in {"price-desc", "rating-desc"})
        filtered = merge_sort(filtered, key=sort_field, reverse=reverse_sort)

    return [_to_public_record(item) for item in filtered]


@app.get("/bhaus/{bhaus_id}")
def get_bhaus(bhaus_id: int):
    record = bhaus_list.get_by_id(bhaus_id)
    if not record:
        raise HTTPException(status_code=404, detail="Boarding house not found")
    return _to_public_record(record)


@app.post("/bhaus", status_code=201)
def create_bhaus(payload: BhausCreate):
    if not payload.name.strip():
        raise HTTPException(status_code=400, detail="Boarding house name is required")
    created = bhaus_list.insert(normalize_record(payload.model_dump()))
    return _to_public_record(created)


@app.patch("/bhaus/{bhaus_id}")
def update_bhaus(bhaus_id: int, payload: BhausUpdate):
    existing = bhaus_list.get_by_id(bhaus_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Boarding house not found")

    raw_updates = payload.model_dump(exclude_unset=True)
    cleaned_updates: dict[str, Any] = {}

    if "name" in raw_updates and raw_updates["name"] is not None:
        cleaned_name = str(raw_updates["name"]).strip()
        if not cleaned_name:
            raise HTTPException(status_code=400, detail="Boarding house name cannot be empty")
        cleaned_updates["name"] = cleaned_name
        cleaned_updates["_name_lower"] = cleaned_name.lower()

    if "location" in raw_updates and raw_updates["location"] is not None:
        cleaned_loc = str(raw_updates["location"]).strip()
        cleaned_updates["location"] = cleaned_loc
        cleaned_updates["_location_lower"] = cleaned_loc.lower()

    if "type" in raw_updates and raw_updates["type"] is not None:
        cleaned_updates["type"] = normalize_tenant_type(raw_updates["type"])

    if "price" in raw_updates and raw_updates["price"] is not None:
        cleaned_updates["price"] = float(raw_updates["price"])

    if "curfew" in raw_updates and raw_updates["curfew"] is not None:
        cleaned_updates["curfew"] = normalize_curfew_text(raw_updates["curfew"])

    if "contact" in raw_updates and raw_updates["contact"] is not None:
        cleaned_updates["contact"] = str(raw_updates["contact"]).strip()

    if "amenities" in raw_updates and raw_updates["amenities"] is not None:
        cleaned_amens = normalize_amenity_list(raw_updates["amenities"])
        cleaned_updates["amenities"] = cleaned_amens
        cleaned_updates["_amenities_set"] = set(cleaned_amens)

    if "ratings" in raw_updates and raw_updates["ratings"] is not None:
        cleaned_updates["ratings"] = max(0.0, min(5.0, float(raw_updates["ratings"])))


    if raw_updates.get("image"):
        cleaned_updates["image"] = raw_updates["image"].strip();

    updated = bhaus_list.update(bhaus_id, cleaned_updates)
    if not updated:
        raise HTTPException(status_code=404, detail="Boarding house not found")
    return _to_public_record(updated)


@app.delete("/bhaus/{bhaus_id}", status_code=204)
def delete_bhaus(bhaus_id: int):
    deleted = bhaus_list.delete(bhaus_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Boarding house not found")


app.mount("/", StaticFiles(directory=str(BASE_DIR), html=True), name="site")