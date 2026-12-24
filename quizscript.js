// ================= STATE =================
let allKanji = [];
let studiedKanji = [];
let quizItems = [];
let currentIndex = 0;
let score = 0;
let quizType = "meaning";
let mistakes = [];
let lastQuizItems = [];
let userLoggedIn = false;

// ================= ELEMENTS =================
const startScreen = document.getElementById("quiz-start");
const playingScreen = document.getElementById("quiz-playing");
const resultsScreen = document.getElementById("quiz-results");
const availableCount = document.getElementById("available-count");
const startMessage = document.getElementById("start-message");
const startButton = document.getElementById("start-quiz-btn");
const levelSelect = document.getElementById("level-select");
const questionNumber = document.getElementById("question-number");
const progressBar = document.getElementById("quiz-progress-bar");
const questionLabel = document.getElementById("question-label");
const questionKanji = document.getElementById("question-kanji");
const answerForm = document.getElementById("answer-form");
const answerInput = document.getElementById("answer-input");
const feedback = document.getElementById("answer-feedback");
const feedbackIcon = document.getElementById("feedback-icon");
const feedbackTitle = document.getElementById("feedback-title");
const feedbackAnswer = document.getElementById("feedback-answer");
const nextButton = document.getElementById("next-btn");
const quitButton = document.getElementById("quit-btn");
const resultScore = document.getElementById("result-score");
const resultPercent = document.getElementById("result-percent");
const resultMessage = document.getElementById("result-message");
const correctCount = document.getElementById("correct-count");
const incorrectCount = document.getElementById("incorrect-count");
const mistakesSection = document.getElementById("mistakes-section");
const mistakesList = document.getElementById("mistakes-list");
const retryButton = document.getElementById("retry-btn");
const mistakesButton = document.getElementById("mistakes-btn");

// ================= LOAD KANJI =================
async function loadKanji() {
  try {
    const response = await fetch("get_kanji.php", {
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error("Could not load kanji.");
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
      throw new Error("Invalid kanji data.");
    }

    allKanji = data;

    await loadStudiedKanji();

    buildLevelOptions();
    updateAvailableCount();
  } catch (error) {
    console.error(error);
    availableCount.textContent = "Error";
    startMessage.textContent =
      "Kanji could not be loaded. Check your PHP/database connection.";
  }
}

// ================= LOAD STUDIED KANJI =================
async function loadStudiedKanji() {
  let studied = [];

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

    if (userLoggedIn) {
      const progressResponse = await fetch("get_user_kanji_progress.php", {
        credentials: "same-origin",
        cache: "no-store"
      });

      const progressData = await progressResponse.json();

      if (
        !progressResponse.ok ||
        !progressData.success ||
        !Array.isArray(progressData.data)
      ) {
        throw new Error(
          progressData.message || "Could not load kanji progress."
        );
      }

      studied = progressData.data;
    } else {
      try {
        const guestData =
          JSON.parse(sessionStorage.getItem("studied"));

        studied =
          Array.isArray(guestData)
            ? guestData
            : [];
      } catch (error) {
        studied = [];
      }
    }
  } catch (error) {
    console.error(error);
    userLoggedIn = false;

    try {
      const guestData =
        JSON.parse(sessionStorage.getItem("studied"));

      studied =
        Array.isArray(guestData)
          ? guestData
          : [];
    } catch (storageError) {
      studied = [];
    }
  }

  studiedKanji = allKanji.filter(
    item => studied.includes(item.kanji)
  );
}

// ================= LEVEL OPTIONS =================
function buildLevelOptions() {
  const levels = [
    ...new Set(
      allKanji
        .map(item => item.level)
        .filter(level =>
          level !== null &&
          level !== undefined &&
          level !== ""
        )
    )
  ];

  levels.sort((a, b) => {
    const numberA = Number(a);
    const numberB = Number(b);

    if (
      !Number.isNaN(numberA) &&
      !Number.isNaN(numberB)
    ) {
      return numberA - numberB;
    }

    return String(a).localeCompare(String(b));
  });

  levels.forEach(level => {
    const option =
      document.createElement("option");

    option.value =
      String(level);

    option.textContent =
      `Level ${level}`;

    levelSelect.appendChild(option);
  });
}

// ================= AVAILABLE STUDIED =================
function getAvailableStudied() {
  const selectedLevel =
    levelSelect.value;

  if (selectedLevel === "all") {
    return [...studiedKanji];
  }

  return studiedKanji.filter(
    item =>
      String(item.level) === selectedLevel
  );
}

function updateAvailableCount() {
  const available =
    getAvailableStudied();

  availableCount.textContent =
    `${available.length} kanji`;
}

