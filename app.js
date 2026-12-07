// Варіант 17: Землетруси (USGS)
// Запит: https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson

const FEED_URL = "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson";
const STORAGE_KEY = "fav_eq_17";

const form = document.getElementById("search-form");
const input = document.getElementById("q");
const btn = form.querySelector("button");
const statusEl = document.getElementById("status");
const retryBtn = document.getElementById("retry-btn");
const resultsEl = document.getElementById("results");
const savedEl = document.getElementById("saved");

let items = [];
let favs = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

const saveFavs = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(favs));
const formatDate = (ms) => (typeof ms === "number" && !Number.isNaN(ms) ? new Date(ms).toLocaleString("uk-UA") : "Невідомо");
const setStatus = (text, retry = false) => {
  statusEl.textContent = text;
  retryBtn.hidden = !retry;
};

function createEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function toggleFav(eq, remove) {
  favs = remove
    ? favs.filter((x) => x.id !== eq.id)
    : favs.some((x) => x.id === eq.id) ? favs : [...favs, eq];
  saveFavs();
  renderAll();
}

function makeCard(eq, isSaved) {
  const card = createEl("article", "card");
  const action = createEl("button", isSaved ? "btn-remove" : "", isSaved ? "Прибрати" : "В улюблене");
  action.type = "button";

  if (!isSaved) {
    const exists = favs.some((x) => x.id === eq.id);
    if (exists) {
      action.textContent = "В улюбленому";
      action.disabled = true;
    }
  }

  action.onclick = () => toggleFav(eq, isSaved);
  card.append(
    createEl("h3", "card-place", eq.place),
    createEl("p", "card-meta", `Магнітуда: ${eq.mag}`),
    createEl("p", "card-meta", `Час: ${eq.time}`),
    action
  );
  return card;
}

function getFiltered() {
  const q = decodeURIComponent(encodeURIComponent(input.value.trim())).toLowerCase();
  return q ? items.filter((eq) => eq.place.toLowerCase().includes(q)) : items;
}

function renderResults(list) {
  resultsEl.textContent = "";
  if (!list.length) return setStatus("Нічого не знайдено");
  setStatus(`Знайдено: ${list.length}`);
  resultsEl.append(...list.map((eq) => makeCard(eq, false)));
}

function renderSaved() {
  savedEl.textContent = "";
  if (!favs.length) {
    savedEl.append(createEl("p", "empty-hint", "Поки порожньо"));
    return;
  }
  savedEl.append(...favs.map((eq) => makeCard(eq, true)));
}

function renderAll() {
  renderSaved();
  renderResults(getFiltered());
}

function loadFeed() {
  btn.disabled = true;
  setStatus("Шукаю...");

  return fetch(FEED_URL)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then((data) => {
      items = (data.features || []).map((f) => ({
        id: String(f.id),
        place: f.properties?.place || "Невідоме місце",
        mag: typeof f.properties?.mag === "number" ? f.properties.mag : "—",
        time: formatDate(f.properties?.time)
      }));
      renderResults(getFiltered());
    })
    .catch(() => {
      resultsEl.textContent = "";
      setStatus("Не вдалося завантажити", true);
    })
    .finally(() => {
      btn.disabled = false;
    });
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  loadFeed();
});
retryBtn.addEventListener("click", loadFeed);

renderSaved();
loadFeed();