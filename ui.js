/* ui.js: FRONTEND ONLY
   Rendering, popups, buttons, form handling. No filtering, sorting or
   storage here; all data comes from BhausApi (api.js). Load api.js first. */

const ALLOWED_AMENITIES = ["Free Wi-Fi", "Water & Electricity", "Own Bathroom", "Kitchen", "Laundry Area"];
const DEFAULT_IMAGE = "images/maingate.jpg";
const FALLBACK_IMAGE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">' +
      '<rect width="600" height="400" fill="#ece3d0"/>' +
      '<path d="M300 130 210 205h26v65h56v-45h16v45h56v-65h26z" fill="#b9a98a"/>' +
      '<text x="300" y="320" text-anchor="middle" font-family="sans-serif" font-size="22" fill="#8a7a5e">No photo yet</text>' +
      "</svg>"
  );

/* ---------- Helpers ---------- */
const $ = (id) => document.getElementById(id);
const ESC_MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ESC_MAP[c]);
const TYPE_LABELS = { BOTH: "Male & Female", Female: "Female only", Male: "Male only" };
const typeLabel = (t) => TYPE_LABELS[t] || t;
const formatRating = (r) => (Number.isFinite(Number(r)) ? Number(r).toFixed(1) : "0.0");
const formatPrice = (p) => `₱${Number(p).toLocaleString()}`;
const extractPhone = (c) => (String(c).match(/\+?\d[\d\s-]{8,}\d/)?.[0] || "").replace(/[\s-]/g, "");

/* ---------- Elements ---------- */
const listingContainer = $("listing-container");
const resultsCount = $("results-count");
const searchInput = $("search-input");
const typeFilter = $("type-filter");
const priceFilter = $("price-filter");
const sortSelect = $("sort-select");
const amenityChips = $("amenity-chips");

const detailsModal = $("details-modal");
const modalBody = $("modal-body");
const formModal = $("form-modal");
const formTitle = $("form-modal-title");
const form = $("bhaus-form");
const saveBtn = $("save-bhaus-btn");
const confirmModal = $("confirm-modal");

const f = {
  id: $("bhaus-id"), name: $("bhaus-name"), location: $("bhaus-location"), type: $("bhaus-type"),
  price: $("bhaus-price"), curfew: $("bhaus-curfew"), ratings: $("bhaus-ratings"),
  contact: $("bhaus-contact"), image: $("bhaus-image"),
};
const amenityBoxes = [...document.querySelectorAll('input[name="amenities"]')];

/* ---------- State ---------- */
const selectedAmenities = new Set();
let listings = new Map(); // id -> record from the last server response
let pendingDeleteId = null;
let requestSeq = 0;

/* ---------- Small UI utilities ---------- */
const show = (el) => el.classList.remove("hidden");
const hide = (el) => el.classList.add("hidden");

function toast(message) {
  let el = $("toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "toast";
    el.setAttribute("role", "alert");
    el.style.cssText =
      "position:fixed;bottom:1.25rem;left:50%;transform:translateX(-50%);background:#a3141a;color:#fff;" +
      "padding:.7rem 1.1rem;border-radius:8px;z-index:100;font-size:.9rem;max-width:90vw;box-shadow:0 8px 20px rgba(0,0,0,.3)";
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (el.hidden = true), 4000);
}

const debounce = (fn, ms) => {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
};

/* ---------- Rendering ---------- */
function renderAmenityChips() {
  amenityChips.innerHTML = ALLOWED_AMENITIES.map(
    (a) => `<button type="button" class="chip" data-amenity="${esc(a)}" aria-pressed="false">${esc(a)}</button>`
  ).join("");
}

