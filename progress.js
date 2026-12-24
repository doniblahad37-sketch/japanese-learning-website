// ================= ELEMENTS =================

const studiedCount = document.getElementById("studied-count");
const kanjiProgressFill = document.getElementById("kanji-progress-fill");
const kanjiPercent = document.getElementById("kanji-percent");

const lastScore = document.getElementById("last-score");
const lastScorePercent = document.getElementById("last-score-percent");

const averageScore = document.getElementById("average-score");
const quizCount = document.getElementById("quiz-count");

const reallifeScore = document.getElementById("reallife-score");
const reallifeCategory = document.getElementById("reallife-category");

const quizHistoryElement = document.getElementById("quiz-history");
const historyEmpty = document.getElementById("history-empty");

const reallifeHistoryElement = document.getElementById("reallife-history");
const reallifeHistoryEmpty = document.getElementById("reallife-history-empty");

// ================= STATE =================

let userLoggedIn = false;
let quizHistory = [];
let realLifeHistory = [];

// ================= INITIALIZE =================

async function loadProgress() {
  await checkLoginStatus();

  await Promise.all([
    loadKanjiProgress(),
    loadQuizStatistics(),
    loadRealLifeProgress()
  ]);
}

// ================= LOGIN STATUS =================

async function checkLoginStatus() {
  try {
    const response = await fetch("auth_status.php", {
      credentials: "same-origin",
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error("Could not check login status.");
    }

    const data = await response.json();

    userLoggedIn = data.logged_in === true;
  } catch (error) {
    console.error(error);
    userLoggedIn = false;
  }
}

// ================= KANJI PROGRESS =================

async function loadKanjiProgress() {
  try {
    const response = await fetch("get_kanji.php", {
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error("Could not load kanji.");
    }

    const kanjiData = await response.json();

    if (!Array.isArray(kanjiData)) {
      throw new Error("Invalid kanji data.");
    }

    let studied = [];

    if (userLoggedIn) {
      studied = await loadDatabaseKanjiProgress();
    } else {
      studied = loadGuestKanjiProgress();
    }

    const validStudied = studied.filter(kanji =>
      kanjiData.some(item => item.kanji === kanji)
    );

    const total = kanjiData.length;
    const studiedTotal = validStudied.length;

    const percent =
      total > 0
        ? Math.round((studiedTotal / total) * 100)
        : 0;

    studiedCount.textContent =
      `${studiedTotal} / ${total}`;

    kanjiPercent.textContent =
      `${percent}% completed`;

    kanjiProgressFill.style.width =
      `${percent}%`;

  } catch (error) {
    console.error(error);

    studiedCount.textContent = "—";
    kanjiPercent.textContent =
      "Could not load kanji data";

    kanjiProgressFill.style.width =
      "0%";
  }
}

async function loadDatabaseKanjiProgress() {
  try {
    const response = await fetch(
      "get_user_kanji_progress.php",
      {
        credentials: "same-origin",
        cache: "no-store"
      }
    );

    if (!response.ok) {
      throw new Error(
        "Could not load kanji progress."
      );
    }

    const result = await response.json();

    if (!result.success || !Array.isArray(result.data)) {
      throw new Error(
        result.message ||
        "Invalid kanji progress."
      );
    }

    return result.data;

  } catch (error) {
    console.error(error);
    return [];
  }
}

function loadGuestKanjiProgress() {
  try {
    const studied = JSON.parse(
      sessionStorage.getItem("studied")
    );

    return Array.isArray(studied)
      ? studied
      : [];
  } catch (error) {
    return [];
  }
}

// ================= QUIZ STATISTICS =================

async function loadQuizStatistics() {
  if (userLoggedIn) {
    quizHistory =
      await loadDatabaseQuizHistory();
  } else {
    quizHistory =
      loadGuestQuizHistory();
  }

  renderQuizStatistics();
  renderQuizHistory(quizHistory);
}

async function loadDatabaseQuizHistory() {
  try {
    const response = await fetch(
      "get_quiz_results.php",
      {
        credentials: "same-origin",
        cache: "no-store"
      }
    );

    if (!response.ok) {
      throw new Error(
        "Could not load quiz history."
      );
    }

    const result = await response.json();

    if (!result.success || !Array.isArray(result.data)) {
      throw new Error(
        result.message ||
        "Invalid quiz history."
      );
    }

    return result.data;

  } catch (error) {
    console.error(error);
    return [];
  }
}

function loadGuestQuizHistory() {
  try {
    const history = JSON.parse(
      sessionStorage.getItem("quizHistory")
    );

    return Array.isArray(history)
      ? history
      : [];
  } catch (error) {
    return [];
  }
}

function renderQuizStatistics() {
  if (quizHistory.length > 0) {
    const latest = quizHistory[0];

    lastScore.textContent =
      `${latest.score} / ${latest.total}`;

    lastScorePercent.textContent =
      `${latest.percent}% accuracy`;

    const totalPercent =
      quizHistory.reduce((sum, quiz) => {
        return sum + Number(quiz.percent || 0);
      }, 0);

    const average =
      Math.round(
        totalPercent / quizHistory.length
      );

    averageScore.textContent =
      `${average}%`;

    quizCount.textContent =
      `${quizHistory.length} ${
        quizHistory.length === 1
          ? "quiz"
          : "quizzes"
      } recorded`;

    return;
  }

  if (!userLoggedIn) {
    const oldScore =
      sessionStorage.getItem("lastScore");

    const oldTotal =
      sessionStorage.getItem("lastTotal");

    if (
      oldScore !== null &&
      oldTotal !== null
    ) {
      const score = Number(oldScore);
      const total = Number(oldTotal);

      const percent =
        total > 0
          ? Math.round(
              (score / total) * 100
            )
          : 0;

      lastScore.textContent =
        `${score} / ${total}`;

      lastScorePercent.textContent =
        `${percent}% accuracy`;
    } else {
      lastScore.textContent = "—";
      lastScorePercent.textContent =
        "No quiz taken yet";
    }
  } else {
    lastScore.textContent = "—";
    lastScorePercent.textContent =
      "No quiz taken yet";
  }

  averageScore.textContent = "—";
  quizCount.textContent =
    "No quiz history yet";
}

// ================= QUIZ HISTORY =================

function renderQuizHistory(history) {
  quizHistoryElement.innerHTML = "";

  if (history.length === 0) {
    quizHistoryElement.classList.add(
      "hidden"
    );

    historyEmpty.classList.remove(
      "hidden"
    );

    return;
  }

  quizHistoryElement.classList.remove(
    "hidden"
  );

  historyEmpty.classList.add(
    "hidden"
  );

  history.slice(0, 6).forEach(quiz => {
    const row =
      document.createElement("div");

    row.className = "history-row";

    const date =
      document.createElement("div");

    date.className = "history-date";
    date.textContent =
      formatDate(quiz.date);

    const type =
      document.createElement("div");

    type.className = "history-type";

    const typeTitle =
      document.createElement("strong");

    typeTitle.textContent =
      quiz.type === "reading"
        ? "Kanji Reading"
        : "Kanji Meaning";

    const level =
      document.createElement("span");

    level.textContent =
      quiz.level === "all"
        ? "All Levels"
        : `Level ${quiz.level}`;

    type.appendChild(typeTitle);
    type.appendChild(level);

    const score =
      document.createElement("div");

    score.className =
      "history-score";

    score.textContent =
      `${quiz.score} / ${quiz.total}`;

    const percent =
      document.createElement("div");

    percent.className =
      "history-percent";

    percent.textContent =
      `${quiz.percent}%`;

    row.appendChild(date);
    row.appendChild(type);
    row.appendChild(score);
    row.appendChild(percent);

    quizHistoryElement.appendChild(row);
  });
}

// ================= REAL LIFE PROGRESS =================

async function loadRealLifeProgress() {
  if (userLoggedIn) {
    realLifeHistory =
      await loadDatabaseRealLifeHistory();
  } else {
    realLifeHistory =
      loadGuestRealLifeHistory();
  }

  renderRealLifeSummary();
  renderRealLifeHistory();
}

async function loadDatabaseRealLifeHistory() {
  try {
    const response = await fetch(
      "get_reallife_results.php",
      {
        credentials: "same-origin",
        cache: "no-store"
      }
    );

    if (!response.ok) {
      throw new Error(
        "Could not load Real Life history."
      );
    }

    const result = await response.json();

    if (!result.success || !Array.isArray(result.data)) {
      throw new Error(
        result.message ||
        "Invalid Real Life history."
      );
    }

    return result.data;

  } catch (error) {
    console.error(error);
    return [];
  }
}

function loadGuestRealLifeHistory() {
  try {
    const history = JSON.parse(
      sessionStorage.getItem(
        "realLifeHistory"
      )
    );

    return Array.isArray(history)
      ? history
      : [];
  } catch (error) {
    return [];
  }
}

function renderRealLifeSummary() {
  if (realLifeHistory.length > 0) {
    const latest =
      realLifeHistory[0];

    reallifeScore.textContent =
      `${latest.score} / ${latest.total}`;

    reallifeCategory.textContent =
      `Last practiced: ${latest.category}`;

    return;
  }

  if (!userLoggedIn) {
    const score =
      sessionStorage.getItem(
        "reallife_lastScore"
      );

    const total =
      sessionStorage.getItem(
        "reallife_lastTotal"
      );

    const category =
      sessionStorage.getItem(
        "reallife_lastCategory"
      );

    if (
      score !== null &&
      total !== null
    ) {
      reallifeScore.textContent =
        `${score} / ${total}`;

      reallifeCategory.textContent =
        category
          ? `Last practiced: ${category}`
          : "Last Real Life quiz";

      return;
    }
  }

  reallifeScore.textContent = "—";

  reallifeCategory.textContent =
    "No practice completed yet";
}

// ================= REAL LIFE HISTORY =================

function renderRealLifeHistory() {
  reallifeHistoryElement.innerHTML = "";

  if (realLifeHistory.length === 0) {
    reallifeHistoryElement.classList.add(
      "hidden"
    );

    reallifeHistoryEmpty.classList.remove(
      "hidden"
    );

    return;
  }

  reallifeHistoryElement.classList.remove(
    "hidden"
  );

  reallifeHistoryEmpty.classList.add(
    "hidden"
  );

  realLifeHistory
    .slice(0, 6)
    .forEach(result => {
      const row =
        document.createElement("div");

      row.className = "history-row";

      const date =
        document.createElement("div");

      date.className =
        "history-date";

      date.textContent =
        formatDate(result.date);

      const category =
        document.createElement("div");

      category.className =
        "reallife-history-name";

      const categoryName =
        document.createElement("strong");

      if (result.japaneseName) {
        categoryName.textContent =
          `${result.japaneseName} ${result.category}`;
      } else {
        categoryName.textContent =
          result.category || "Real Life";
      }

      const quizType =
        document.createElement("span");

      quizType.textContent =
        result.type === "hiragana"
          ? "Hiragana Quiz"
          : "English Quiz";

      category.appendChild(
        categoryName
      );

      category.appendChild(
        quizType
      );

      const score =
        document.createElement("div");

      score.className =
        "history-score";

      score.textContent =
        `${result.score} / ${result.total}`;

      const percent =
        document.createElement("div");

      percent.className =
        "history-percent";

      percent.textContent =
        `${result.percent}%`;

      row.appendChild(date);
      row.appendChild(category);
      row.appendChild(score);
      row.appendChild(percent);

      reallifeHistoryElement.appendChild(
        row
      );
    });
}

// ================= FORMAT DATE =================

function formatDate(dateString) {
  if (!dateString) {
    return "Unknown date";
  }

  const normalizedDate =
    String(dateString).replace(
      " ",
      "T"
    );

  const date =
    new Date(normalizedDate);

  if (
    Number.isNaN(
      date.getTime()
    )
  ) {
    return "Unknown date";
  }

  return date.toLocaleDateString(
    undefined,
    {
      year: "numeric",
      month: "short",
      day: "numeric"
    }
  );
}

// ================= START =================

loadProgress();