

class BoardingHouse {
    constructor(id, name, location, type, price, amenities, curfew, contact, ratings, image) {
        this.id = id;
        this.name = name;
        this.location = location;
        this.type = type;
        this.price = price;
        this.amenities = amenities;
        this.curfew = curfew;
        this.contact = contact;
        this.ratings = ratings;
        this.image = image;
    }
}

const ALLOWED_AMENITIES = ["Free Wi-Fi", "Water & Electricity", "Own Bathroom", "Kitchen", "Laundry Area"];
        const DEFAULT_IMAGE = "image/maingate.jpg";
        const STORAGE_KEY = "bhausFinderListings_v6";


        const FALLBACK_IMAGE =
        "data:image/svg+xml;utf8," +
encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">' +
            '<rect width="600" height="400" fill="#ece3d0"/>' +
            '<path d="M300 130 210 205h26v65h56v-45h16v45h56v-65h26z" fill="#b9a98a"/>' +
            '<text x="300" y="320" text-anchor="middle" font-family="sans-serif" font-size="22" fill="#8a7a5e">No photo yet</text>' +
            "</svg>"
);

const defaultBoardingHouses = [
        new BoardingHouse(1, "Greenview Student Residence", "Tibanga, 3 mins walk from Main Gate", "Female", 2500,
                                  ["Free Wi-Fi", "Water & Electricity"], "10:00 PM", "0917-555-0101 (Ate Maria)", 4.2, "src/silahis.jpg"),
  new BoardingHouse(2, "Santos Brothers Dormitory", "San Miguel Street, near the highway", "Male", 2000,
                            ["Free Wi-Fi", "Kitchen", "Laundry Area"], "11:00 PM", "0918-555-0142 (Kuya Jun)", 3.2, "src/silahis.jpg"),
  new BoardingHouse(3, "Sunrise Suites & Boarding", "Pala-o, near the IIT back gate", "BOTH", 4500,
                            ["Free Wi-Fi", "Own Bathroom", "Kitchen"], "None", "0920-555-0199 (Ms. Claire)", 4.6, "src/silahis.jpg"),
  new BoardingHouse(4, "Villa Esperanza Pad", "Poblacion, behind City Plaza", "Female", 3200,
                            ["Free Wi-Fi", "Water & Electricity", "Kitchen"], "10:30 PM", "0917-555-0188 (Nanay Rosa)", 3.9, "src/silahis.jpg"),
  new BoardingHouse(5, "Mahayahay Scholars' Lodge", "Mahayahay, 5 mins by jeep to campus", "Male", 1800,
                            ["Water & Electricity", "Laundry Area"], "10:00 PM", "0919-555-0123 (Kuya Ben)", 3.6, "src/silahis.jpg"),
  new BoardingHouse(6, "Hinaplanon Garden Rooms", "Hinaplanon, along the main road", "BOTH", 3800,
                            ["Free Wi-Fi", "Water & Electricity", "Own Bathroom", "Laundry Area"], "11:30 PM", "0921-555-0167 (Ate Lyn)", 4.4, "src/silahis.jpg"),
  new BoardingHouse(7, "Tubod Student Haven", "Tubod, near the public market", "Female", 2800,
                            ["Free Wi-Fi", "Kitchen", "Own Bathroom"], "9:30 PM", "0916-555-0155 (Mrs. Dela Cruz)", 4.0, "src/silahis.jpg"),
  new BoardingHouse(8, "Tibanga Budget Bunks", "Tibanga, 7 mins walk from Main Gate", "Male", 1500,
                            ["Water & Electricity"], "None", "0930-555-0178 (Kuya Rey)", 2.8, "src/silahis.jpg")
];

/* ---------- Helpers ---------- */
function normalizeType(type) {
    return type === "Co-ed" ? "BOTH" : type;
}

function typeLabel(type) {
  const t = normalizeType(type);
    return t === "BOTH" ? "Male & Female" : t === "Female" ? "Female only" : t === "Male" ? "Male only" : t;
}

function normalizeCurfew(curfew) {
    if (!curfew) return "None";
    return String(curfew).replace(/keycard\s*access/i, "").replace(/\(\s*\)/g, "").trim() || "None";
}

function normalizeAmenities(amenities = []) {
    if (!Array.isArray(amenities)) return [];
  const mapped = new Set();
    amenities.forEach((raw) => {
    const val = String(raw).trim().toLowerCase();
    if (val.includes("wi-fi") || val.includes("wifi")) mapped.add("Free Wi-Fi");
    else if (val.includes("water") || val.includes("electric")) mapped.add("Water & Electricity");
    else if (val.includes("bathroom") || /\bcr\b/.test(val)) mapped.add("Own Bathroom");
    else if (val.includes("kitchen") || val.includes("cooking")) mapped.add("Kitchen");
    else if (val.includes("laundry")) mapped.add("Laundry Area");
  });
    return ALLOWED_AMENITIES.filter((item) => mapped.has(item));
}