function cardTemplate(b) {
  const tags = b.amenities.length
    ? b.amenities.map((a) => `<span class="amenity-tag">${esc(a)}</span>`).join("")
    : `<span class="amenity-tag">No amenities listed</span>`;

  return `
    <article class="card" data-action="details" data-id="${b.id}">
      <div class="card-banner">
        <img src="${esc(b.image || DEFAULT_IMAGE)}" alt="${esc(b.name)}" class="card-img" loading="lazy">
        <span class="rating-badge">★ ${formatRating(b.ratings)}</span>
        <span class="badge">${esc(typeLabel(b.type))}</span>
      </div>
      <div class="card-body">
        <h3 class="card-title">${esc(b.name)}</h3>
        <p class="card-location">${esc(b.location)}</p>
        <p class="card-price">${formatPrice(b.price)} <span>/ month</span></p>
        <p class="card-meta">Curfew: ${esc(b.curfew)}</p>
        <div class="amenities-list">${tags}</div>
        <div class="card-footer">
          <div class="card-actions">
            <button type="button" class="btn-secondary btn-sm" data-action="edit" data-id="${b.id}">Edit</button>
            <button type="button" class="btn-danger btn-sm" data-action="delete" data-id="${b.id}">Delete</button>
          </div>
        </div>
      </div>
    </article>`;
}

function renderListings(list) {
  resultsCount.textContent = `Showing ${list.length} listing${list.length === 1 ? "" : "s"}`;
  listingContainer.innerHTML = list.length
    ? list.map(cardTemplate).join("")
    : `<div class="empty-state">
         <h3>No boarding houses match your filters</h3>
         <p>Try a higher maximum rent, remove an amenity, or clear the search.</p>
       </div>`;
}

function renderError(message) {
  resultsCount.textContent = "Could not load listings";
  listingContainer.innerHTML = `<div class="empty-state"><h3>Something went wrong</h3><p>${esc(message)}</p></div>`;
}

/* ---------- Load data (search + sort run in Python) ---------- */
async function refresh() {
  const seq = ++requestSeq; // ignore out-of-order responses while typing
  try {
    const list = await BhausApi.list({
      keyword: searchInput.value.trim(),
      type: typeFilter.value,
      maxPrice: parseFloat(priceFilter.value),
      amenities: [...selectedAmenities],
      sort: sortSelect.value,
    });
    if (seq !== requestSeq) return;
    listings = new Map(list.map((b) => [b.id, b]));
    renderListings(list);
  } catch (err) {
    if (seq === requestSeq) renderError(err.message);
  }
}
const refreshDebounced = debounce(refresh, 250);

function resetFilters() {
  searchInput.value = "";
  typeFilter.value = "all";
  priceFilter.value = "";
  sortSelect.value = "default";
  selectedAmenities.clear();
  amenityChips.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", "false"));
  refresh();
}

/* ---------- Details modal ---------- */
function openDetails(id) {
  const b = listings.get(id);
  if (!b) return;
  const phone = extractPhone(b.contact);

  modalBody.innerHTML = `
    <img class="modal-hero-img" src="${esc(b.image || DEFAULT_IMAGE)}" alt="${esc(b.name)}">
    <div class="modal-info">
      <span class="amenity-tag">${esc(typeLabel(b.type))}</span>
      <h2>${esc(b.name)}</h2>
      <p class="card-location">${esc(b.location)}</p>
      <p class="card-price">${formatPrice(b.price)} <span>/ month</span></p>
      <div class="modal-detail-group">
        <p><strong>Rating:</strong> ★ ${formatRating(b.ratings)} / 5</p>
        <p><strong>Curfew:</strong> ${esc(b.curfew)}</p>
        <p><strong>Amenities:</strong> ${esc(b.amenities.join(", ") || "None listed")}</p>
        <p><strong>Contact:</strong> ${esc(b.contact)}</p>
      </div>
      <div class="modal-actions">
        ${phone ? `<a class="btn-primary" href="tel:${esc(phone)}">Call now</a>` : ""}
        <button type="button" class="btn-secondary" data-action="edit" data-id="${b.id}">Edit</button>
        <button type="button" class="btn-danger" data-action="delete" data-id="${b.id}">Delete</button>
      </div>
    </div>`;
  show(detailsModal);
}

/* ---------- Add / Edit form ---------- */
const setAmenityBoxes = (list = []) => {
  const set = new Set(list);
  amenityBoxes.forEach((cb) => (cb.checked = set.has(cb.value)));
};

function openAddForm() {
  form.reset();
  f.id.value = "";
  setAmenityBoxes();
  f.image.value = DEFAULT_IMAGE;
  formTitle.textContent = "Add boarding house";
  saveBtn.textContent = "Save boarding house";
  show(formModal);
  f.name.focus();
}

