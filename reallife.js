//* ================= STATE =================*



let categories = {};

let currentCategoryKey = null;

let currentCategory = null;



let quizItems = [];

let currentQuizIndex = 0;

let score = 0;

let quizType = "english";

let mistakes = [];



let userLoggedIn = false;

let realLifeHistory = [];



//* ================= ELEMENTS =================*



const screens = document.querySelectorAll(".rl-screen");



const categoryGrid = document.getElementById("category-grid");

const recentPracticeSection = document.getElementById("recent-practice-section");

const recentPracticeList = document.getElementById("recent-practice-list");



const previewTitle = document.getElementById("preview-title");

const japaneseScene = document.getElementById("japanese-scene");



const studyTitle = document.getElementById("study-title");

const studyCount = document.getElementById("study-count");

const studyDisplay = document.getElementById("study-display");



const quizSetupTitle = document.getElementById("quiz-setup-title");

const quizWordCount = document.getElementById("quiz-word-count");



const questionNumber = document.getElementById("quiz-question-number");

const quizProgressBar = document.getElementById("quiz-progress-bar");

const questionPrompt = document.getElementById("quiz-question-prompt");

const quizQuestion = document.getElementById("quiz-question");



const answerForm = document.getElementById("quiz-answer-form");

const quizInput = document.getElementById("quiz-input");



const quizFeedback = document.getElementById("quiz-feedback");

const feedbackIcon = document.getElementById("feedback-icon");

const feedbackTitle = document.getElementById("feedback-title");

const feedbackAnswer = document.getElementById("feedback-answer");



const finalScore = document.getElementById("final-score");

const finalPercent = document.getElementById("final-percent");

const resultMessage = document.getElementById("result-message");



const correctCount = document.getElementById("real-correct-count");

const incorrectCount = document.getElementById("real-incorrect-count");



const mistakesSection = document.getElementById("real-mistakes-section");

const mistakesList = document.getElementById("real-mistakes-list");



//* ================= LOAD REAL LIFE DATA =================*



async function loadRealLifeData() {

  try {

    const response = await fetch("get_reallife_data.php", {

      cache: "no-store"

    });



    if (!response.ok) {

      throw new Error("Could not load Real Life data.");

    }



    const result = await response.json();



    if (!result.success || !result.data || typeof result.data !== "object") {

      throw new Error(result.message || "Invalid Real Life data.");

    }



    categories = result.data;

  } catch (error) {

    console.error(error);



    categoryGrid.innerHTML = `

      <div class="empty-state">

        Real Life Japanese could not be loaded.

      </div>

    `;



    throw error;

  }

}



//* ================= LOGIN / HISTORY =================*



async function loadUserAndHistory() {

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

      await loadDatabaseHistory();

    } else {

      loadGuestHistory();

    }

  } catch (error) {

    console.error(error);



    userLoggedIn = false;

    loadGuestHistory();

  }

}



async function loadDatabaseHistory() {

  try {

    const response = await fetch("get_reallife_results.php", {

      credentials: "same-origin",

      cache: "no-store"

    });



    if (!response.ok) {

      throw new Error("Could not load Real Life history.");

    }



    const result = await response.json();



    if (!result.success || !Array.isArray(result.data)) {

      throw new Error(result.message || "Invalid Real Life history.");

    }



    realLifeHistory = result.data;

  } catch (error) {

    console.error(error);

    realLifeHistory = [];

  }

}



function loadGuestHistory() {

  try {

    const history = JSON.parse(

      sessionStorage.getItem("realLifeHistory")

    );



    realLifeHistory = Array.isArray(history)

      ? history

      : [];

  } catch (error) {

    realLifeHistory = [];

  }

}



//* ================= PAGE NAVIGATION =================*



function showPage(pageId) {

  screens.forEach(screen => {

    screen.classList.add("hidden");

  });



  const page = document.getElementById(pageId);



  if (page) {

    page.classList.remove("hidden");

  }



  window.scrollTo({

    top: 0,

    behavior: "smooth"

  });

}



//* ================= CATEGORY CARDS =================*



function renderCategories() {

  categoryGrid.innerHTML = "";



  Object.entries(categories).forEach(([key, category]) => {

    const card = document.createElement("article");



    card.className = "category-card";

    card.tabIndex = 0;



    card.innerHTML = `

      <div class="category-icon">

        ${category.icon}

      </div>



      <h2>

        ${category.name}

      </h2>



      <div class="category-en">

        ${category.nameEn}

      </div>



      <p class="category-description">

        ${category.description}

      </p>



      <div class="category-footer">

        <span class="difficulty">

          ${category.difficulty}

        </span>



        <span class="word-count">

          ${category.items.length} words →

        </span>

      </div>

    `;



    card.addEventListener("click", () => {

      selectCategory(key);

    });



    card.addEventListener("keydown", event => {

      if (event.key === "Enter" || event.key === " ") {

        event.preventDefault();

        selectCategory(key);

      }

    });



    categoryGrid.appendChild(card);

  });

}