// Prevents broken layout / script injection from user-typed text
function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function formatRating(r) {
  const n = Number(r);
    return Number.isFinite(n) ? n.toFixed(1) : "0.0";
}

function extractPhone(contact) {
  const match = String(contact).match(/\+?\d[\d\s-]{8,}\d/);
    return match ? match[0].replace(/[\s-]/g, "") : "";
}

/* ---------- Data ---------- */
function loadInitialListings() {
    try {
    const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
      const parsed = JSON.parse(saved);
            if (Array.isArray(parsed)) {
                return parsed.map((i) =>
                        new BoardingHouse(i.id, i.name, i.location, normalizeType(i.type), i.price,
                                normalizeAmenities(i.amenities), normalizeCurfew(i.curfew), i.contact, i.ratings, i.image || DEFAULT_IMAGE)
                );
            }
        }
    } catch (err) {
        console.warn("Could not read saved listings:", err);
    }
    return [...defaultBoardingHouses];
}

let boardingHouses = loadInitialListings();

function saveListings() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(boardingHouses));
    } catch (err) {
        console.warn("Could not save listings:", err);
    }
}

function getNextId() {
    if (boardingHouses.length === 0) return 1;
    return Math.max(...boardingHouses.map((i) => Number(i.id) || 0)) + 1;
}

/* ---------- Elements ---------- */
const $ = (id) => document.getElementById(id);

const listingContainer = $("listing-container");
const resultsCount = $("results-count");
const searchInput = $("search-input");
const typeFilter = $("type-filter");
const priceFilter = $("price-filter");
const sortSelect = $("sort-select");
const resetBtn = $("reset-btn");
const amenityChips = $("amenity-chips");

const modal = $("details-modal");
const modalBody = $("modal-body");
const formModal = $("form-modal");
const formModalTitle = $("form-modal-title");
const bhausForm = $("bhaus-form");
const saveBhausBtn = $("save-bhaus-btn");
const confirmModal = $("confirm-modal");

const bhausIdInput = $("bhaus-id");
const bhausNameInput = $("bhaus-name");
const bhausLocationInput = $("bhaus-location");
const bhausTypeInput = $("bhaus-type");
const bhausPriceInput = $("bhaus-price");
const bhausCurfewInput = $("bhaus-curfew");
const bhausRatingsInput = $("bhaus-ratings");
const bhausContactInput = $("bhaus-contact");
const bhausImageInput = $("bhaus-image");
const amenityCheckboxes = Array.from(document.querySelectorAll('input[name="amenities"]'));

        const selectedAmenityFilters = new Set();
let pendingDeleteId = null;

/* ---------- Amenity filter chips ---------- */
function renderAmenityChips() {
    amenityChips.innerHTML = ALLOWED_AMENITIES.map(
            (a) => `<button type="button" class="chip" data-amenity="${esc(a)}" aria-pressed="false">${esc(a)}</button>`
  ).join("");
}

/* ---------- Rendering ---------- */
function cardTemplate(bhaus) {
  const amenities = bhaus.amenities.length
            ? bhaus.amenities.map((a) => `<span class="amenity-tag">${esc(a)}</span>`).join("")
    : `<span class="amenity-tag">No amenities listed</span>`;

    return `
    <article class="card">
            <div class="card-banner">
            <img src="${esc(bhaus.image || DEFAULT_IMAGE)}" alt="${esc(bhaus.name)}" class="card-img" loading="lazy">
            <span class="rating-badge">★ ${formatRating(bhaus.ratings)}</span>
            <span class="badge">${esc(typeLabel(bhaus.type))}</span>
            </div>
            <div class="card-body">
            <h3 class="card-title">${esc(bhaus.name)}</h3>
            <p class="card-location">${esc(bhaus.location)}</p>
            <p class="card-price">₱${Number(bhaus.price).toLocaleString()} <span>/ month</span></p>
            <p class="card-meta">Curfew: ${esc(normalizeCurfew(bhaus.curfew))}</p>
            <div class="amenities-list">${amenities}</div>
            <div class="card-footer">
            <button type="button" class="btn-primary" data-action="details" data-id="${bhaus.id}">View details</button>
            <div class="card-actions">
            <button type="button" class="btn-secondary btn-sm" data-action="edit" data-id="${bhaus.id}">Edit</button>
            <button type="button" class="btn-danger btn-sm" data-action="delete" data-id="${bhaus.id}">Delete</button>
            </div>
            </div>
            </div>
            </article>`;
}

