# AI-assisted, not vibe-coded
# Data structure: singly linked list
# Algorithms: linear search (searching/filtering), merge sort (sorting)


class Node:
    def __init__(self, data):
        self.data = data   # one boarding house (dictionary)
        self.next = None   # pointer to the next node


class BhausLinkedList:
    def __init__(self):
        self.head = None
        self.next_id = 1

    def insert(self, data):  # O(n): add at the end
        record = {"id": self.next_id, **data}
        self.next_id += 1
        new_node = Node(record)
        if self.head is None:
            self.head = new_node
        else:
            current = self.head
            while current.next is not None:
                current = current.next
            current.next = new_node
        return record

    def to_list(self):  # O(n): traverse the list
        items = []
        current = self.head
        while current is not None:
            items.append(current.data)
            current = current.next
        return items

    def update(self, bhaus_id, changes):  # O(n): find, then overwrite
        current = self.head
        while current is not None:
            if current.data["id"] == bhaus_id:
                current.data.update(changes)
                return current.data
            current = current.next
        return None

    def delete(self, bhaus_id):  # O(n): find, then unlink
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


def linear_search(items, query="", max_price=None, bh_type="", amenities=()):  # O(n)
    matches = []
    query = query.strip().lower()
    for item in items:
        if query and query not in item["name"].lower() and query not in item["location"].lower():
            continue
        if bh_type and item["type"] != bh_type:
            continue
        if max_price is not None and item["price"] > max_price:
            continue
        if not all(a in item["amenities"] for a in amenities):
            continue
        matches.append(item)
    return matches


def merge_sort(items, key, reverse=False):  # O(n log n): divide
    if len(items) <= 1:
        return items
    mid = len(items) // 2
    left = merge_sort(items[:mid], key, reverse)
    right = merge_sort(items[mid:], key, reverse)
    return merge(left, right, key, reverse)


def merge(left, right, key, reverse):  # O(n): combine two sorted halves
    result = []
    i = j = 0
    while i < len(left) and j < len(right):
        a, b = left[i][key], right[j][key]
        if (a >= b) if reverse else (a <= b):
            result.append(left[i])
            i += 1
        else:
            result.append(right[j])
            j += 1
    result.extend(left[i:])
    result.extend(right[j:])
    return result