//* ================= SELECT CATEGORY =================*



function selectCategory(key) {

  if (!categories[key]) return;



  currentCategoryKey = key;

  currentCategory = categories[key];



  previewTitle.textContent =

    `${currentCategory.name} — ${currentCategory.nameEn}`;



  renderJapaneseScene();

  showPage("page-preview");

}



//* ================= JAPANESE SCENE =================*



function renderJapaneseScene() {

  if (!currentCategory) return;



  let sceneClass = "scene-document";



  if (currentCategory.scene === "menu") {

    sceneClass = "scene-menu";

  }



  if (currentCategory.scene === "store") {

    sceneClass = "scene-store";

  }



  let html = `

    <div class="${sceneClass}">

      <div class="scene-title">

        ${currentCategory.name}

      </div>

  `;



  let currentSection = "";



  currentCategory.items.forEach(item => {

    if (item.section !== currentSection) {

      currentSection = item.section;



      html += `

        <div class="scene-section">

          ${currentSection}

        </div>

      `;

    }



    html += `

      <div class="scene-row">

        <span class="scene-japanese">

          ${item.japanese}

        </span>



        ${

          item.price

            ? `

              <span class="scene-extra">

                ${item.price}

              </span>

            `

            : ""

        }

      </div>

    `;

  });



  html += `

    </div>

  `;



  japaneseScene.innerHTML = html;

}



//* ================= STUDY MODE =================*



function openStudy() {

  if (!currentCategory) return;



  studyTitle.textContent =

    `${currentCategory.name} Study`;



  studyCount.textContent =

    `${currentCategory.items.length} words`;



  renderStudyCards();

  showPage("page-study");

}



function renderStudyCards() {

  studyDisplay.innerHTML = "";



  currentCategory.items.forEach(item => {

    const card = document.createElement("article");



    card.className = "study-card";



    card.innerHTML = `

      <div class="study-japanese">

        ${item.japanese}

      </div>



      <div class="study-hiragana">

        ${item.hiragana}

      </div>



      <div class="study-english">

        ${item.english}

      </div>



      ${

        item.price

          ? `

            <div class="study-extra">

              ${item.price}

            </div>

          `

          : ""

      }

    `;



    studyDisplay.appendChild(card);

  });

}



//* ================= QUIZ SETUP =================*



function openQuizSetup() {

  if (!currentCategory) return;



  quizSetupTitle.textContent =

    `${currentCategory.nameEn} Quiz`;



  quizWordCount.textContent =

    currentCategory.items.length;



  showPage("page-quiz-setup");

}



//* ================= SHUFFLE =================*