function renderListings(list) {
    resultsCount.textContent = `Showing ${list.length} listing${list.length === 1 ? "" : "s"}`;

    if (list.length === 0) {
        listingContainer.innerHTML = `
      <div class="empty-state">
                <h3>No boarding houses match your filters</h3>
                <p>Try a higher maximum rent, remove an amenity, or clear the search.</p>
                </div>`;
        return;
    }
    listingContainer.innerHTML = list.map(cardTemplate).join("");
}

/* ---------- Filter + sort ---------- */
function filterListings() {
  const keyword = searchInput.value.toLowerCase().trim();
  const selectedType = typeFilter.value;
  const maxPrice = parseFloat(priceFilter.value);

  const filtered = boardingHouses.filter((bhaus) => {
    const matchesKeyword =
            bhaus.name.toLowerCase().includes(keyword) || bhaus.location.toLowerCase().includes(keyword);
    const matchesType = selectedType === "all" || normalizeType(bhaus.type) === selectedType;
    const matchesPrice = isNaN(maxPrice) || Number(bhaus.price) <= maxPrice;
    const matchesAmenities = [...selectedAmenityFilters].every((a) => bhaus.amenities.includes(a));
    return matchesKeyword && matchesType && matchesPrice && matchesAmenities;
  });

    switch (sortSelect.value) {
        case "price-asc": filtered.sort((a, b) => a.price - b.price); break;
        case "price-desc": filtered.sort((a, b) => b.price - a.price); break;
        case "rating-desc": filtered.sort((a, b) => b.ratings - a.ratings); break;
        default: filtered.sort((a, b) => b.id - a.id);
    }

    renderListings(filtered);
}

function resetFilters() {
    searchInput.value = "";
    typeFilter.value = "all";
    priceFilter.value = "";
    sortSelect.value = "default";
    selectedAmenityFilters.clear();
    amenityChips.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", "false"));
    filterListings();
}

/* ---------- Details modal ---------- */
function openDetails(id) {
  const bhaus = boardingHouses.find((i) => i.id === id);
    if (!bhaus) return;

  const phone = extractPhone(bhaus.contact);
  const amenitiesText = bhaus.amenities.length ? bhaus.amenities.join(", ") : "None listed";

    modalBody.innerHTML = `
    <img class="modal-hero-img" src="${esc(bhaus.image || DEFAULT_IMAGE)}" alt="${esc(bhaus.name)}">
            <div class="modal-info">
            <span class="amenity-tag">${esc(typeLabel(bhaus.type))}</span>
            <h2>${esc(bhaus.name)}</h2>
            <p class="card-location">${esc(bhaus.location)}</p>
            <p class="card-price">₱${Number(bhaus.price).toLocaleString()} <span>/ month</span></p>

            <div class="modal-detail-group">
            <p><strong>Rating:</strong> ★ ${formatRating(bhaus.ratings)} / 5</p>
            <p><strong>Curfew:</strong> ${esc(normalizeCurfew(bhaus.curfew))}</p>
            <p><strong>Amenities:</strong> ${esc(amenitiesText)}</p>
            <p><strong>Contact:</strong> ${esc(bhaus.contact)}</p>
            </div>

            <div class="modal-actions">
            ${phone ? `<a class="btn-primary" href="tel:${esc(phone)}">Call now</a>` : ""}
        <button type="button" class="btn-secondary" data-action="edit" data-id="${bhaus.id}">Edit</button>
            <button type="button" class="btn-danger" data-action="delete" data-id="${bhaus.id}">Delete</button>
            </div>
            </div>`;

    modal.classList.remove("hidden");
}

function closeDetails() {
    modal.classList.add("hidden");
}

/* ---------- Add / Edit ---------- */
function setAmenitiesFormValues(amenities = []) {
  const set = new Set(normalizeAmenities(amenities));
    amenityCheckboxes.forEach((cb) => (cb.checked = set.has(cb.value)));
}

function getSelectedAmenities() {
    return amenityCheckboxes.filter((cb) => cb.checked).map((cb) => cb.value);
}

function openAddForm() {
    bhausForm.reset();
    bhausIdInput.value = "";
    setAmenitiesFormValues([]);
    bhausImageInput.value = DEFAULT_IMAGE;
    formModalTitle.textContent = "Add boarding house";
    saveBhausBtn.textContent = "Save boarding house";
    formModal.classList.remove("hidden");
    bhausNameInput.focus();
}

function openEditForm(id) {
  const bhaus = boardingHouses.find((i) => i.id === id);
    if (!bhaus) return;

    closeDetails();
    bhausIdInput.value = bhaus.id;
    bhausNameInput.value = bhaus.name;
    bhausLocationInput.value = bhaus.location;
    bhausTypeInput.value = normalizeType(bhaus.type);
    bhausPriceInput.value = bhaus.price;
    bhausCurfewInput.value = normalizeCurfew(bhaus.curfew);
    bhausRatingsInput.value = bhaus.ratings;
    bhausContactInput.value = bhaus.contact;
    setAmenitiesFormValues(bhaus.amenities);
    bhausImageInput.value = bhaus.image || DEFAULT_IMAGE;

    formModalTitle.textContent = "Edit boarding house";
    saveBhausBtn.textContent = "Save changes";
    formModal.classList.remove("hidden");
    bhausNameInput.focus();
}

