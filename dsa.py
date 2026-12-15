#AI-assisted, not vibe-voded
from typing import Any

ALLOWED_AMENITIES = [
    "Free Wi-Fi",
    "Water & Electricity",
    "Own Bathroom",
    "Kitchen",
    "Laundry Area",
]

_ALLOWED_AMENITY_SET = set(ALLOWED_AMENITIES)


def normalize_tenant_type(bh_type: str | None) -> str:
    if not bh_type:
        return "BOTH"
    cleaned = str(bh_type).strip()
    lower = cleaned.lower()
    if lower in {"co-ed", "coed", "mixed", "male & female", "both"}:
        return "BOTH"
    if lower in {"female", "female only"}:
        return "Female"
    if lower in {"male", "male only"}:
        return "Male"
    return cleaned


def normalize_curfew_text(curfew: str | None) -> str:
    if not curfew:
        return "None"
    cleaned = (
        str(curfew)
        .replace("keycard access", "")
        .replace("Keycard access", "")
        .replace("()", "")
        .strip()
    )
    return cleaned or "None"


def normalize_amenity_list(amenities: Any) -> list[str]:
    if not isinstance(amenities, list):
        return []
    mapped: set[str] = set()
    for raw in amenities:
        val = str(raw).strip().lower()
        if "wi-fi" in val or "wifi" in val:
            mapped.add("Free Wi-Fi")
        elif "water" in val or "electric" in val:
            mapped.add("Water & Electricity")
        elif "bathroom" in val or "cr" in val.split():
            mapped.add("Own Bathroom")
        elif "kitchen" in val or "cooking" in val:
            mapped.add("Kitchen")
        elif "laundry" in val:
            mapped.add("Laundry Area")
    return [item for item in ALLOWED_AMENITIES if item in mapped]


class Node:
    def __init__(self, data: dict[str, Any]):
        self.data = data
        self.next: Node | None = None


class BhausLinkedList:
    def __init__(self):
        self.head: Node | None = None
        self._next_id = 1

    def insert(self, bhaus_data: dict[str, Any]) -> dict[str, Any]:
        record = {"id": self._next_id, **bhaus_data}
        self._next_id += 1
        new_node = Node(record)

        if self.head is None:
            self.head = new_node
        else:
            current = self.head
            while current.next is not None:
                current = current.next
            current.next = new_node

        return record

    def to_list(self) -> list[dict[str, Any]]:
        items = []
        current = self.head
        while current is not None:
            items.append(current.data)
            current = current.next
        return items

    def get_by_id(self, bhaus_id: int) -> dict[str, Any] | None:
        current = self.head
        while current is not None:
            if current.data["id"] == bhaus_id:
                return current.data
            current = current.next
        return None

    def update(self, bhaus_id: int, updates: dict[str, Any]) -> dict[str, Any] | None:
        current = self.head
        while current is not None:
            if current.data["id"] == bhaus_id:
                for key, value in updates.items():
                    if value is not None:
                        current.data[key] = value
                return current.data
            current = current.next
        return None

    def delete(self, bhaus_id: int) -> bool:
        current = self.head
        prev = None

        while current is not None:
            if current.data["id"] == bhaus_id:
                if prev is None:
                    self.head = current.next
                else:
                    prev.next = current.next
                return True
            prev = current
            current = current.next

        return False


def merge_sort(items: list[dict[str, Any]], key: str, reverse: bool = False) -> list[dict[str, Any]]:
    if len(items) <= 1:
        return items

    mid = len(items) // 2
    left = merge_sort(items[:mid], key, reverse)
    right = merge_sort(items[mid:], key, reverse)

    return _merge(left, right, key, reverse)


def _merge(
    left: list[dict[str, Any]],
    right: list[dict[str, Any]],
    key: str,
    reverse: bool,
) -> list[dict[str, Any]]:
    sorted_list = []
    i = j = 0

    while i < len(left) and j < len(right):
        left_val = left[i].get(key, 0)
        right_val = right[j].get(key, 0)
        condition = left_val >= right_val if reverse else left_val <= right_val
        if condition:
            sorted_list.append(left[i])
            i += 1
        else:
            sorted_list.append(right[j])
            j += 1

    sorted_list.extend(left[i:])
    sorted_list.extend(right[j:])
    return sorted_list


def linear_search(
    items: list[dict[str, Any]],
    query: str | None = None,
    max_price: float | None = None,
    bh_type: str | None = None,
    amenities: list[str] | None = None,
    min_rating: float | None = None,
) -> list[dict[str, Any]]:
    matches = []
    q_clean = (query or "").strip().lower()
    target_type = (
        normalize_tenant_type(bh_type)
        if bh_type and bh_type.strip().lower() not in {"", "all"}
        else None
    )
    req_amenities = [a for a in normalize_amenity_list(amenities) if a in _ALLOWED_AMENITY_SET] if amenities else []

    for item in items:
        name_lower = item.get("_name_lower") or str(item.get("name", "")).lower()
        loc_lower = item.get("_location_lower") or str(item.get("location", "")).lower()
        if q_clean and q_clean not in name_lower and q_clean not in loc_lower:
            continue

        if target_type is not None and item.get("type", "BOTH") != target_type:
            continue

        if max_price is not None and item.get("price", 0.0) > max_price:
            continue

        if min_rating is not None and item.get("ratings", 0.0) < min_rating:
            continue

        if req_amenities:
            item_amens = item.get("_amenities_set")
            if item_amens is None:
                item_amens = set(item.get("amenities", []))
            if not all(req in item_amens for req in req_amenities):
                continue

        matches.append(item)

    return matches
