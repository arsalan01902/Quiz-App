const questionCard = document.getElementById("questionCard");
const progressBar = document.getElementById("progressBar");
const tracker = document.getElementById("tracker");
const leaderboardEl = document.getElementById("leaderboard");
const timerEl = document.getElementById("timer");
const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");
const categorySelect = document.getElementById("categorySelect");
const confettiCanvas = document.getElementById("confettiCanvas");
const ctx = confettiCanvas.getContext("2d");

let questions = [];
let currentIndex = 0;
let score = 0;
let timer;
let timeLeft = 15;

// Confetti
let confettiParticles = [];

function createConfetti() {
  for (let i = 0; i < 150; i++) {
    confettiParticles.push({
      x: Math.random() * confettiCanvas.width,
      y: Math.random() * confettiCanvas.height - confettiCanvas.height,
      r: Math.random() * 6 + 4,
      d: Math.random() * 50 + 10,
      color: `hsl(${Math.random() * 360}, 70%, 50%)`,
      tilt: Math.random() * 10 - 10
    });
  }
}

function drawConfetti() {
  ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  confettiParticles.forEach(p => {
    ctx.beginPath();
    ctx.lineWidth = p.r / 2;
    ctx.strokeStyle = p.color;
    ctx.moveTo(p.x + p.tilt + p.r / 4, p.y);
    ctx.lineTo(p.x + p.tilt, p.y + p.r);
    ctx.stroke();
  });
  updateConfetti();
}

function updateConfetti() {
  confettiParticles.forEach(p => {
    p.y += Math.cos(0.01 + p.d) + 3 + p.r / 2;
    p.x += Math.sin(0.01);
    if (p.y > confettiCanvas.height) {
      p.y = -10;
      p.x = Math.random() * confettiCanvas.width;
    }
  });
  requestAnimationFrame(drawConfetti);
}

// Fetch categories
fetch("https://opentdb.com/api_category.php")
  .then(res => res.json())
  .then(data => {
    data.trivia_categories.forEach(cat => {
      const option = document.createElement("option");
      option.value = cat.id;
      option.textContent = cat.name;
      categorySelect.appendChild(option);
    });
  });

// Shuffle
function shuffleArray(arr) {
  return arr.sort(() => Math.random() - 0.5);
}

// Fetch questions
async function fetchQuestions(category) {
  const res = await fetch(`https://opentdb.com/api.php?amount=10&type=multiple${category ? `&category=${category}` : ""}`);
  const data = await res.json();
  if (!data.results || data.results.length === 0) {
    alert("No questions found, fetching random ones.");
    return fetchQuestions();
  }
  return data.results.map(q => ({
    question: q.question,
    options: shuffleArray([...q.incorrect_answers, q.correct_answer]),
    answer: q.correct_answer,
  }));
}

// Start Quiz
startBtn.addEventListener("click", async () => {
  const cat = categorySelect.value;
  if (!cat) {
    alert("Select a category first!");
    return;
  }
  questions = await fetchQuestions(cat);
  currentIndex = 0;
  score = 0;
  tracker.innerHTML = "";
  leaderboardEl.innerHTML = "";
  confettiParticles = [];
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
  nextQuestion();
});

// Restart
restartBtn.addEventListener("click", () => {
  startBtn.click();
});

// Render Question
function nextQuestion() {
  if (currentIndex >= questions.length) {
    questionCard.innerHTML = `<h2>🎉 Quiz Finished! Score: ${score}/${questions.length}</h2>`;
    clearInterval(timer);
    saveLeaderboard();
    renderLeaderboard();
    createConfetti();
    drawConfetti();
    return;
  }

  const q = questions[currentIndex];
  questionCard.innerHTML = `<h2>${q.question}</h2>`;
  q.options.forEach(opt => {
    const btn = document.createElement("button");
    btn.innerHTML = opt;
    btn.onclick = () => selectAnswer(btn, q.answer);
    questionCard.appendChild(btn);
  });

  // Tracker
  const li = document.createElement("li");
  li.textContent = `Q${currentIndex + 1}`;
  tracker.appendChild(li);

  // Progress
  progressBar.style.width = `${(currentIndex / questions.length) * 100}%`;

  // Timer
  timeLeft = 15;
  timerEl.textContent = timeLeft;
  clearInterval(timer);
  timer = setInterval(() => {
    timeLeft--;
    timerEl.textContent = timeLeft;
    if (timeLeft <= 0) {
      clearInterval(timer);
      selectAnswer(null, q.answer);
    }
  }, 1000);
}

// Handle answer
function selectAnswer(btn, correct) {
  clearInterval(timer);
  const li = tracker.children[currentIndex];

  if (btn && btn.textContent === correct) {
    score++;
    if (btn) btn.classList.add("correct");
    li.classList.add("correct");
  } else {
    if (btn) btn.classList.add("wrong");
    li.classList.add("wrong");
  }

  currentIndex++;
  setTimeout(nextQuestion, 500);
}

// Leaderboard
function saveLeaderboard() {
  const lb = JSON.parse(localStorage.getItem("quizLeaderboard") || "[]");
  lb.push({ score, date: new Date().toLocaleString() });
  localStorage.setItem("quizLeaderboard", JSON.stringify(lb));
}

function renderLeaderboard() {
  const lb = JSON.parse(localStorage.getItem("quizLeaderboard") || "[]");
  leaderboardEl.innerHTML = "";
  lb.sort((a, b) => b.score - a.score).forEach(entry => {
    const li = document.createElement("li");
    li.textContent = `${entry.date}: ${entry.score}`;
    leaderboardEl.appendChild(li);
  });
}