function closeFormModal() {
    formModal.classList.add("hidden");
    bhausForm.reset();
    setAmenitiesFormValues([]);
}

bhausForm.addEventListener("submit", (event) => {
        event.preventDefault();

  const existingId = bhausIdInput.value ? Number(bhausIdInput.value) : null;
        const name = bhausNameInput.value.trim();
  const location = bhausLocationInput.value.trim();
  const type = normalizeType(bhausTypeInput.value);
  const price = parseFloat(bhausPriceInput.value);
  const curfew = normalizeCurfew(bhausCurfewInput.value);
  const ratings = Math.min(5, Math.max(0, parseFloat(bhausRatingsInput.value) || 0));
        const contact = bhausContactInput.value.trim();
  const amenities = getSelectedAmenities();
  const image = bhausImageInput.value.trim() || DEFAULT_IMAGE;

  if (!name || !location || isNaN(price) || price < 0) return;

        if (existingId !== null) {
        const index = boardingHouses.findIndex((i) => i.id === existingId);
        if (index !== -1) {
boardingHouses[index] = new BoardingHouse(existingId, name, location, type, price, amenities, curfew, contact, ratings, image);
    }
            } else {
            boardingHouses.push(new BoardingHouse(getNextId(), name, location, type, price, amenities, curfew, contact, ratings, image));
        }

saveListings();
closeFormModal();
filterListings();
});

/* ---------- Delete (custom confirm dialog) ---------- */
function askDelete(id) {
  const bhaus = boardingHouses.find((i) => i.id === id);
    if (!bhaus) return;
    pendingDeleteId = id;
    $("confirm-detail").textContent = `"${bhaus.name}" in ${bhaus.location} will be removed.`;
    closeDetails();
    confirmModal.classList.remove("hidden");
}

function closeConfirm() {
    confirmModal.classList.add("hidden");
    pendingDeleteId = null;
}

$("confirm-delete-btn").addEventListener("click", () => {
        if (pendingDeleteId === null) return;
boardingHouses = boardingHouses.filter((i) => i.id !== pendingDeleteId);
saveListings();
closeConfirm();
filterListings();
});
$("confirm-cancel-btn").addEventListener("click", closeConfirm);

/* ---------- Events ---------- */
// One listener handles every card/modal button
document.addEventListener("click", (event) => {
        const btn = event.target.closest("[data-action]");
  if (!btn) return;
        const id = Number(btn.dataset.id);
  if (btn.dataset.action === "details") openDetails(id);
  if (btn.dataset.action === "edit") openEditForm(id);
  if (btn.dataset.action === "delete") askDelete(id);
});

        amenityChips.addEventListener("click", (event) => {
        const chip = event.target.closest(".chip");
  if (!chip) return;
        const a = chip.dataset.amenity;
  if (selectedAmenityFilters.has(a)) selectedAmenityFilters.delete(a);
  else selectedAmenityFilters.add(a);
  chip.setAttribute("aria-pressed", String(selectedAmenityFilters.has(a)));
filterListings();
});

// Swap in a placeholder when any image fails to load (error events don't bubble, so use capture)
        document.addEventListener(
  "error",
          (event) => {
        const el = event.target;
    if (el.tagName === "IMG" && el.src !== FALLBACK_IMAGE && !el.dataset.failed) {
el.dataset.failed = "1";
el.src = FALLBACK_IMAGE;
    }
            },
            true
            );

            searchInput.addEventListener("input", filterListings);
typeFilter.addEventListener("change", filterListings);
priceFilter.addEventListener("input", filterListings);
sortSelect.addEventListener("change", filterListings);
resetBtn.addEventListener("click", resetFilters);

$("open-add-btn").addEventListener("click", openAddForm);
$("open-add-nav").addEventListener("click", openAddForm);
$("close-form-modal").addEventListener("click", closeFormModal);
$("cancel-form-btn").addEventListener("click", closeFormModal);
$("close-modal").addEventListener("click", closeDetails);

[[formModal, closeFormModal], [modal, closeDetails], [confirmModal, closeConfirm]].forEach(([el, close]) =>
        el.addEventListener("click", (event) => {
        if (event.target === el) close();
  })
          );

          document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
closeDetails();
closeFormModal();
closeConfirm();
  }
          });

/* ---------- Start ---------- */
renderAmenityChips();
filterListings();
