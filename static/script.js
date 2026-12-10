const NAME = 0, LOCATION = 1, ADDRESS = 2, DISTANCE = 3, GENDER = 4,
    RENT = 5, WIFI = 6, NO_CURFEW = 7, VISITORS = 8, AIRCON = 9,
    RATING = 10, LAT = 11, LNG = 12, DESC = 13;

let bhTable = [
    ["Mom's Abode", "Tibanga", "Permites Compound, Tibanga, San Miguel", 0.4, "Female", 2500, true, true, false, true, 5.0, 8.23774, 124.24587, "Boarding house in Tibanga, a short walk from campus."],
    ["JR Boys Boarding House", "West Bend St", "0004 West Bend St", 0.3, "Male", 2500, true, true, false, true, 4.1, 8.23969, 124.24584, "Boys' boarding house. 10PM curfew, short walk from campus"],
    ["T&D Dormitory", "Purok 17", "4 Purok 17", 0.3, "Male", 3000, true, true, false, true, 5.0, 8.23869, 124.24147, "Dorm in the Tibanga area for students and young professionals."],
    ["Mysti Haven Boarders", "Tibanga", "Purok 2A, Tibanga", 0.4, "Female", 2000, true, false, false, false, 5.0, 8.24440, 124.24238, "Boarding house in Purok 2A, Tibanga."],
    ["Janulgue Boarding House", "Tibanga", "Purok 14, Canaway, Tibanga", 0.3, "Both", 2100, true, false, false, true, 4.9, 8.24178, 124.24085, "Boarding house in Canaway, Tibanga, peaceful"],
    ["Montejo Boarding House", "Near MSU-IIT", "Plus code 66VV+4VG", 0.3, "Both", 1800, true, true, false, false, 5.0, 8.24282, 124.24471, "Homestay-style boarding house very close to campus."],
    ["Gonzales-Deanon Boarding House D", "Atis St", "Atis St", 0.3, "Male", 2400, true, true, false, false, 4.3, 8.24266, 124.24552, "Boarding house where rene used to stay."],
    ["Shades of Gray Boarding House", "Purok 11-A", "Purok 11-A", 0.2, "Male", 2500, true, false, false, true, 5.0, 8.23864, 124.24263, "Boarding house. Call first to check room availability."],
    ["Amerah Dormitory", "San Miguel", "San Miguel (plus code 66RX+Q3C)", 0.5, "Female", 2500, true, true, false, false, 4.6, 8.24194, 124.24764, "Dorm within walking distance of campus."],
    ["Marilyn Dormitory", "Jose Ong St", "Purok 11, Jose Ong St", 1.1, "Female", 2500, true, false, false, false, 4.2, 8.23150, 124.23932, "Rene's uncle is staying here now."],
    ["St. Gerard Dormitory", "Purok 17", "Lot 1-E, Block 3, Purok 17", 0.2, "Both", 2500, true, true, false, true, 5.0, 8.24115, 124.24498, "Student dorm for yearner."],
    ["Goldy's Dormitory", "Santiago", "Purok 8B, Brgy. Santiago", 0.6, "Female", 2500, true, false, false, false, 5.0, 8.24564, 124.24421, "Dorm in Santiago, about a 10-minute walk from campus."],
    ["Espina's Cove Dormitory", "Pedro Permites Rd", "Pedro Permites Rd (plus code 66QW+524)", 0.4, "Male", 3000, true, true, false, true, 3.4, 8.23788, 124.24507, "Student dorm.Curfew at 9PM"],
    ["Dizon Dormitory", "Tibanga", "Caturay Drive, Tibanga (plus code 66QV+X4Q)", 0.1, "Male", 1500, true, true, false, false, 4.0, 8.23996, 124.24286, "Student dorm very close to campus."],
    ["Saada Ladies Dormitory", "Jamille Sheker Rd", "62 Jamille Sheker Rd", 0.8, "Female", 2000, true, false, false, false, 4.5, 8.23734, 124.24922, "Female-only dorm."],
];

const CAMPUS = [8.2407, 124.2432];
const map = L.map("map").setView(CAMPUS, 15);

const cartoLayer = L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
    attribution: "&copy; OpenStreetMap contributors &copy; CARTO",
    subdomains: "abcd",
    maxZoom: 19,
    crossOrigin: true
});

const osmLayer = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors",
    maxZoom: 19,
    crossOrigin: true
});

let tileErrors = 0;
cartoLayer.on("tileerror", function () {
    tileErrors++;
    if (tileErrors >= 3 && !map.hasLayer(osmLayer)) {
        map.removeLayer(cartoLayer);
        osmLayer.addTo(map);
    }
});

cartoLayer.addTo(map);

L.marker(CAMPUS).addTo(map).bindPopup("MSU-IIT");
L.circle(CAMPUS, { radius: 5000, color: "#2a7", fillOpacity: 0.05 }).addTo(map);
const markers = L.layerGroup().addTo(map);

