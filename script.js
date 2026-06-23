/* =====================================================================
   script.js — Star Wars: Jedi or Sith
   =====================================================================
   Sections:
     1. Configuration  — nav links, storage key
     2. Storage        — read/write faction in sessionStorage (tab only)
     3. Header/Footer  — injected into every page automatically
     4. Quiz           — reads answers from quiz.html, shows result
     5. Challenge      — math game + server scoreboard
     6. Init           — runs on every page load
   ===================================================================== */


/* ---------------------------------------------------------------------
   1. CONFIGURATION
   Change the nav links here — order, labels, hrefs.
   --------------------------------------------------------------------- */

// Key used in sessionStorage. Change this string if you want to rename it.
const FACTION_KEY = "sw_faction";

// The 3 nav links shown in the header on every page.
// To add/remove/rename a link, edit this array.
const NAV_LINKS = [
  { key: "home",      href: "index.html",     label: "בית"    },
  { key: "quiz",      href: "quiz.html",      label: "חידון"  },
  { key: "challenge", href: "challenge.html", label: "אתגר"   },
];


/* ---------------------------------------------------------------------
   2. STORAGE — sessionStorage (gone when the tab closes)
   --------------------------------------------------------------------- */

function getFaction() {
  const v = sessionStorage.getItem(FACTION_KEY);
  return v === "jedi" || v === "sith" ? v : null;
}

function setFaction(faction) {
  sessionStorage.setItem(FACTION_KEY, faction);
}


/* ---------------------------------------------------------------------
   3. HEADER & FOOTER — injected once, shared across all pages
   --------------------------------------------------------------------- */

function renderHeader() {
  const target = document.getElementById("site-header");
  if (!target) return;

  const linksHtml = NAV_LINKS.map(link => `
    <li>
      <a href="${link.href}" data-nav="${link.key}">${link.label}</a>
    </li>
  `).join("");

  target.innerHTML = `
    <div class="header-inner">
      <a href="index.html" class="site-brand">
        <span class="brand-title">STAR WARS</span>
        <span class="brand-subtitle">Jedi or Sith</span>
      </a>
      <nav class="site-nav" aria-label="ניווט ראשי">
        <ul>${linksHtml}</ul>
      </nav>
    </div>
  `;

  // Highlight the link matching the current page
  const page = document.body.dataset.page;
  document.querySelectorAll(".site-nav a").forEach(a => {
    a.classList.toggle("active", a.dataset.nav === page);
  });
}

function renderFooter() {
  const target = document.getElementById("site-footer");
  if (!target) return;
  target.innerHTML = `
    <div class="footer-inner">
      <p class="footer-text">
        נבנה באמצעות HTML5 · CSS3 · JavaScript · C# (.NET Minimal API)
      </p>
    </div>
  `;
}


/* ---------------------------------------------------------------------
   4. QUIZ — reads questions from quiz.html, calculates result
   --------------------------------------------------------------------- */

function calculateResult() {
  let jedi = 0;
  let sith = 0;

  // Each checked radio has data-jedi and data-sith attributes written
  // directly in quiz.html — no need to store questions in JS.
  document.querySelectorAll("input[type=radio]:checked").forEach(input => {
    jedi += Number(input.dataset.jedi || 0);
    sith += Number(input.dataset.sith || 0);
  });

  if (jedi > sith) return "jedi";
  if (sith > jedi) return "sith";
  return Math.random() < 0.5 ? "jedi" : "sith"; // tie: random
}

function showResult(faction) {
  // Hide the form, show the result panel
  document.getElementById("quiz-form").hidden = true;

  const panel = document.getElementById("result-panel");
  panel.hidden = false;
  panel.className = `result-panel result-panel--${faction}`;

  if (faction === "jedi") {
    document.getElementById("result-title").textContent   = "אתה שייך למסדר ה-Jedi";
    document.getElementById("result-message").textContent = "הכוח זורם בך באיזון. הדרך של הג׳דיי — שליטה עצמית, סבלנות ושירות לזולת — היא הדרך שלך.";
    document.getElementById("result-continue").href        = "jedi.html";
    document.getElementById("result-continue").textContent = "המשך אל מסדר ה-Jedi ←";
  } else {
    document.getElementById("result-title").textContent   = "אתה שייך למסדר ה-Sith";
    document.getElementById("result-message").textContent = "התשוקה שלך לעוצמה אינה מכירה גבולות. הצד האפל של הכוח כבר מחכה לך.";
    document.getElementById("result-continue").href        = "sith.html";
    document.getElementById("result-continue").textContent = "המשך אל מסדר ה-Sith ←";
  }
}

