const FOCUS_SECONDS = 25 * 60;
const BREAK_SECONDS = 5 * 60;
const ROUNDS_STORAGE_KEY = "eeewm_pomodoro_rounds_v1";
const CHALLENGES_STORAGE_KEY = "eeewm_pomodoro_challenges_v2";

const DAILY_QUOTES = [
  "Never give up.",
  "Stay sharp.",
  "One round at a time.",
  "Focus wins.",
  "Small steps matter.",
  "Finish strong.",
  "Quiet mind, clear work."
];

const modeLabel = document.getElementById("modeLabel");
const roundLabel = document.getElementById("roundLabel");
const timeDisplay = document.getElementById("timeDisplay");
const toggleBtn = document.getElementById("toggleBtn");
const modeBtn = document.getElementById("modeBtn");
const resetBtn = document.getElementById("resetBtn");

const dateEnEl = document.getElementById("dateEn");
const dateBnEl = document.getElementById("dateBn");
const dateArEl = document.getElementById("dateAr");

const clockTicksEl = document.getElementById("clockTicks");
const hourHandEl = document.getElementById("hourHand");
const minuteHandEl = document.getElementById("minuteHand");
const secondHandEl = document.getElementById("secondHand");

const workModeBtn = document.getElementById("workModeBtn");
const workModeOverlay = document.getElementById("workModeOverlay");
const exitWorkModeBtn = document.getElementById("exitWorkModeBtn");
const wmRotateBtn = document.getElementById("wmRotateBtn");
const wmModeLabel = document.getElementById("wmModeLabel");
const wmTimeDisplay = document.getElementById("wmTimeDisplay");
const wmStartBtn = document.getElementById("wmStartBtn");
const wmRestartBtn = document.getElementById("wmRestartBtn");
const wmBreakBtn = document.getElementById("wmBreakBtn");

let mode = "focus"; // "focus" | "break"
let remainingSeconds = FOCUS_SECONDS;
let isRunning = false;
let timerId = null;
let autoLoop = false;
let rounds = Number(localStorage.getItem(ROUNDS_STORAGE_KEY) || "0");

// Offline Web Audio Sound Cue
let audioCtx = null;
function playCue(type = "start") {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    audioCtx = audioCtx || new AudioCtx();
    if (audioCtx.state === "suspended") audioCtx.resume();

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const tones = {
      start: [523.25, 659.25],
      stop: [392.0, 293.66],
      done: [587.33, 880.0]
    };
    const [f1, f2] = tones[type] || tones.start;

    osc.type = "sine";
    osc.frequency.setValueAtTime(f1, now);
    osc.frequency.exponentialRampToValueAtTime(f2, now + 0.18);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.12, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  } catch (_) {}
}

