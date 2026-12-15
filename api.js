/* api.js: BACKEND CONNECTOR
   The only file that talks to FastAPI (main.py -> dsa.py).
   Searching, sorting and storage all happen in Python (linear_search,
   merge_sort, BhausLinkedList). This file only sends requests. */

const API_BASE = "http://127.0.0.1:8000";

// Maps the dropdown values in index.html to the backend's sort_by / order params
const SORT_PARAMS = {
  default:       { sort_by: "id",      order: "desc" }, // newest added first
  "price-asc":   { sort_by: "price",   order: "asc" },
  "price-desc":  { sort_by: "price",   order: "desc" },
  "rating-desc": { sort_by: "ratings", order: "desc" },
};

async function request(path, { method = "GET", body } = {}) {
  let res;
  try {
    res = await fetch(API_BASE + path, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Cannot reach the server. Is Uvicorn running?");
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const d = err.detail;
    throw new Error(
      typeof d === "string" ? d
      : Array.isArray(d) ? d.map((e) => e.msg).join(", ")
      : `Request failed (${res.status})`
    );
  }
  return res.status === 204 ? null : res.json();
}

const BhausApi = Object.freeze({
  /** GET /bhaus: runs linear_search, then merge_sort, on the server */
  list({ keyword = "", type = "all", maxPrice = NaN, amenities = [], sort = "default" } = {}) {
    const params = new URLSearchParams(SORT_PARAMS[sort] || SORT_PARAMS.default);
    if (keyword) params.set("q", keyword);
    if (type && type !== "all") params.set("type", type);
    if (Number.isFinite(maxPrice)) params.set("max_price", maxPrice);
    if (amenities.length) params.set("amenities", amenities.join(","));
    return request(`/bhaus?${params}`);
  },

  /** POST /bhaus: BhausLinkedList.insert */
  create: (data) => request("/bhaus", { method: "POST", body: data }),

  /** PATCH /bhaus/{id}: BhausLinkedList.update */
  update: (id, data) => request(`/bhaus/${id}`, { method: "PATCH", body: data }),

  /** DELETE /bhaus/{id}: BhausLinkedList.delete */
  remove: (id) => request(`/bhaus/${id}`, { method: "DELETE" }),
});