function shuffleArray(array) {

  const copy = [...array];



  for (let i = copy.length - 1; i > 0; i--) {

    const randomIndex =

      Math.floor(Math.random() * (i + 1));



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



//* ================= START QUIZ =================*



function startQuiz() {

  if (!currentCategory || currentCategory.items.length === 0) {

    return;

  }



  const selectedQuizType =

    document.querySelector(

      'input[name="reallife-quiz-type"]:checked'

    );



  if (!selectedQuizType) {

    return;

  }



  quizType = selectedQuizType.value;



  quizItems =

    shuffleArray(currentCategory.items);



  currentQuizIndex = 0;

  score = 0;

  mistakes = [];



  showPage("page-quiz");

  showQuestion();

}



//* ================= SHOW QUESTION =================*



function showQuestion() {

  const item = quizItems[currentQuizIndex];



  if (!item) {

    finishQuiz();

    return;

  }



  questionNumber.textContent =

    `Question ${currentQuizIndex + 1} / ${quizItems.length}`;



  const progress =

    (currentQuizIndex / quizItems.length) * 100;



  quizProgressBar.style.width =

    `${progress}%`;



  quizQuestion.textContent =

    item.japanese;



  if (quizType === "english") {

    questionPrompt.textContent =

      "What does this mean?";



    quizInput.placeholder =

      "Type the English meaning...";

  } else {

    questionPrompt.textContent =

      "How do you read this?";



    quizInput.placeholder =

      "Type the hiragana reading...";

  }



  quizInput.value = "";



  answerForm.classList.remove("hidden");

  quizFeedback.classList.add("hidden");



  quizInput.focus();

}



//* ================= NORMALIZE ANSWER =================*



function normalizeAnswer(value) {

  return String(value)

    .trim()

    .toLowerCase()

    .replace(/\s+/g, " ");

}



//* ================= CHECK ANSWER =================*



answerForm.addEventListener("submit", event => {

  event.preventDefault();



  const userAnswer =

    normalizeAnswer(quizInput.value);



  if (!userAnswer) {

    return;

  }



  const item =

    quizItems[currentQuizIndex];



  const correctAnswer =

    quizType === "english"

      ? item.english

      : item.hiragana;



  const isCorrect =

    userAnswer === normalizeAnswer(correctAnswer);



  if (isCorrect) {

    score++;



    quizFeedback.className =

      "quiz-feedback correct";



    feedbackIcon.textContent = "✓";

    feedbackTitle.textContent = "Correct!";



    feedbackAnswer.textContent =

      `${item.japanese} = ${correctAnswer}`;

  } else {

    mistakes.push({

      item: item,

      userAnswer: quizInput.value,

      correctAnswer: correctAnswer

    });



    quizFeedback.className =

      "quiz-feedback wrong";



    feedbackIcon.textContent = "×";

    feedbackTitle.textContent = "Not quite";



    feedbackAnswer.textContent =

      `Correct answer: ${correctAnswer}`;

  }



  answerForm.classList.add("hidden");

  quizFeedback.classList.remove("hidden");



  const nextButton =

    document.getElementById("quiz-next-btn");



  nextButton.textContent =

    currentQuizIndex === quizItems.length - 1

      ? "See Results"

      : "Next Question";

});



//* ================= NEXT QUESTION =================*



document

  .getElementById("quiz-next-btn")

  .addEventListener("click", () => {

    currentQuizIndex++;



    if (currentQuizIndex >= quizItems.length) {

      finishQuiz();

    } else {

      showQuestion();

    }

  });



//* ================= FINISH QUIZ =================*



function finishQuiz() {

  const total = quizItems.length;



  if (total <= 0) {

    return;

  }



  const percent =

    Math.round((score / total) * 100);



  finalScore.textContent =

    `${score} / ${total}`;



  finalPercent.textContent =

    `${percent}%`;



  correctCount.textContent =

    score;



  incorrectCount.textContent =

    total - score;



  if (percent === 100) {

    resultMessage.textContent =

      "Perfect. You understood every item in this situation.";

  } else if (percent >= 80) {

    resultMessage.textContent =

      "Strong result. You are close to mastering this situation.";

  } else if (percent >= 60) {

    resultMessage.textContent =

      "Good progress. Review the items you missed and try again.";

  } else {

    resultMessage.textContent =

      "This situation still needs practice. Review the vocabulary and try again.";

  }



  renderMistakes();



  saveRealLifeResult(

    score,

    total,

    percent

  );



  quizProgressBar.style.width = "100%";



  showPage("page-results");

}



//* ================= SAVE RESULT =================*



async function saveRealLifeResult(

  finalScoreValue,

  total,

  percent

) {

  if (!currentCategory || !currentCategoryKey) {

    return;

  }



  if (userLoggedIn) {

    await saveDatabaseResult(

      finalScoreValue,

      total,

      percent

    );



    return;

  }



  saveGuestResult(

    finalScoreValue,

    total,

    percent

  );

}



//* ================= SAVE LOGGED-IN RESULT =================*



async function saveDatabaseResult(

  finalScoreValue,

  total,

  percent

) {

  try {

    const response = await fetch(

      "save_reallife_result.php",

      {

        method: "POST",

        credentials: "same-origin",

        headers: {

          "Content-Type": "application/json"

        },

        body: JSON.stringify({

          category_key: currentCategoryKey,

          score: finalScoreValue,

          total: total,

          quiz_type: quizType

        })

      }

    );



    const result = await response.json();



    if (!response.ok || !result.success) {

      throw new Error(

        result.message ||

        "Could not save Real Life result."

      );

    }



    const savedResult = {

      id: result.result_id,

      categoryKey: currentCategoryKey,

      category: currentCategory.nameEn,

      japaneseName: currentCategory.name,

      score: finalScoreValue,

      total: total,

      percent: result.percent ?? percent,

      type: quizType,

      date: new Date().toISOString()

    };



    realLifeHistory.unshift(savedResult);

    realLifeHistory = realLifeHistory.slice(0, 30);



    renderRecentPractice();

  } catch (error) {

    console.error(

      "Real Life result could not be saved:",

      error

    );

  }

}



//* ================= SAVE GUEST RESULT =================*



function saveGuestResult(

  finalScoreValue,

  total,

  percent

) {

  const result = {

    categoryKey: currentCategoryKey,

    category: currentCategory.nameEn,

    japaneseName: currentCategory.name,

    score: finalScoreValue,

    total: total,

    percent: percent,

    type: quizType,

    date: new Date().toISOString()

  };



  realLifeHistory.unshift(result);

  realLifeHistory = realLifeHistory.slice(0, 30);



  sessionStorage.setItem(

    "realLifeHistory",

    JSON.stringify(realLifeHistory)

  );



  sessionStorage.setItem(

    "reallife_lastScore",

    finalScoreValue

  );



  sessionStorage.setItem(

    "reallife_lastTotal",

    total

  );



  sessionStorage.setItem(

    "reallife_lastCategory",

    currentCategory.nameEn

  );



  renderRecentPractice();

}



//* ================= MISTAKES =================*



function renderMistakes() {

  mistakesList.innerHTML = "";



  if (mistakes.length === 0) {

    mistakesSection.classList.add("hidden");

    return;

  }



  mistakesSection.classList.remove("hidden");



  mistakes.forEach(mistake => {

    const row = document.createElement("div");



    row.className =

      "real-mistake-row";



    row.innerHTML = `

      <div class="real-mistake-japanese">

        ${mistake.item.japanese}

      </div>



      <div class="real-mistake-info">

        <strong>

          Correct: ${mistake.correctAnswer}

        </strong>



        <small>

          Your answer: ${mistake.userAnswer}

        </small>

      </div>

    `;



    mistakesList.appendChild(row);

  });

}



//* ================= RECENT PRACTICE =================*



function renderRecentPractice() {

  recentPracticeList.innerHTML = "";



  if (realLifeHistory.length === 0) {

    recentPracticeSection.classList.add("hidden");

    return;

  }



  recentPracticeSection.classList.remove("hidden");



  realLifeHistory

    .slice(0, 5)

    .forEach(result => {

      const row =

        document.createElement("div");



      row.className = "recent-row";



      row.innerHTML = `

        <div class="recent-date">

          ${formatDate(result.date)}

        </div>



        <div class="recent-category">

          <strong>

            ${result.japaneseName}

            ${result.category}

          </strong>



          <span>

            ${

              result.type === "hiragana"

                ? "Hiragana Quiz"

                : "English Quiz"

            }

          </span>

        </div>



        <div class="recent-score">

          ${result.score} / ${result.total}

        </div>



        <div class="recent-percent">

          ${result.percent}%

        </div>

      `;



      recentPracticeList.appendChild(row);

    });

}



//* ================= FORMAT DATE =================*



function formatDate(dateString) {

  const date = new Date(dateString);



  if (Number.isNaN(date.getTime())) {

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



//* ================= BUTTONS =================*



document

  .getElementById("preview-back-btn")

  .addEventListener("click", () => {

    renderRecentPractice();

    showPage("page-categories");

  });



document

  .getElementById("study-btn")

  .addEventListener(

    "click",

    openStudy

  );



document

  .getElementById("study-back-btn")

  .addEventListener("click", () => {

    showPage("page-preview");

  });



document

  .getElementById("quiz-setup-btn")

  .addEventListener(

    "click",

    openQuizSetup

  );



document

  .getElementById("quiz-setup-back-btn")

  .addEventListener("click", () => {

    showPage("page-study");

  });



document

  .getElementById("begin-quiz-btn")

  .addEventListener(

    "click",

    startQuiz

  );



//* ================= QUIT QUIZ =================*



document

  .getElementById("quiz-back-btn")

  .addEventListener("click", () => {

    const confirmed =

      confirm(

        "Quit this quiz? Your current result will not be saved."

      );



    if (!confirmed) {

      return;

    }



    showPage("page-quiz-setup");

  });



//* ================= RETRY CATEGORY =================*



document

  .getElementById("retry-category-btn")

  .addEventListener("click", () => {

    openQuizSetup();

  });



//* ================= RESULTS BACK =================*



document

  .getElementById("results-back-btn")

  .addEventListener("click", () => {

    renderRecentPractice();

    showPage("page-categories");

  });



//* ================= INITIALIZE =================*



async function initializeRealLife() {

  try {

    await Promise.all([

      loadRealLifeData(),

      loadUserAndHistory()

    ]);



    renderCategories();

    renderRecentPractice();

  } catch (error) {

    console.error(

      "Real Life Japanese could not initialize:",

      error

    );

  }

}



initializeRealLife();