function formatTime(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function renderTimer() {
  const formatted = formatTime(remainingSeconds);
  timeDisplay.textContent = formatted;
  wmTimeDisplay.textContent = formatted;

  modeLabel.textContent = mode === "focus" ? "FOCUS 25M" : "BREAK 5M";
  wmModeLabel.textContent = mode === "focus" ? "FOCUS • AUTO LOOP" : "BREAK 5M • AUTO LOOP";
  roundLabel.textContent = `ROUND ${rounds}`;

  toggleBtn.textContent = isRunning ? "Pause" : "Start";
  wmStartBtn.textContent = isRunning ? "Pause" : "Start";

  modeBtn.textContent = mode === "focus" ? "5m Break" : "25m Focus";
  wmBreakBtn.textContent = mode === "focus" ? "5m Break" : "25m Focus";
}

function stopTimer() {
  isRunning = false;
  clearInterval(timerId);
  timerId = null;
  renderTimer();
}

function startTimer() {
  if (isRunning) return;
  isRunning = true;
  clearInterval(timerId);
  timerId = setInterval(() => {
    remainingSeconds -= 1;
    if (remainingSeconds <= 0) {
      playCue("done");
      if (mode === "focus") {
        rounds += 1;
        localStorage.setItem(ROUNDS_STORAGE_KEY, String(rounds));
        mode = "break";
        remainingSeconds = BREAK_SECONDS;
      } else {
        mode = "focus";
        remainingSeconds = FOCUS_SECONDS;
      }
      if (!autoLoop && !workModeOverlay.hidden) {
        autoLoop = true;
      }
      renderTimer();
      return;
    }
    renderTimer();
  }, 1000);
  renderTimer();
}

function toggleRun() {
  if (isRunning) {
    playCue("stop");
    stopTimer();
  } else {
    playCue("start");
    startTimer();
  }
}

function resetCurrentMode() {
  stopTimer();
  remainingSeconds = mode === "focus" ? FOCUS_SECONDS : BREAK_SECONDS;
  playCue("stop");
  renderTimer();
}

function switchModeAndStart(autoStart = false) {
  mode = mode === "focus" ? "break" : "focus";
  remainingSeconds = mode === "focus" ? FOCUS_SECONDS : BREAK_SECONDS;
  if (autoStart) {
    playCue("start");
    isRunning = false;
    startTimer();
  } else {
    stopTimer();
  }
}

toggleBtn.addEventListener("click", toggleRun);
resetBtn.addEventListener("click", resetCurrentMode);
modeBtn.addEventListener("click", () => switchModeAndStart(false));

// Work Mode & Rotate Controls
workModeBtn.addEventListener("click", async () => {
  autoLoop = true;
  workModeOverlay.hidden = false;
  document.body.classList.add("work-mode-active");
  try {
    if (document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen();
    } else if (document.documentElement.webkitRequestFullscreen) {
      document.documentElement.webkitRequestFullscreen();
    }
  } catch (_) {}
  playCue("start");
  renderTimer();
});

exitWorkModeBtn.addEventListener("click", async () => {
  workModeOverlay.hidden = true;
  workModeOverlay.classList.remove("is-rotated");
  wmRotateBtn.textContent = "Rotate";
  document.body.classList.remove("work-mode-active");
  try {
    if (document.fullscreenElement && document.exitFullscreen) {
      await document.exitFullscreen();
    } else if (document.webkitFullscreenElement && document.webkitExitFullscreen) {
      document.webkitExitFullscreen();
    }
  } catch (_) {}
  try {
    if (screen.orientation && screen.orientation.unlock) {
      screen.orientation.unlock();
    }
  } catch (_) {}
  playCue("stop");
});

wmRotateBtn.addEventListener("click", async () => {
  const rotated = workModeOverlay.classList.toggle("is-rotated");
  wmRotateBtn.textContent = rotated ? "Portrait" : "Rotate";
  try {
    if (rotated && screen.orientation && screen.orientation.lock) {
      await screen.orientation.lock("landscape");
    } else if (!rotated && screen.orientation && screen.orientation.unlock) {
      screen.orientation.unlock();
    }
  } catch (_) {}
});

wmStartBtn.addEventListener("click", () => {
  autoLoop = true;
  toggleRun();
});

wmRestartBtn.addEventListener("click", resetCurrentMode);

wmBreakBtn.addEventListener("click", () => {
  autoLoop = true;
  switchModeAndStart(true);
});

// Daily Motivational Quote
function renderDailyQuote() {
  const el = document.getElementById("dailyQuote");
  if (!el) return;
  const d = new Date();
  const seed = d.getFullYear() * 1000 + (d.getMonth() + 1) * 31 + d.getDate();
  el.textContent = DAILY_QUOTES[seed % DAILY_QUOTES.length];
}

// Analog Clock & 3-Language Dates
function buildClockTicks() {
  clockTicksEl.innerHTML = "";
  for (let i = 0; i < 60; i++) {
    const t = document.createElement("div");
    t.className = i % 5 === 0 ? "tick major" : "tick";
    t.style.transform = `translateX(-50%) rotate(${i * 6}deg)`;
    clockTicksEl.appendChild(t);
  }
}

function updateClockAndDates() {
  const now = new Date();
  const sec = now.getSeconds();
  const min = now.getMinutes();
  const hr = now.getHours() % 12;

  secondHandEl.style.transform = `rotate(${sec * 6}deg)`;
  minuteHandEl.style.transform = `rotate(${min * 6 + sec * 0.1}deg)`;
  hourHandEl.style.transform = `rotate(${hr * 30 + min * 0.5}deg)`;

  dateEnEl.textContent = new Intl.DateTimeFormat("en-GB", {
    weekday: "short", day: "numeric", month: "long", year: "numeric"
  }).format(now);

  try {
    dateBnEl.textContent = new Intl.DateTimeFormat("bn-BD", {
      weekday: "long", day: "numeric", month: "long", year: "numeric"
    }).format(now);
  } catch (_) {
    dateBnEl.textContent = now.toLocaleDateString("bn-BD");
  }

  try {
    dateArEl.textContent = new Intl.DateTimeFormat("en-u-ca-islamic", {
      day: "numeric", month: "long", year: "numeric"
    }).format(now);
  } catch (_) {
    dateArEl.textContent = "";
  }
}

// Multiple Named Challenges
function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function loadChallenges() {
  try {
    return JSON.parse(localStorage.getItem(CHALLENGES_STORAGE_KEY) || "[]");
  } catch (_) {
    return [];
  }
}

function saveChallenges(list) {
  localStorage.setItem(CHALLENGES_STORAGE_KEY, JSON.stringify(list));
}

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

function renderChallenges() {
  const listEl = document.getElementById("challengeList");
  const list = loadChallenges();
  const today = getTodayKey();

  if (!list.length) {
    listEl.innerHTML = `<p class="empty-note">No active challenges yet. Add one above!</p>`;
    return;
  }

  listEl.innerHTML = list.map((ch) => {
    const doneToday = ch.lastCompletedDate === today;
    const pct = Math.min(100, Math.round((ch.completedDays / ch.targetDays) * 100));
    return `
      <div class="challenge-card" data-id="${ch.id}">
        <div class="challenge-card-head">
          <strong>${escapeHtml(ch.name)}</strong>
          <span class="sub">${ch.completedDays}/${ch.targetDays} days (${pct}%)</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${pct}%"></div>
        </div>
        <div class="challenge-actions">
          <button type="button" class="btn btn-sm btn-primary ch-done" ${doneToday ? "disabled" : ""}>
            ${doneToday ? "Done Today" : "Complete Today"}
          </button>
          <button type="button" class="btn btn-sm ch-del">Delete</button>
        </div>
      </div>
    `;
  }).join("");
}

function setupChallenges() {
  const form = document.getElementById("challengeForm");
  const nameInput = document.getElementById("challengeNameInput");
  const daysInput = document.getElementById("challengeDaysInput");
  const listEl = document.getElementById("challengeList");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = nameInput.value.trim();
    const targetDays = Number(daysInput.value) || 30;
    if (!name) return;

    const list = loadChallenges();
    list.unshift({
      id: String(Date.now()),
      name,
      targetDays,
      completedDays: 0,
      lastCompletedDate: null
    });
    saveChallenges(list);
    nameInput.value = "";
    playCue("start");
    renderChallenges();
  });

  listEl.addEventListener("click", (e) => {
    const card = e.target.closest(".challenge-card");
    if (!card) return;
    const id = card.dataset.id;
    const today = getTodayKey();
    let list = loadChallenges();

    if (e.target.classList.contains("ch-done")) {
      list = list.map((ch) => {
        if (ch.id !== id || ch.lastCompletedDate === today) return ch;
        return {
          ...ch,
          completedDays: Math.min(ch.targetDays, ch.completedDays + 1),
          lastCompletedDate: today
        };
      });
      saveChallenges(list);
      playCue("done");
      renderChallenges();
    }

    if (e.target.classList.contains("ch-del")) {
      list = list.filter((ch) => ch.id !== id);
      saveChallenges(list);
      playCue("stop");
      renderChallenges();
    }
  });

  renderChallenges();
}

