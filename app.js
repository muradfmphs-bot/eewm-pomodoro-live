const FOCUS_SECONDS = 25 * 60;
const BREAK_SECONDS = 5 * 60;
const ROUNDS_STORAGE_KEY = "eeewm_pomodoro_rounds_v1";
const CHALLENGE_STORAGE_KEY = "eeewm_pomodoro_challenge_v1";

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

// Challenge DOM
const challengeSetupEl = document.getElementById("challengeSetup");
const challengeActiveEl = document.getElementById("challengeActive");
const challengeGridEl = document.getElementById("challengeGrid");
const challengeSummaryEl = document.getElementById("challengeSummary");
const resetChallengeBtn = document.getElementById("resetChallengeBtn");

// Calendar DOM
const prevMonthBtn = document.getElementById("prevMonthBtn");
const nextMonthBtn = document.getElementById("nextMonthBtn");
const calMonthEnEl = document.getElementById("calMonthEn");
const calMonthSubEl = document.getElementById("calMonthSub");
const calGridEl = document.getElementById("calGrid");

let mode = "focus";
let remainingSeconds = FOCUS_SECONDS;
let isRunning = false;
let endTimestamp = null;
let rafId = null;
let focusCountedInCurrentSession = false;

const todayRef = new Date();
let calYear = todayRef.getFullYear();
let calMonth = todayRef.getMonth();

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
function toBnDigits(num) {
  return String(num).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function loadRounds() {
  try {
    const raw = localStorage.getItem(ROUNDS_STORAGE_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.date === getTodayKey() && typeof parsed.rounds === "number") {
      return parsed.rounds;
    }
  } catch (_) {}
  return 0;
}

let completedRounds = loadRounds();

function saveRounds() {
  try {
    localStorage.setItem(
      ROUNDS_STORAGE_KEY,
      JSON.stringify({ date: getTodayKey(), rounds: completedRounds })
    );
  } catch (_) {}
}

function formatTime(totalSec) {
  const safe = Math.max(0, Math.ceil(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function playBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 880;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    setTimeout(() => {
      osc.stop();
      ctx.close();
    }, 350);
  } catch (_) {}
}

function render() {
  modeLabel.textContent = mode === "focus" ? "FOCUS" : "BREAK";
  roundLabel.textContent = `ROUND: ${completedRounds}`;
  timeDisplay.textContent = formatTime(remainingSeconds);
  toggleBtn.textContent = isRunning ? "Pause" : "Start";
  modeBtn.textContent = mode === "focus" ? "5m Break" : "25m Focus";
  document.title = `${formatTime(remainingSeconds)} · R${completedRounds}`;
}

function stopLoop() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

function switchMode(nextMode) {
  isRunning = false;
  endTimestamp = null;
  focusCountedInCurrentSession = false;
  stopLoop();
  mode = nextMode;
  remainingSeconds = mode === "focus" ? FOCUS_SECONDS : BREAK_SECONDS;
  render();
}

function completeCurrentCycle() {
  if (mode === "focus" && !focusCountedInCurrentSession) {
    focusCountedInCurrentSession = true;
    completedRounds += 1;
    saveRounds();
  }
  remainingSeconds = 0;
  isRunning = false;
  endTimestamp = null;
  stopLoop();
  render();
  playBeep();
  if (navigator.vibrate) navigator.vibrate([250, 120, 250]);
}

function tick() {
  if (!isRunning || !endTimestamp) return;
  const diff = (endTimestamp - Date.now()) / 1000;

  if (diff <= 0) {
    completeCurrentCycle();
    return;
  }

  remainingSeconds = diff;
  render();
  rafId = requestAnimationFrame(tick);
}

toggleBtn.addEventListener("click", () => {
  if (isRunning) {
    remainingSeconds = Math.max(0, (endTimestamp - Date.now()) / 1000);
    isRunning = false;
    endTimestamp = null;
    stopLoop();
    render();
  } else {
    if (remainingSeconds <= 0) {
      remainingSeconds = mode === "focus" ? FOCUS_SECONDS : BREAK_SECONDS;
      focusCountedInCurrentSession = false;
    }
    endTimestamp = Date.now() + remainingSeconds * 1000;
    isRunning = true;
    render();
    tick();
  }
});

modeBtn.addEventListener("click", () => {
  switchMode(mode === "focus" ? "break" : "focus");
});

resetBtn.addEventListener("click", () => {
  switchMode(mode);
});

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    const latest = loadRounds();
    if (latest !== completedRounds && !isRunning) {
      completedRounds = latest;
      render();
    }
    if (isRunning) {
      tick();
    }
  }
});