map.on("click", function (e) {
    document.getElementById("a-lat").value = e.latlng.lat.toFixed(5);
    document.getElementById("a-lng").value = e.latlng.lng.toFixed(5);
});

function priceText(rent) {
    return rent > 0 ? "P" + rent : "Not yet added";
}

function showMap(rows) {
    markers.clearLayers();
    for (let i = 0; i < rows.length; i++) {
        if (rows[i][LAT] !== null && rows[i][LNG] !== null) {
            L.marker([rows[i][LAT], rows[i][LNG]])
                .addTo(markers)
                .bindPopup(rows[i][NAME] + "<br>" + priceText(rows[i][RENT]));
        }
    }
}

function filterRows() {
    const keyword = document.getElementById("search").value.toLowerCase();
    const maxDist = parseFloat(document.getElementById("max-distance").value) || 5;
    const needWifi = document.getElementById("f-wifi").checked;
    const needAircon = document.getElementById("f-aircon").checked;
    const needVisitors = document.getElementById("f-visitors").checked;

    const result = [];
    for (let i = 0; i < bhTable.length; i++) {
        const row = bhTable[i];
        const text = (row[NAME] + " " + row[LOCATION] + " " + row[ADDRESS]).toLowerCase();
        if (keyword !== "" && text.indexOf(keyword) === -1) continue;
        if (row[DISTANCE] > maxDist) continue;
        if (needWifi && !row[WIFI]) continue;
        if (needAircon && !row[AIRCON]) continue;
        if (needVisitors && !row[VISITORS]) continue;
        result.push(row);
    }
    return result;
}

function bubbleSort(rows, column, descending) {
    const a = rows.slice();
    for (let i = 0; i < a.length - 1; i++) {
        for (let j = 0; j < a.length - i - 1; j++) {
            const swap = descending ? a[j][column] < a[j + 1][column]
                : a[j][column] > a[j + 1][column];
            if (swap) {
                const temp = a[j];
                a[j] = a[j + 1];
                a[j + 1] = temp;
            }
        }
    }
    return a;
}

const yesNo = v => (v ? "Yes" : "No");

function showTable(rows) {
    const tbody = document.getElementById("bh-body");
    tbody.innerHTML = "";
    for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const tr = document.createElement("tr");
        const cells = [r[NAME], r[LOCATION], r[ADDRESS], r[DISTANCE], r[GENDER],
            priceText(r[RENT]), yesNo(r[WIFI]), yesNo(r[NO_CURFEW]),
            yesNo(r[VISITORS]), yesNo(r[AIRCON]), r[RATING], r[DESC]];
        for (let j = 0; j < cells.length; j++) {
            const td = document.createElement("td");
            td.textContent = cells[j];
            tr.appendChild(td);
        }
        const tdBtn = document.createElement("td");
        const btn = document.createElement("button");
        btn.textContent = "Delete";
        btn.onclick = function () { deleteBH(r); };
        tdBtn.appendChild(btn);
        tr.appendChild(tdBtn);
        tbody.appendChild(tr);
    }
    document.getElementById("empty-msg").hidden = rows.length > 0;
}

function render() {
    let rows = filterRows();
    const col = document.getElementById("sort-by").value;
    if (col !== "") {
        const desc = document.getElementById("sort-dir").value === "desc";
        rows = bubbleSort(rows, parseInt(col), desc);
    }
    showTable(rows);
    showMap(rows);
}

// ---------- INSERT / DELETE (UPDATE comes next) ----------
function deleteBH(row) {
    const index = bhTable.indexOf(row);
    if (index !== -1 && confirm("Delete " + row[NAME] + "?")) {
        bhTable.splice(index, 1);
        render();
    }
}

document.getElementById("add-form").addEventListener("submit", function (e) {
    e.preventDefault();
    const lat = document.getElementById("a-lat").value;
    const lng = document.getElementById("a-lng").value;
    bhTable.push([
        document.getElementById("a-name").value.trim(),
        document.getElementById("a-location").value.trim(),
        document.getElementById("a-address").value.trim(),
        parseFloat(document.getElementById("a-distance").value),
        document.getElementById("a-gender").value,
        parseInt(document.getElementById("a-rent").value),
        document.getElementById("a-wifi").checked,
        document.getElementById("a-curfew").checked,
        document.getElementById("a-visitors").checked,
        document.getElementById("a-aircon").checked,
        parseFloat(document.getElementById("a-rating").value),
        lat === "" ? null : parseFloat(lat),
        lng === "" ? null : parseFloat(lng),
        document.getElementById("a-desc").value.trim(),
    ]);
    this.reset();
    render();
});

["search", "sort-by", "sort-dir", "max-distance", "f-wifi", "f-aircon", "f-visitors"]
    .forEach(id => document.getElementById(id).addEventListener("input", render));

render();