// Dynamic 3-Language Monthly Calendar
let calCursor = new Date();
const calendarTitle = document.getElementById("calendarTitle");
const calendarGrid = document.getElementById("calendarGrid");

function formatDayShort(dateObj, locale, options) {
  try {
    return new Intl.DateTimeFormat(locale, options).format(dateObj);
  } catch (_) {
    return "";
  }
}

function renderCalendar() {
  const year = calCursor.getFullYear();
  const month = calCursor.getMonth();
  calendarTitle.textContent = new Intl.DateTimeFormat("en-US", {
    month: "long", year: "numeric"
  }).format(new Date(year, month, 1));

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();
  const today = new Date();

  const cells = [];
  for (let i = firstDay - 1; i >= 0; i--) {
    cells.push({ date: new Date(year, month - 1, prevMonthDays - i), other: true });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ date: new Date(year, month, d), other: false });
  }
  while (cells.length % 7 !== 0) {
    const nextD = cells.length - (firstDay + daysInMonth) + 1;
    cells.push({ date: new Date(year, month + 1, nextD), other: true });
  }

  calendarGrid.innerHTML = cells.map(({ date, other }) => {
    const isToday =
      date.getFullYear() === today.getFullYear() &&
      date.getMonth() === today.getMonth() &&
      date.getDate() === today.getDate();

    const enDay = date.getDate();
    const bnDay = formatDayShort(date, "bn-BD", { day: "numeric" });
    const arDay = formatDayShort(date, "en-u-ca-islamic", { day: "numeric" });

    return `
      <div class="cal-cell ${other ? "other-month" : ""} ${isToday ? "today" : ""}">
        <span class="cal-en">${enDay}</span>
        <span class="cal-bn">${bnDay}</span>
        <span class="cal-ar">${arDay}</span>
      </div>
    `;
  }).join("");
}

document.getElementById("prevMonthBtn").addEventListener("click", () => {
  calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() - 1, 1);
  renderCalendar();
});
document.getElementById("nextMonthBtn").addEventListener("click", () => {
  calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() + 1, 1);
  renderCalendar();
});
document.getElementById("todayBtn").addEventListener("click", () => {
  calCursor = new Date();
  renderCalendar();
});

// Init
buildClockTicks();
updateClockAndDates();
setInterval(updateClockAndDates, 1000);
renderDailyQuote();
renderTimer();
setupChallenges();
renderCalendar();
