// ================= STATE =================
let allKanji = [];
let currentFilter = "all";
let searchText = "";
let selectedKanji = null;
let studiedKanji = [];
let userLoggedIn = false;
let savingProgress = false;

// ================= ELEMENTS =================
const kanjiListElement = document.getElementById("kanji-list");
const searchInput = document.getElementById("kanji-search");
const statusElement = document.getElementById("kanji-status");
const emptyState = document.getElementById("empty-state");
const studiedSummary = document.getElementById("studied-summary");
const filterButtons = document.querySelectorAll(".filter-btn");
const modal = document.getElementById("kanji-modal");
const modalClose = document.getElementById("modal-close");
const modalKanji = document.getElementById("modal-kanji");
const modalLevel = document.getElementById("modal-level");
const modalReading = document.getElementById("modal-reading");
const modalMeaning = document.getElementById("modal-meaning");
const modalStudyButton = document.getElementById("modal-study-button");

// ================= GUEST SESSION STORAGE =================
function getGuestStudiedKanji() {
  try {
    const data = JSON.parse(sessionStorage.getItem("studied"));
    return Array.isArray(data) ? data : [];
  } catch (error) {
    return [];
  }
}

function saveGuestStudiedKanji(studied) {
  sessionStorage.setItem("studied", JSON.stringify(studied));
}

// ================= LOAD USER PROGRESS =================
async function loadStudiedProgress() {
  try {
    const authResponse = await fetch("auth_status.php", {
      credentials: "same-origin",
      cache: "no-store"
    });

    if (!authResponse.ok) {
      throw new Error("Could not check login status.");
    }

    const authData = await authResponse.json();
    userLoggedIn = authData.logged_in === true;

    if (!userLoggedIn) {
      studiedKanji = getGuestStudiedKanji();
      return;
    }

    const progressResponse = await fetch("get_user_kanji_progress.php", {
      credentials: "same-origin",
      cache: "no-store"
    });

    const progressData = await progressResponse.json();

    if (!progressResponse.ok || !progressData.success || !Array.isArray(progressData.data)) {
      throw new Error(progressData.message || "Could not load kanji progress.");
    }

    studiedKanji = progressData.data;
  } catch (error) {
    console.error(error);
    userLoggedIn = false;
    studiedKanji = getGuestStudiedKanji();
  }
}

// ================= LOAD KANJI =================
async function loadKanji() {
  try {
    statusElement.textContent = "Loading kanji...";

    const response = await fetch("get_kanji.php", {
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error("Server returned an error.");
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
      throw new Error("Invalid kanji data.");
    }

    allKanji = data;

    await loadStudiedProgress();

    statusElement.textContent = "";
    renderKanji();
    updateProgressSummary();
  } catch (error) {
    console.error(error);
    statusElement.textContent = "Kanji could not be loaded. Please check the database connection.";
  }
}

// ================= CHECK STUDIED =================
function isKanjiStudied(kanji) {
  return studiedKanji.includes(kanji);
}

// ================= DATABASE SAVE =================
async function saveDatabaseProgress(kanji, studied) {
  const response = await fetch("save_kanji_progress.php", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    credentials: "same-origin",
    body: JSON.stringify({
      kanji: kanji,
      studied: studied
    })
  });

  let data;

  try {
    data = await response.json();
  } catch (error) {
    throw new Error("Invalid response from server.");
  }

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Could not save progress.");
  }

  return data;
}

// ================= TOGGLE STUDIED =================
async function toggleStudied(kanji) {
  if (savingProgress) return;

  const currentlyStudied = studiedKanji.includes(kanji);
  const newStudiedStatus = !currentlyStudied;

  if (userLoggedIn) {
    savingProgress = true;
    modalStudyButton.disabled = true;
    modalStudyButton.textContent = "Saving...";

    try {
      await saveDatabaseProgress(kanji, newStudiedStatus);

      if (newStudiedStatus) {
        if (!studiedKanji.includes(kanji)) {
          studiedKanji.push(kanji);
        }
      } else {
        studiedKanji = studiedKanji.filter(item => item !== kanji);
      }

      statusElement.textContent = "";
    } catch (error) {
      console.error(error);
      statusElement.textContent = "Could not save your kanji progress. Please try again.";
    } finally {
      savingProgress = false;
      modalStudyButton.disabled = false;
    }
  } else {
    if (newStudiedStatus) {
      if (!studiedKanji.includes(kanji)) {
        studiedKanji.push(kanji);
      }
    } else {
      studiedKanji = studiedKanji.filter(item => item !== kanji);
    }

    saveGuestStudiedKanji(studiedKanji);
  }

  updateProgressSummary();
  renderKanji();

  if (selectedKanji && selectedKanji.kanji === kanji) {
    updateModalStudyButton();
  }
}

// ================= PROGRESS SUMMARY =================
function updateProgressSummary() {
  const validStudied = studiedKanji.filter(kanji =>
    allKanji.some(item => item.kanji === kanji)
  );

  studiedSummary.textContent = `${validStudied.length} / ${allKanji.length}`;
}

