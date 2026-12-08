#AI-assisted, not vibe-voded
from typing import Any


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
        condition = left[i][key] >= right[j][key] if reverse else left[i][key] <= right[j][key]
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
    max_distance: int | None = None,
    max_rent: int | None = None,
    gender: str | None = None,
    wifi: bool | None = None,
    visitors: bool | None = None,
    aircon: bool | None = None,
    min_rating: int | None = None,
) -> list[dict[str, Any]]:
    matches = []

    for item in items:
        if query and query.lower() not in item["name"].lower() and query.lower() not in item["location"].lower():
            continue
        if max_distance is not None and item["distance_from_school"] > max_distance:
            continue
        if max_rent is not None and item["rent"] > max_rent:
            continue
        if gender is not None and item["gender"] != gender:
            continue
        if wifi is not None and item["wifi"] != wifi:
            continue
        if visitors is not None and item["visitors"] != visitors:
            continue
        if aircon is not None and item["aircon"] != aircon:
            continue
        if min_rating is not None and item["ratings"] < min_rating:
            continue
        matches.append(item)

    return matches