function openEditForm(id) {
  const b = listings.get(id);
  if (!b) return;
  hide(detailsModal);
  f.id.value = b.id;
  f.name.value = b.name;
  f.location.value = b.location;
  f.type.value = b.type;
  f.price.value = b.price;
  f.curfew.value = b.curfew;
  f.ratings.value = b.ratings;
  f.contact.value = b.contact;
  f.image.value = b.image || DEFAULT_IMAGE;
  setAmenityBoxes(b.amenities);
  formTitle.textContent = "Edit boarding house";
  saveBtn.textContent = "Save changes";
  show(formModal);
  f.name.focus();
}

function closeForm() {
  hide(formModal);
  form.reset();
  setAmenityBoxes();
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const payload = {
    name: f.name.value.trim(),
    location: f.location.value.trim(),
    type: f.type.value,
    price: parseFloat(f.price.value),
    curfew: f.curfew.value.trim() || "None",
    ratings: Math.min(5, Math.max(0, parseFloat(f.ratings.value) || 0)),
    contact: f.contact.value.trim(),
    amenities: amenityBoxes.filter((cb) => cb.checked).map((cb) => cb.value),
    image: f.image.value.trim() || DEFAULT_IMAGE,
  };
  if (!payload.name || !payload.location || !(payload.price >= 0)) return;

  const id = f.id.value ? Number(f.id.value) : null;
  saveBtn.disabled = true;
  try {
    await (id === null ? BhausApi.create(payload) : BhausApi.update(id, payload));
    closeForm();
    await refresh();
  } catch (err) {
    toast(err.message);
  } finally {
    saveBtn.disabled = false;
  }
});

/* ---------- Delete (confirm dialog) ---------- */
function askDelete(id) {
  const b = listings.get(id);
  if (!b) return;
  pendingDeleteId = id;
  $("confirm-detail").textContent = `"${b.name}" in ${b.location} will be removed.`;
  hide(detailsModal);
  show(confirmModal);
}

function closeConfirm() {
  hide(confirmModal);
  pendingDeleteId = null;
}

$("confirm-delete-btn").addEventListener("click", async () => {
  if (pendingDeleteId === null) return;
  const id = pendingDeleteId;
  closeConfirm();
  try {
    await BhausApi.remove(id);
    await refresh();
  } catch (err) {
    toast(err.message);
  }
});
$("confirm-cancel-btn").addEventListener("click", closeConfirm);

/* ---------- Events ---------- */
// One listener for every card / modal button
const ACTIONS = { details: openDetails, edit: openEditForm, delete: askDelete };
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-action]");
  if (el) ACTIONS[el.dataset.action]?.(Number(el.dataset.id));
});

amenityChips.addEventListener("click", (e) => {
  const chip = e.target.closest(".chip");
  if (!chip) return;
  const a = chip.dataset.amenity;
  selectedAmenities.has(a) ? selectedAmenities.delete(a) : selectedAmenities.add(a);
  chip.setAttribute("aria-pressed", String(selectedAmenities.has(a)));
  refresh();
});

// Image error events don't bubble, so listen in the capture phase
document.addEventListener(
  "error",
  (e) => {
    const el = e.target;
    if (el.tagName === "IMG" && !el.dataset.failed) {
      el.dataset.failed = "1";
      el.src = FALLBACK_IMAGE;
    }
  },
  true
);

searchInput.addEventListener("input", refreshDebounced);
priceFilter.addEventListener("input", refreshDebounced);
typeFilter.addEventListener("change", refresh);
sortSelect.addEventListener("change", refresh);
$("reset-btn").addEventListener("click", resetFilters);

$("open-add-btn").addEventListener("click", openAddForm);
$("open-add-nav").addEventListener("click", openAddForm);
$("close-form-modal").addEventListener("click", closeForm);
$("cancel-form-btn").addEventListener("click", closeForm);
$("close-modal").addEventListener("click", () => hide(detailsModal));

[[formModal, closeForm], [detailsModal, () => hide(detailsModal)], [confirmModal, closeConfirm]].forEach(
  ([el, close]) => el.addEventListener("click", (e) => e.target === el && close())
);

document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  hide(detailsModal);
  closeForm();
  closeConfirm();
});

/* ---------- Start ---------- */
renderAmenityChips();
refresh();