levelSelect.addEventListener(
  "change",
  updateAvailableCount
);

// ================= SHUFFLE =================
function shuffleArray(array) {
  const copy = [...array];

  for (
    let i = copy.length - 1;
    i > 0;
    i--
  ) {
    const randomIndex =
      Math.floor(
        Math.random() * (i + 1)
      );

    [
      copy[i],
      copy[randomIndex]
    ] = [
        copy[randomIndex],
        copy[i]
      ];
  }

  return copy;
}

// ================= START QUIZ =================
startButton.addEventListener(
  "click",
  startQuiz
);

function startQuiz() {
  const available =
    getAvailableStudied();

  if (available.length === 0) {
    startMessage.textContent =
      "You have no studied kanji for this level. Mark some kanji as studied first.";
    return;
  }

  startMessage.textContent = "";

  quizType =
    document.querySelector(
      'input[name="quiz-type"]:checked'
    ).value;

  const questionCount =
    document.querySelector(
      'input[name="question-count"]:checked'
    ).value;

  let shuffled =
    shuffleArray(available);

  if (questionCount !== "all") {
    const requested =
      Number(questionCount);

    shuffled =
      shuffled.slice(
        0,
        Math.min(
          requested,
          shuffled.length
        )
      );
  }

  quizItems = shuffled;
  lastQuizItems = [...quizItems];
  currentIndex = 0;
  score = 0;
  mistakes = [];

  showScreen(playingScreen);
  showQuestion();
}

