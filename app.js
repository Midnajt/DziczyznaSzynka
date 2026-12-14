const BASE_KG = 3;
const STORAGE_KEY = "lesna-kuchnia-szynka-z-dzika";
const HTML_FIELDS = new Set(["pieceSentence", "sleeveLead"]);

const slider = document.querySelector("#waga");
const boxes = [...document.querySelectorAll(".item input")];
const progressText = document.querySelector("#postep");
const progressBar = document.querySelector("#progress-bar");

function formatNum(n) {
  const rounded = Math.round((n + Number.EPSILON) * 100) / 100;
  return rounded.toFixed(2).replace(/\.?0+$/, "").replace(".", ",");
}

function pluralPL(n, one, few, many) {
  if (Math.abs(n - Math.round(n)) > 0.001) return few;
  const i = Math.abs(Math.round(n));
  if (i === 1) return one;
  const mod10 = i % 10;
  const mod100 = i % 100;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

function wholePieces(n) {
  const nearest = Math.round(n);
  if (Math.abs(n - nearest) < 0.001) return Math.max(0, nearest);
  return Math.max(0, Math.ceil(n));
}

function formatCount(n) {
  return `${wholePieces(n)}\u00a0szt.`;
}

function formatRange(lo, hi) {
  const a = wholePieces(lo);
  const b = Math.max(a, wholePieces(hi));
  const body = a === b ? String(a) : `${a}–${b}`;
  return `${body}\u00a0szt.`;
}

function formatMl(ml) {
  const rounded = Math.round(ml * 10) / 10;
  const whole = Math.abs(rounded - Math.round(rounded)) < 0.001;
  const asInt = Math.round(rounded);
  if (whole && asInt >= 1000 && asInt % 100 === 0) {
    return `${formatNum(asInt / 1000)}\u00a0l`;
  }
  if (whole) return `${asInt}\u00a0ml`;
  return `${formatNum(rounded)}\u00a0ml`;
}

function formatSpoon(amount, kind) {
  const forms = kind === "tbsp"
    ? ["łyżka", "łyżki", "łyżek"]
    : ["łyżeczka", "łyżeczki", "łyżeczek"];
  return `${formatNum(amount)}\u00a0${pluralPL(amount, forms[0], forms[1], forms[2])}`;
}

function clampWeight(n) {
  if (!Number.isFinite(n)) return BASE_KG;
  const stepped = Math.round(n * 10) / 10;
  return Math.min(6, Math.max(0.5, stepped));
}

function recipeFor(kg) {
  const factor = kg / BASE_KG;
  const sleeves = Math.max(1, Math.round(kg / 1.5));
  const brineMl = Math.round(4000 * factor);
  const brothMl = Math.round(200 * factor);
  const pieceKg = kg / sleeves;
  const pieceText = `${formatNum(pieceKg)}\u00a0kg`;
  const word = pluralPL(sleeves, "kawałek", "kawałki", "kawałków");
  const garlicRub = wholePieces(6 * factor);
  const garlicBrineLo = wholePieces(6 * factor);
  const garlicBrineHi = wholePieces(8 * factor);
  const garlicVegLo = wholePieces(6 * factor);
  const garlicVegHi = wholePieces(8 * factor);
  const perSleeveMl = brothMl / sleeves;

  return {
    weight: `${formatNum(kg)}\u00a0kg`,
    portions: formatPortions(10 * factor, 12 * factor),
    onion: formatCount(3 * factor),
    carrot: formatCount(4 * factor),
    celeriac: formatCount(1 * factor),
    pear: formatCount(3 * factor),
    brine: formatMl(brineMl),
    bay: formatRange(8 * factor, 10 * factor),
    allspice: formatRange(15 * factor, 20 * factor),
    peppercorn: formatRange(20 * factor, 25 * factor),
    oil: formatSpoon(4 * factor, "tbsp"),
    marjoram: formatSpoon(3 * factor, "tsp"),
    groundPepper: formatSpoon(2 * factor, "tsp"),
    juniper: formatRange(10 * factor, 12 * factor),
    thyme: formatSpoon(1 * factor, "tsp"),
    broth: formatMl(brothMl),
    sleeves: formatCount(sleeves),
    garlic: formatRange(
      garlicBrineLo + garlicRub + garlicVegLo,
      garlicBrineHi + garlicRub + garlicVegHi
    ),
    garlicBrine: formatRange(garlicBrineLo, garlicBrineHi),
    garlicRub: formatCount(garlicRub),
    garlicVeg: formatRange(garlicVegLo, garlicVegHi),
    pieceSentence: sleeves === 1
      ? `Zostaw mięso w jednym kawałku (około <strong>${pieceText}</strong>).`
      : `Podziel mięso na <strong>${sleeves}</strong> ${word} po około <strong>${pieceText}</strong>.`,
    sleeveLead: `Liczba rękawów: <strong>${sleeves}</strong>.`,
    placeMeat: sleeves === 1
      ? "Na warzywach połóż szynkę."
      : "Na warzywach połóż po jednym kawałku szynki.",
    perSleeve: sleeves === 1 ? formatMl(perSleeveMl) : `${formatMl(perSleeveMl)} na rękaw`,
  };
}

function formatPortions(lo, hi) {
  const a = Math.max(1, Math.round(lo));
  const b = Math.max(a, Math.round(hi));
  return a === b ? String(a) : `${a}–${b}`;
}

function applyRecipe(kg) {
  const recipe = recipeFor(kg);
  document.querySelectorAll("[data-out]").forEach((el) => {
    const value = recipe[el.dataset.out];
    if (value == null) return;
    if (HTML_FIELDS.has(el.dataset.out)) el.innerHTML = value;
    else el.textContent = value;
  });
  const pct = ((kg - 0.5) / (6 - 0.5)) * 100;
  slider.style.setProperty("--p", `${pct}%`);
  slider.value = String(kg);
  slider.setAttribute("aria-valuetext", recipe.weight.replace("\u00a0", " "));
}

function checkedMap() {
  return Object.fromEntries(boxes.map((box) => [box.value, box.checked]));
}

function updateProgress() {
  const bought = boxes.filter((box) => box.checked).length;
  progressText.textContent = `${bought} z ${boxes.length} kupionych`;
  progressBar.style.width = `${(bought / boxes.length) * 100}%`;
}

function save(weight) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      weight,
      checked: checkedMap(),
    }));
  } catch {
    /* storage can be unavailable in private modes */
  }
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { weight: BASE_KG, checked: {} };
    const data = JSON.parse(raw);
    return {
      weight: clampWeight(Number(data.weight)),
      checked: data.checked && typeof data.checked === "object" ? data.checked : {},
    };
  } catch {
    return { weight: BASE_KG, checked: {} };
  }
}

const state = load();
boxes.forEach((box) => {
  box.checked = Boolean(state.checked[box.value]);
});
applyRecipe(state.weight);
updateProgress();

slider.addEventListener("input", () => {
  const weight = clampWeight(Number(slider.value));
  applyRecipe(weight);
  save(weight);
});

boxes.forEach((box) => {
  box.addEventListener("change", () => {
    updateProgress();
    save(clampWeight(Number(slider.value)));
  });
});

document.querySelector("#clear").addEventListener("click", () => {
  boxes.forEach((box) => {
    box.checked = false;
  });
  updateProgress();
  save(clampWeight(Number(slider.value)));
});