function initQuizPage() {
  document.getElementById("quiz-form").addEventListener("submit", e => {
    e.preventDefault();
    const faction = calculateResult();
    setFaction(faction);          // save for Challenge page (session only)
    showResult(faction);
    document.getElementById("result-panel").scrollIntoView({ behavior: "smooth" });
  });

  document.getElementById("retake-quiz-btn").addEventListener("click", () => {
    document.getElementById("quiz-form").reset();
    document.getElementById("quiz-form").hidden = false;
    document.getElementById("result-panel").hidden = true;
    document.getElementById("quiz-form").scrollIntoView({ behavior: "smooth" });
  });
}


/* ---------------------------------------------------------------------
   5. CHALLENGE — math game, reads faction from sessionStorage
   --------------------------------------------------------------------- */

let currentQuestion = null; // { answer: number }

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function newQuestion() {
  const ops = ["+", "-", "×"];
  const op  = ops[randomInt(0, 2)];
  let a, b, answer;

  if (op === "+") {
    a = randomInt(5, 50); b = randomInt(5, 50);   answer = a + b;
  } else if (op === "-") {
    a = randomInt(10, 50); b = randomInt(1, a);   answer = a - b;
  } else {
    a = randomInt(2, 12); b = randomInt(2, 12);   answer = a * b;
  }

  currentQuestion = { answer };
  document.getElementById("math-question").textContent = `${a} ${op} ${b} = ?`;

  // Reset input and buttons for the new question
  const input = document.getElementById("math-answer");
  input.value = "";
  input.disabled = false;
  document.getElementById("math-submit-btn").disabled = false;
  setFeedback("", null);
}

function setFeedback(msg, type) {
  const el = document.getElementById("math-feedback");
  el.textContent = msg;
  el.className = "feedback-message" + (type ? ` feedback-${type}` : "");
}

async function fetchScores() {
  try {
    const res  = await fetch("/scores");
    if (!res.ok) throw new Error();
    const data = await res.json();
    updateScoreDisplay(data);
  } catch {
    updateScoreDisplay(null);
  }
}

function updateScoreDisplay(data) {
  if (!data) {
    document.getElementById("score-jedi").textContent   = "—";
    document.getElementById("score-sith").textContent   = "—";
    document.getElementById("score-leader").textContent = "הניקוד אינו זמין כרגע.";
    return;
  }
  document.getElementById("score-jedi").textContent = data.jedi;
  document.getElementById("score-sith").textContent = data.sith;

  if      (data.jedi > data.sith) document.getElementById("score-leader").textContent = "כרגע מובילים: ה-Jedi";
  else if (data.sith > data.jedi) document.getElementById("score-leader").textContent = "כרגע מובילים: ה-Sith";
  else                            document.getElementById("score-leader").textContent = "תיקו מושלם בין הסיעות!";
}

async function addPoint(faction) {
  try {
    const res  = await fetch(`/scores/${faction}`, { method: "POST" });
    if (!res.ok) throw new Error();
    const data = await res.json();
    updateScoreDisplay(data);
  } catch {
    // Silently ignored — score just won't update this time
  }
}

function initChallengePage() {
  // Theme the page to the user's faction if known
  const faction = getFaction();
  if (faction) document.body.classList.add(`theme-${faction}`);

  fetchScores();
  newQuestion();

  document.getElementById("math-form").addEventListener("submit", e => {
    e.preventDefault();
    if (!currentQuestion) return;

    const input      = document.getElementById("math-answer");
    const userAnswer = Number(input.value);

    if (input.value.trim() === "" || isNaN(userAnswer)) {
      setFeedback("נא להזין מספר.", "error");
      return;
    }

    if (userAnswer === currentQuestion.answer) {
      setFeedback("תשובה נכונה! נקודה התווספה לסיעה שלך.", "success");
      input.disabled = true;
      document.getElementById("math-submit-btn").disabled = true;
      if (faction) addPoint(faction);
    } else {
      setFeedback("תשובה שגויה, נסו שוב.", "error");
    }
  });

  document.getElementById("new-question-btn").addEventListener("click", newQuestion);
}


/* ---------------------------------------------------------------------
   6. INIT — runs on every page
   --------------------------------------------------------------------- */

document.addEventListener("DOMContentLoaded", () => {
  renderHeader();
  renderFooter();

  const page = document.body.dataset.page;
  if (page === "quiz")      initQuizPage();
  if (page === "challenge") initChallengePage();
});