// ================= SHOW SCREEN =================
function showScreen(screen) {
  startScreen.classList.add("hidden");
  playingScreen.classList.add("hidden");
  resultsScreen.classList.add("hidden");

  screen.classList.remove("hidden");

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

// ================= SHOW QUESTION =================
function showQuestion() {
  const item =
    quizItems[currentIndex];

  if (!item) {
    finishQuiz();
    return;
  }

  const questionPosition =
    currentIndex + 1;

  questionNumber.textContent =
    `Question ${questionPosition} / ${quizItems.length}`;

  const progress =
    (currentIndex / quizItems.length) * 100;

  progressBar.style.width =
    `${progress}%`;

  questionKanji.textContent =
    item.kanji;

  if (quizType === "meaning") {
    questionLabel.textContent =
      "What does this kanji mean?";

    answerInput.placeholder =
      "Type the English meaning...";
  } else {
    questionLabel.textContent =
      "How do you read this kanji?";

    answerInput.placeholder =
      "Type the reading...";
  }

  answerInput.value = "";
  answerInput.disabled = false;

  feedback.classList.add("hidden");
  answerForm.classList.remove("hidden");

  answerInput.focus();
}

// ================= NORMALIZE ANSWER =================
function normalizeAnswer(value) {
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

// ================= CHECK ANSWER =================
answerForm.addEventListener(
  "submit",
  event => {
    event.preventDefault();

    const userAnswer =
      normalizeAnswer(
        answerInput.value
      );

    if (!userAnswer) {
      return;
    }

    const item =
      quizItems[currentIndex];

    const correctAnswer =
      quizType === "meaning"
        ? item.meaning
        : item.reading;

    const normalizedCorrect =
      normalizeAnswer(
        correctAnswer
      );

    const isCorrect =
      userAnswer === normalizedCorrect;

    if (isCorrect) {
      score++;

      feedback.className =
        "answer-feedback correct";

      feedbackIcon.textContent =
        "✓";

      feedbackTitle.textContent =
        "Correct!";

      feedbackAnswer.textContent =
        `${item.kanji} = ${correctAnswer}`;
    } else {
      mistakes.push({
        item: item,
        userAnswer: answerInput.value,
        correctAnswer: correctAnswer
      });

      feedback.className =
        "answer-feedback wrong";

      feedbackIcon.textContent =
        "×";

      feedbackTitle.textContent =
        "Not quite";

      feedbackAnswer.textContent =
        `Correct answer: ${correctAnswer}`;
    }

    answerForm.classList.add("hidden");
    feedback.classList.remove("hidden");

    if (
      currentIndex ===
      quizItems.length - 1
    ) {
      nextButton.textContent =
        "See Results";
    } else {
      nextButton.textContent =
        "Next Question";
    }
  }
);

// ================= NEXT =================
nextButton.addEventListener(
  "click",
  () => {
    currentIndex++;

    if (
      currentIndex >=
      quizItems.length
    ) {
      finishQuiz();
    } else {
      showQuestion();
    }
  }
);

// ================= FINISH QUIZ =================
async function finishQuiz() {
  const total =
    quizItems.length;

  const percent =
    total > 0
      ? Math.round(
        (score / total) * 100
      )
      : 0;

  resultScore.textContent =
    `${score} / ${total}`;

  resultPercent.textContent =
    `${percent}%`;

  correctCount.textContent =
    score;

  incorrectCount.textContent =
    total - score;

  if (percent === 100) {
    resultMessage.textContent =
      "Perfect score. Every answer was correct.";
  } else if (percent >= 80) {
    resultMessage.textContent =
      "Strong result. Review the few kanji you missed.";
  } else if (percent >= 60) {
    resultMessage.textContent =
      "Good progress, but some kanji still need more practice.";
  } else {
    resultMessage.textContent =
      "Review your studied kanji and try another round.";
  }

  await saveQuizResult(
    score,
    total,
    percent
  );

  renderMistakes();

  progressBar.style.width =
    "100%";

  showScreen(resultsScreen);
}

// ================= SAVE QUIZ RESULT =================
async function saveQuizResult(
  finalScore,
  total,
  percent
) {
  const result = {
    score: finalScore,
    total: total,
    percent: percent,
    type: quizType,
    level: levelSelect.value,
    date: new Date().toISOString()
  };

  if (userLoggedIn) {
    try {
      const response =
        await fetch(
          "save_quiz_result.php",
          {
            method: "POST",
            headers: {
              "Content-Type":
                "application/json"
            },
            credentials: "same-origin",
            body: JSON.stringify({
              score: finalScore,
              total: total,
              percent: percent,
              quiz_type: quizType,
              level: levelSelect.value
            })
          }
        );

      let data;

      try {
        data =
          await response.json();
      } catch (error) {
        throw new Error(
          "Invalid response from server."
        );
      }

      if (
        !response.ok ||
        !data.success
      ) {
        throw new Error(
          data.message ||
          "Could not save quiz result."
        );
      }

      return;
    } catch (error) {
      console.error(error);

      resultMessage.textContent +=
        " Your result could not be saved.";
    }

    return;
  }

  sessionStorage.setItem(
    "lastScore",
    finalScore
  );

  sessionStorage.setItem(
    "lastTotal",
    total
  );

  let history = [];

  try {
    const storedHistory =
      JSON.parse(
        sessionStorage.getItem(
          "quizHistory"
        )
      );

    history =
      Array.isArray(storedHistory)
        ? storedHistory
        : [];
  } catch (error) {
    history = [];
  }

  history.unshift(result);

  history =
    history.slice(0, 30);

  sessionStorage.setItem(
    "quizHistory",
    JSON.stringify(history)
  );
}

// ================= RENDER MISTAKES =================
function renderMistakes() {
  mistakesList.innerHTML = "";

  if (mistakes.length === 0) {
    mistakesSection.classList.add(
      "hidden"
    );

    mistakesButton.classList.add(
      "hidden"
    );

    return;
  }

  mistakesSection.classList.remove(
    "hidden"
  );

  mistakesButton.classList.remove(
    "hidden"
  );

  mistakes.forEach(mistake => {
    const row =
      document.createElement("div");

    row.className =
      "mistake-item";

    const kanji =
      document.createElement("div");

    kanji.className =
      "mistake-kanji";

    kanji.textContent =
      mistake.item.kanji;

    const info =
      document.createElement("div");

    info.className =
      "mistake-info";

    const correct =
      document.createElement("strong");

    correct.textContent =
      `Correct: ${mistake.correctAnswer}`;

    const user =
      document.createElement("small");

    user.textContent =
      `Your answer: ${mistake.userAnswer}`;

    info.appendChild(correct);
    info.appendChild(user);

    row.appendChild(kanji);
    row.appendChild(info);

    mistakesList.appendChild(row);
  });
}

// ================= RETRY =================
retryButton.addEventListener(
  "click",
  () => {
    showScreen(startScreen);
    updateAvailableCount();
  }
);

// ================= PRACTICE MISTAKES =================
mistakesButton.addEventListener(
  "click",
  () => {
    if (mistakes.length === 0) {
      return;
    }

    quizItems =
      shuffleArray(
        mistakes.map(
          mistake =>
            mistake.item
        )
      );

    lastQuizItems =
      [...quizItems];

    currentIndex = 0;
    score = 0;
    mistakes = [];

    showScreen(playingScreen);
    showQuestion();
  }
);

// ================= QUIT =================
quitButton.addEventListener(
  "click",
  () => {
    const confirmed =
      confirm(
        "Quit this quiz? Your current result will not be saved."
      );

    if (!confirmed) {
      return;
    }

    showScreen(startScreen);
    updateAvailableCount();
  }
);

// ================= START =================
loadKanji();