// ==================== BANGLA & HIJRI DATE HELPERS ====================
function isLeapYear(y) {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

function getBanglaDateParts(now) {
  const gYear = now.getFullYear();
  const gMonth = now.getMonth();
  const gDate = now.getDate();

  const banglaMonths = [
    "বৈশাখ",
    "জ্যৈষ্ঠ",
    "আষাঢ়",
    "শ্রাবণ",
    "ভাদ্র",
    "আশ্বিন",
    "কার্তিক",
    "অগ্রহায়ণ",
    "পৌষ",
    "মাঘ",
    "ফাল্গুন",
    "চৈত্র",
  ];

  const startOfNewYear = new Date(gYear, 3, 14);
  const current = new Date(gYear, gMonth, gDate);

  let bYear = gYear - 593;
  let refDate = startOfNewYear;
  let falgunDays = isLeapYear(gYear + 1) ? 30 : 29;

  if (current < startOfNewYear) {
    bYear = gYear - 594;
    refDate = new Date(gYear - 1, 3, 14);
    falgunDays = isLeapYear(gYear) ? 30 : 29;
  }

  const monthLengths = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, falgunDays, 30];
  let dayDiff = Math.floor((current - refDate) / (1000 * 60 * 60 * 24));
  let bMonthIndex = 0;

  for (let i = 0; i < monthLengths.length; i++) {
    if (dayDiff < monthLengths[i]) {
      bMonthIndex = i;
      break;
    }
    dayDiff -= monthLengths[i];
  }

  const bDay = dayDiff + 1;
  return {
    day: bDay,
    dayBn: toBnDigits(bDay),
    monthName: banglaMonths[bMonthIndex],
    yearBn: toBnDigits(bYear),
  };
}

function getBanglaDateString(now) {
  const p = getBanglaDateParts(now);
  return `${p.dayBn} ${p.monthName}, ${p.yearBn} বঙ্গাব্দ`;
}

function getHijriPartsInBangla(now) {
  const calendarOptions = ["bn-BD-u-ca-islamic-umalqura", "bn-BD-u-ca-islamic"];
  for (const locale of calendarOptions) {
    try {
      const parts = new Intl.DateTimeFormat(locale, {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).formatToParts(now);
      const day = parts.find((p) => p.type === "day")?.value || "";
      const month = parts.find((p) => p.type === "month")?.value || "";
      const year = parts.find((p) => p.type === "year")?.value || "";
      if (month && year) {
        return { day, month, year };
      }
    } catch (_) {}
  }
  return { day: "", month: "", year: "" };
}

function getHijriInBanglaString(now) {
  const p = getHijriPartsInBangla(now);
  if (p.month && p.year) {
    return `${p.month}, ${p.year} হিজরি`;
  }
  return "";
}

// ==================== ANALOG CLOCK ====================
function buildClockTicks() {
  if (!clockTicksEl) return;
  const ns = "http://www.w3.org/2000/svg";
  for (let i = 0; i < 60; i++) {
    const angle = (i * 6 * Math.PI) / 180;
    const isQuarter = i % 15 === 0;
    const isMajor = i % 5 === 0;
    const rOuter = 50.5;
    const rInner = isQuarter ? 41.5 : isMajor ? 44 : 47.5;
    const x1 = 60 + rInner * Math.sin(angle);
    const y1 = 60 - rInner * Math.cos(angle);
    const x2 = 60 + rOuter * Math.sin(angle);
    const y2 = 60 - rOuter * Math.cos(angle);

    const line = document.createElementNS(ns, "line");
    line.setAttribute("x1", x1.toFixed(2));
    line.setAttribute("y1", y1.toFixed(2));
    line.setAttribute("x2", x2.toFixed(2));
    line.setAttribute("y2", y2.toFixed(2));
    line.setAttribute(
      "class",
      isQuarter ? "tick-quarter" : isMajor ? "tick-major" : "tick-minor"
    );
    clockTicksEl.appendChild(line);
  }
}

function updateAnalogClock(now) {
  const sec = now.getSeconds() + now.getMilliseconds() / 1000;
  const min = now.getMinutes() + sec / 60;
  const hr = (now.getHours() % 12) + min / 60;

  secondHandEl.setAttribute("transform", `rotate(${(sec * 6).toFixed(2)} 60 60)`);
  minuteHandEl.setAttribute("transform", `rotate(${(min * 6).toFixed(2)} 60 60)`);
  hourHandEl.setAttribute("transform", `rotate(${(hr * 30).toFixed(2)} 60 60)`);
}

function updateDates(now) {
  try {
    dateEnEl.textContent = new Intl.DateTimeFormat("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(now);
  } catch (_) {
    dateEnEl.textContent = now.toDateString();
  }
  dateBnEl.textContent = getBanglaDateString(now);
  dateArEl.textContent = getHijriInBanglaString(now);
}

// ==================== DAILY CHALLENGE TRACKER ====================
function loadChallenge() {
  try {
    const raw = localStorage.getItem(CHALLENGE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.totalDays === "number" && Array.isArray(parsed.doneDays)) {
        return parsed;
      }
    }
  } catch (_) {}
  return null;
}

function saveChallenge(state) {
  try {
    if (!state) {
      localStorage.removeItem(CHALLENGE_STORAGE_KEY);
    } else {
      localStorage.setItem(CHALLENGE_STORAGE_KEY, JSON.stringify(state));
    }
  } catch (_) {}
}

let challengeState = loadChallenge();

function renderChallenge() {
  if (!challengeState) {
    challengeSetupEl.classList.remove("hidden");
    challengeActiveEl.classList.add("hidden");
    challengeSummaryEl.textContent = "";
    return;
  }

  challengeSetupEl.classList.add("hidden");
  challengeActiveEl.classList.remove("hidden");

  const doneCount = challengeState.doneDays.length;
  challengeSummaryEl.textContent = `${doneCount}/${challengeState.totalDays} Done`;

  challengeGridEl.innerHTML = "";
  for (let d = 1; d <= challengeState.totalDays; d++) {
    const isDone = challengeState.doneDays.includes(d);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = isDone ? "day-box done" : "day-box";
    btn.innerHTML = `<span>Day ${d}</span><span class="check-mark">${isDone ? "✓" : "○"}</span>`;
    btn.addEventListener("click", () => {
      if (challengeState.doneDays.includes(d)) {
        challengeState.doneDays = challengeState.doneDays.filter((x) => x !== d);
      } else {
        challengeState.doneDays.push(d);
      }
      saveChallenge(challengeState);
      renderChallenge();
    });
    challengeGridEl.appendChild(btn);
  }
}

document.querySelectorAll(".chip-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const days = Number(btn.dataset.days);
    challengeState = { totalDays: days, doneDays: [] };
    saveChallenge(challengeState);
    renderChallenge();
  });
});