// ================= FILTER DATA =================
function getFilteredKanji() {
  return allKanji.filter(item => {
    const combinedText = [
      item.kanji,
      item.reading,
      item.meaning,
      item.level
    ].join(" ").toLowerCase();

    const matchesSearch = combinedText.includes(searchText.toLowerCase());
    const studiedStatus = studiedKanji.includes(item.kanji);
    let matchesFilter = true;

    if (currentFilter === "studied") {
      matchesFilter = studiedStatus;
    }

    if (currentFilter === "not-studied") {
      matchesFilter = !studiedStatus;
    }

    return matchesSearch && matchesFilter;
  });
}

// ================= RENDER =================
function renderKanji() {
  kanjiListElement.innerHTML = "";

  const filteredKanji = getFilteredKanji();

  if (filteredKanji.length === 0) {
    emptyState.classList.remove("hidden");
    return;
  }

  emptyState.classList.add("hidden");

  const levels = {};

  filteredKanji.forEach(item => {
    const level = item.level || "Other";

    if (!levels[level]) {
      levels[level] = [];
    }

    levels[level].push(item);
  });

  const sortedLevels = Object.keys(levels).sort((a, b) => {
    const numberA = Number(a);
    const numberB = Number(b);

    if (!Number.isNaN(numberA) && !Number.isNaN(numberB)) {
      return numberA - numberB;
    }

    return String(a).localeCompare(String(b));
  });

  sortedLevels.forEach(level => {
    const section = document.createElement("section");
    section.className = "level-section";

    const heading = document.createElement("div");
    heading.className = "level-heading";

    const title = document.createElement("h2");
    title.className = "level-title";
    title.textContent = `Level ${level}`;

    const count = document.createElement("span");
    count.className = "level-count";
    count.textContent = `${levels[level].length} kanji`;

    heading.appendChild(title);
    heading.appendChild(count);
    section.appendChild(heading);

    const grid = document.createElement("div");
    grid.className = "level-grid";

    levels[level].forEach(item => {
      grid.appendChild(createKanjiCard(item));
    });

    section.appendChild(grid);
    kanjiListElement.appendChild(section);
  });
}

// ================= CREATE CARD =================
function createKanjiCard(item) {
  const studied = isKanjiStudied(item.kanji);
  const card = document.createElement("article");

  card.className = studied ? "kanji-card studied" : "kanji-card";
  card.tabIndex = 0;

  if (studied) {
    const badge = document.createElement("span");
    badge.className = "studied-badge";
    badge.textContent = "✓";
    card.appendChild(badge);
  }

  const kanjiCharacter = document.createElement("div");
  kanjiCharacter.className = "kanji-char";
  kanjiCharacter.textContent = item.kanji;

  const reading = document.createElement("div");
  reading.className = "kanji-reading";
  reading.textContent = item.reading;

  const meaning = document.createElement("div");
  meaning.className = "kanji-meaning";
  meaning.textContent = item.meaning;

  card.appendChild(kanjiCharacter);
  card.appendChild(reading);
  card.appendChild(meaning);

  card.addEventListener("click", () => {
    openKanjiModal(item);
  });

  card.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openKanjiModal(item);
    }
  });

  return card;
}

// ================= SEARCH =================
searchInput.addEventListener("input", event => {
  searchText = event.target.value.trim();
  renderKanji();
});

// ================= FILTER =================
filterButtons.forEach(button => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;

    filterButtons.forEach(filterButton => {
      filterButton.classList.remove("active");
    });

    button.classList.add("active");
    renderKanji();
  });
});

// ================= MODAL =================
function openKanjiModal(item) {
  selectedKanji = item;

  modalKanji.textContent = item.kanji;
  modalReading.textContent = item.reading || "—";
  modalMeaning.textContent = item.meaning || "—";
  modalLevel.textContent = `Level ${item.level || "—"}`;

  updateModalStudyButton();

  modal.classList.remove("hidden");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  modalClose.focus();
}

function updateModalStudyButton() {
  if (!selectedKanji) return;

  const studied = isKanjiStudied(selectedKanji.kanji);

  if (studied) {
    modalStudyButton.textContent = "✓ Studied";
    modalStudyButton.classList.add("is-studied");
  } else {
    modalStudyButton.textContent = "Mark as Studied";
    modalStudyButton.classList.remove("is-studied");
  }
}

modalStudyButton.addEventListener("click", async () => {
  if (!selectedKanji) return;
  await toggleStudied(selectedKanji.kanji);
});

function closeModal() {
  modal.classList.add("hidden");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  selectedKanji = null;
}

modalClose.addEventListener("click", closeModal);

modal.addEventListener("click", event => {
  if (event.target === modal) {
    closeModal();
  }
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !modal.classList.contains("hidden")) {
    closeModal();
  }
});

// ================= START =================
loadKanji();