resetChallengeBtn.addEventListener("click", () => {
  challengeState = null;
  saveChallenge(null);
  renderChallenge();
});

// ==================== 3-LANGUAGE CALENDAR ====================
function renderCalendar(year, month) {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const daysInMonth = lastDay.getDate();
  const startWeekday = firstDay.getDay();

  calMonthEnEl.textContent = new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
  }).format(firstDay);

  const bnFirst = getBanglaDateParts(firstDay);
  const bnLast = getBanglaDateParts(lastDay);
  const bnMonthLabel =
    bnFirst.monthName === bnLast.monthName
      ? `${bnFirst.monthName} ${bnFirst.yearBn}`
      : `${bnFirst.monthName}–${bnLast.monthName} ${bnLast.yearBn}`;

  const hijriFirst = getHijriPartsInBangla(firstDay);
  const hijriLast = getHijriPartsInBangla(lastDay);
  const hijriMonthLabel =
    hijriFirst.month && hijriLast.month
      ? hijriFirst.month === hijriLast.month
        ? `${hijriFirst.month} ${hijriFirst.year}`
        : `${hijriFirst.month}–${hijriLast.month} ${hijriLast.year}`
      : "";

  calMonthSubEl.textContent = hijriMonthLabel
    ? `${bnMonthLabel}  |  ${hijriMonthLabel}`
    : bnMonthLabel;

  calGridEl.innerHTML = "";

  for (let i = 0; i < startWeekday; i++) {
    const empty = document.createElement("div");
    empty.className = "cal-cell empty";
    calGridEl.appendChild(empty);
  }

  const now = new Date();
  for (let day = 1; day <= daysInMonth; day++) {
    const dObj = new Date(year, month, day);
    const isToday =
      dObj.getFullYear() === now.getFullYear() &&
      dObj.getMonth() === now.getMonth() &&
      dObj.getDate() === now.getDate();

    const bn = getBanglaDateParts(dObj);
    const ar = getHijriPartsInBangla(dObj);

    const cell = document.createElement("div");
    cell.className = isToday ? "cal-cell today" : "cal-cell";
    cell.innerHTML = `
      <div class="cal-num-en">${day}</div>
      <div class="cal-sub-row">
        <span class="cal-num-bn">${bn.dayBn}</span>
        <span class="cal-num-ar">${ar.day || ""}</span>
      </div>
    `;
    calGridEl.appendChild(cell);
  }
}

prevMonthBtn.addEventListener("click", () => {
  calMonth -= 1;
  if (calMonth < 0) {
    calMonth = 11;
    calYear -= 1;
  }
  renderCalendar(calYear, calMonth);
});

nextMonthBtn.addEventListener("click", () => {
  calMonth += 1;
  if (calMonth > 11) {
    calMonth = 0;
    calYear += 1;
  }
  renderCalendar(calYear, calMonth);
});

function startClockLoop() {
  const step = () => {
    const now = new Date();
    updateAnalogClock(now);
    updateDates(now);
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

buildClockTicks();
render();
renderChallenge();
renderCalendar(calYear, calMonth);
startClockLoop();
