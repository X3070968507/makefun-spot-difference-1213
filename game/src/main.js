// Twin Lanterns — a spot-the-difference hunt across three festival nights.
// Click either picture (or steer the magnifier with arrow keys and press
// Enter) to mark a difference. H = hint, P = pause, R = restart, 1-3 = level.

import { VIEW, PANEL, LEVELS, DIFFERENCES, WRONG_PENALTY_SECONDS, FIND_POINTS } from "./config.js";
import { drawScene } from "./scene.js";
import { unlockAudio, playFind, playWrong, playHint, playWin, playLose } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const shotMode = params.get("shot");

const state = {
  level: 0, found: new Set(), hints: 3, timeLeft: 0, score: 0,
  streak: 0, mistakes: 0, paused: false, over: false, won: false,
  cursor: { side: 0, u: 0.5, v: 0.5 }, cursorOn: false,
  hintId: null, hintUntil: 0, wrongMark: null, pulses: [], message: "",
  messageUntil: 0, lastTick: performance.now(),
};

function startLevel(index, keepScore = false) {
  state.level = Math.max(0, Math.min(LEVELS.length - 1, index));
  const lv = LEVELS[state.level];
  state.found = new Set();
  state.hints = lv.hints;
  state.timeLeft = lv.time;
  if (!keepScore) state.score = 0;
  state.streak = 0; state.mistakes = 0;
  state.paused = false; state.over = false; state.won = false;
  state.hintId = null; state.wrongMark = null; state.pulses = [];
  say(`${lv.name}: find ${lv.diffs.length} differences!`, 2600);
}

function say(text, ms = 1800) {
  state.message = text;
  state.messageUntil = performance.now() + ms;
}

const remaining = () => LEVELS[state.level].diffs.filter((id) => !state.found.has(id));

function markAt(side, u, v) {
  if (state.over || state.paused) return;
  unlockAudio();
  const lv = LEVELS[state.level];
  for (const id of lv.diffs) {
    if (state.found.has(id)) continue;
    const d = DIFFERENCES[id];
    const du = (u - d.x) * PANEL.w, dv = (v - d.y) * PANEL.h;
    if (Math.hypot(du, dv) <= d.r * PANEL.w) {
      state.found.add(id);
      state.streak += 1;
      const gained = FIND_POINTS + (state.streak - 1) * 25;
      const timeBonus = !shotMode && state.streak >= 3 ? 2 : 0;
      if (timeBonus) state.timeLeft += timeBonus;
      state.score += gained;
      state.pulses.push({ id, at: performance.now() });
      if (state.hintId === id) state.hintId = null;
      playFind(state.streak);
      const left = remaining().length;
      const bonusText = timeBonus ? ` · streak bonus +${timeBonus}s` : "";
      say(left ? `Found ${d.label}! +${gained}${bonusText} · ${left} to go` : `Found ${d.label}! +${gained}${bonusText}`, 2000);
      if (!left) finishLevel(true);
      return;
    }
  }
  // A miss: time penalty, streak reset, red X where clicked.
  state.mistakes += 1;
  state.streak = 0;
  state.timeLeft = Math.max(0, state.timeLeft - WRONG_PENALTY_SECONDS);
  state.wrongMark = { side, u, v, until: performance.now() + 650 };
  playWrong();
  say(`Not there — minus ${WRONG_PENALTY_SECONDS} seconds`, 1500);
  if (state.timeLeft <= 0) finishLevel(false);
}

function finishLevel(won) {
  state.over = true; state.won = won;
  if (won) {
    const bonus = Math.round(state.timeLeft) * 10;
    state.score += bonus;
    playWin();
    say(state.level < LEVELS.length - 1
      ? `Night cleared! Time bonus +${bonus}. Press Enter for the next night.`
      : `Festival complete! Time bonus +${bonus}. You are a Lantern Master!`, 6000);
  } else {
    playLose();
    say("The lanterns dim… time is up. Press R to try this night again.", 6000);
  }
}

function useHint() {
  if (state.over || state.paused || state.hints <= 0) return;
  const left = remaining();
  if (!left.length) return;
  unlockAudio();
  state.hints -= 1;
  state.hintId = left[Math.floor(Math.random() * left.length)];
  state.hintUntil = performance.now() + 2400;
  playHint();
  say(`Hint: look for ${DIFFERENCES[state.hintId].label}`, 2400);
}

// ---------- input ----------
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (VIEW.w / rect.width),
    y: (event.clientY - rect.top) * (VIEW.h / rect.height),
  };
}

const BUTTONS = [
  { id: "hint", x: 1010, y: 88, w: 118, h: 40, label: () => `Hint (${state.hints})` },
  { id: "pause", x: 1140, y: 88, w: 100, h: 40, label: () => (state.paused ? "Resume" : "Pause") },
  { id: "restart", x: 1010, y: 34, w: 118, h: 40, label: () => "Restart" },
  { id: "next", x: 1140, y: 34, w: 100, h: 40, label: () => "Next ▸" },
];

canvas.addEventListener("pointerdown", (event) => {
  unlockAudio();
  const { x, y } = canvasPoint(event);
  for (const b of BUTTONS) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      if (b.id === "hint") useHint();
      else if (b.id === "pause" && !state.over) state.paused = !state.paused;
      else if (b.id === "restart") startLevel(state.level);
      else if (b.id === "next") startLevel((state.level + 1) % LEVELS.length, true);
      return;
    }
  }
  for (let side = 0; side < 2; side++) {
    const px = side ? PANEL.rightX : PANEL.leftX;
    if (x >= px && x <= px + PANEL.w && y >= PANEL.y && y <= PANEL.y + PANEL.h) {
      state.cursor = { side, u: (x - px) / PANEL.w, v: (y - PANEL.y) / PANEL.h };
      markAt(side, state.cursor.u, state.cursor.v);
      return;
    }
  }
});

window.addEventListener("keydown", (event) => {
  const k = event.key.toLowerCase();
  const step = event.shiftKey ? 0.012 : 0.035;
  if (k.startsWith("arrow")) {
    state.cursorOn = true;
    if (k === "arrowleft") state.cursor.u -= step;
    if (k === "arrowright") state.cursor.u += step;
    if (k === "arrowup") state.cursor.v -= step * (PANEL.w / PANEL.h);
    if (k === "arrowdown") state.cursor.v += step * (PANEL.w / PANEL.h);
    state.cursor.u = Math.max(0, Math.min(1, state.cursor.u));
    state.cursor.v = Math.max(0, Math.min(1, state.cursor.v));
    event.preventDefault();
  } else if (k === "tab") {
    state.cursor.side = 1 - state.cursor.side; state.cursorOn = true;
    event.preventDefault();
  } else if (k === "enter" || k === " ") {
    if (state.over && state.won && state.level < LEVELS.length - 1) startLevel(state.level + 1, true);
    else markAt(state.cursor.side, state.cursor.u, state.cursor.v);
    event.preventDefault();
  } else if (k === "h") useHint();
  else if (k === "p" && !state.over) state.paused = !state.paused;
  else if (k === "r") startLevel(state.level);
  else if (["1", "2", "3"].includes(k)) startLevel(Number(k) - 1);
});

// ---------- drawing ----------
function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawHud(now) {
  const lv = LEVELS[state.level];
  const left = remaining().length;
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  bg.addColorStop(0, "#1b2150"); bg.addColorStop(1, "#10142e");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#ffd968";
  ctx.font = "bold 40px Georgia, serif";
  ctx.fillText("🏮 Twin Lanterns", 40, 56);
  ctx.fillStyle = "#cfd6ff";
  ctx.font = "19px Georgia, serif";
  ctx.fillText(`Night ${state.level + 1} of ${LEVELS.length} · ${lv.name} — the right picture hides the changes`, 42, 86);

  // Remaining counter: the number the whole game turns on.
  ctx.fillStyle = "#232a5e"; roundRect(700, 26, 280, 104, 14); ctx.fill();
  ctx.strokeStyle = "#f2c14e"; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 52px Georgia, serif";
  ctx.fillText(String(left), 770, 92);
  ctx.fillStyle = "#ffd968"; ctx.font = "bold 19px Georgia, serif";
  ctx.fillText(left === 1 ? "difference\nremains" : "differences\nremain", 885, 62);
  // Progress pips
  lv.diffs.forEach((id, i) => {
    const cx = 726 + i * 28, cy = 114;
    ctx.beginPath(); ctx.arc(cx, cy, 9, 0, 7);
    ctx.fillStyle = state.found.has(id) ? "#3ddc84" : "#454e8f"; ctx.fill();
    if (state.found.has(id)) {
      ctx.strokeStyle = "#0d3b22"; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(cx - 4, cy); ctx.lineTo(cx - 1, cy + 3.5); ctx.lineTo(cx + 4.5, cy - 3.5); ctx.stroke();
    }
  });

  // Timer bar + score
  const frac = Math.max(0, state.timeLeft / lv.time);
  ctx.fillStyle = "#232a5e"; roundRect(40, 102, 620, 26, 13); ctx.fill();
  ctx.fillStyle = frac < 0.22 ? "#ff5a4e" : frac < 0.45 ? "#ffb03a" : "#3ddc84";
  if (frac > 0) { roundRect(40, 102, Math.max(26, 620 * frac), 26, 13); ctx.fill(); }
  ctx.fillStyle = "#10142e"; ctx.font = "bold 17px Georgia, serif"; ctx.textAlign = "left";
  ctx.fillText(`⏱ ${Math.ceil(state.timeLeft)}s`, 54, 121);
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 20px Georgia, serif";
  ctx.fillText(`Score ${state.score}`, 445, 122);
  if (state.streak >= 2) {
    ctx.fillStyle = "#ffb03a";
    ctx.font = "bold 17px Georgia, serif";
    ctx.fillText(`🔥×${state.streak}`, 578, 122);
  }

  for (const b of BUTTONS) {
    ctx.fillStyle = "#2b3370"; roundRect(b.x, b.y, b.w, b.h, 10); ctx.fill();
    ctx.strokeStyle = "#f2c14e88"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "#ffe9a8"; ctx.font = "bold 17px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText(b.label(), b.x + b.w / 2, b.y + 26);
  }

  ctx.textAlign = "center"; ctx.fillStyle = "#aab4e8"; ctx.font = "16px Georgia, serif";
  ctx.fillText("Click either picture to mark a difference · arrows + Enter also work · H hint · P pause · R restart · 1–3 choose night", VIEW.w / 2, 700);

  if (now < state.messageUntil && state.message) {
    ctx.font = "bold 21px Georgia, serif";
    const w = ctx.measureText(state.message).width + 44;
    ctx.fillStyle = "rgba(16,20,46,.88)";
    roundRect(VIEW.w / 2 - w / 2, 630, w, 40, 20); ctx.fill();
    ctx.strokeStyle = "#f2c14e"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "#ffe9a8";
    ctx.fillText(state.message, VIEW.w / 2, 657);
  }
}

function drawMarkers(now) {
  const lv = LEVELS[state.level];
  for (const id of lv.diffs) {
    if (!state.found.has(id)) continue;
    const d = DIFFERENCES[id];
    const pulse = state.pulses.find((p) => p.id === id);
    const age = pulse ? (now - pulse.at) / 600 : 1;
    for (const px of [PANEL.leftX, PANEL.rightX]) {
      const cx = px + d.x * PANEL.w, cy = PANEL.y + d.y * PANEL.h;
      const r = d.r * PANEL.w * (age < 1 ? 1 + (1 - age) * 0.9 : 1);
      ctx.strokeStyle = "#3ddc84"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(cx, cy, r + 4, 0, 7); ctx.stroke();
      ctx.fillStyle = "#3ddc84";
      ctx.beginPath(); ctx.arc(cx + r * 0.72, cy - r * 0.72, 11, 0, 7); ctx.fill();
      ctx.strokeStyle = "#0d3b22"; ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cx + r * 0.72 - 5, cy - r * 0.72);
      ctx.lineTo(cx + r * 0.72 - 1.5, cy - r * 0.72 + 4);
      ctx.lineTo(cx + r * 0.72 + 5.5, cy - r * 0.72 - 4);
      ctx.stroke();
    }
  }
  // Hint ring breathing on both panels
  if (state.hintId && now < state.hintUntil) {
    const d = DIFFERENCES[state.hintId];
    const r = d.r * PANEL.w * (1.25 + 0.18 * Math.sin(now / 160));
    for (const px of [PANEL.leftX, PANEL.rightX]) {
      ctx.strokeStyle = "#ffd23a"; ctx.lineWidth = 3.5;
      ctx.setLineDash([9, 7]);
      ctx.beginPath(); ctx.arc(px + d.x * PANEL.w, PANEL.y + d.y * PANEL.h, r, 0, 7); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  // Wrong-click X
  if (state.wrongMark && now < state.wrongMark.until) {
    const px = state.wrongMark.side ? PANEL.rightX : PANEL.leftX;
    const cx = px + state.wrongMark.u * PANEL.w, cy = PANEL.y + state.wrongMark.v * PANEL.h;
    ctx.strokeStyle = "#ff5a4e"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy - 14); ctx.lineTo(cx + 14, cy + 14);
    ctx.moveTo(cx + 14, cy - 14); ctx.lineTo(cx - 14, cy + 14);
    ctx.stroke();
  }
  // Keyboard magnifier
  if (state.cursorOn && !state.over) {
    const px = state.cursor.side ? PANEL.rightX : PANEL.leftX;
    const cx = px + state.cursor.u * PANEL.w, cy = PANEL.y + state.cursor.v * PANEL.h;
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy, 26, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 18, cy + 18); ctx.lineTo(cx + 36, cy + 36); ctx.stroke();
    ctx.fillStyle = "#ffd23a";
    ctx.beginPath(); ctx.arc(cx, cy, 3, 0, 7); ctx.fill();
  }
}

function drawOverlay() {
  if (!state.paused && !state.over) return;
  ctx.fillStyle = "rgba(10,13,36,.62)";
  ctx.fillRect(PANEL.leftX, PANEL.y, PANEL.rightX + PANEL.w - PANEL.leftX, PANEL.h);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd968"; ctx.font = "bold 54px Georgia, serif";
  const title = state.paused ? "Paused" : state.won ? "🎉 Night Cleared!" : "🌙 Time's Up";
  ctx.fillText(title, VIEW.w / 2, 372);
  ctx.fillStyle = "#ffffff"; ctx.font = "23px Georgia, serif";
  const sub = state.paused
    ? "Press P or Resume to keep hunting."
    : state.won
      ? `All ${LEVELS[state.level].diffs.length} differences found · Score ${state.score} · ${Math.ceil(state.timeLeft)}s to spare`
      : `${remaining().length} difference${remaining().length === 1 ? "" : "s"} stayed hidden · Score ${state.score}`;
  ctx.fillText(sub, VIEW.w / 2, 416);
  ctx.fillStyle = "#cfd6ff"; ctx.font = "19px Georgia, serif";
  ctx.fillText(state.won && state.level < LEVELS.length - 1
    ? "Press Enter for the next night — more differences, less time."
    : "Press R to play this night again, or 1–3 to choose a night.", VIEW.w / 2, 452);
}

function frame(now) {
  const dt = Math.min(0.1, (now - state.lastTick) / 1000);
  state.lastTick = now;
  if (!state.paused && !state.over && !shotMode) {
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) { state.timeLeft = 0; finishLevel(false); }
  }
  const lv = LEVELS[state.level];
  drawHud(now);
  drawScene(ctx, PANEL.leftX, PANEL.y, PANEL.w, PANEL.h, lv, new Set());
  drawScene(ctx, PANEL.rightX, PANEL.y, PANEL.w, PANEL.h, lv, new Set(lv.diffs));
  ctx.font = "bold 15px Georgia, serif"; ctx.textAlign = "center";
  for (const [label, cx] of [["ORIGINAL", PANEL.leftX + PANEL.w / 2], ["CHANGED — spot what differs", PANEL.rightX + PANEL.w / 2]]) {
    const w = ctx.measureText(label).width + 28;
    ctx.fillStyle = "rgba(16,20,46,.82)";
    roundRect(cx - w / 2, PANEL.y + 8, w, 26, 13); ctx.fill();
    ctx.fillStyle = "#ffe9a8";
    ctx.fillText(label, cx, PANEL.y + 26);
  }
  drawMarkers(now);
  drawOverlay();
  requestAnimationFrame(frame);
}

// Screenshot staging (?shot=play|deep|win|fresh): real game state, frozen clock.
startLevel(Number(params.get("level") || 2) - 1);
if (shotMode) {
  const lv = LEVELS[state.level];
  const preFind = { play: 3, deep: 4, win: lv.diffs.length, fresh: 0 }[shotMode] ?? 0;
  lv.diffs.slice(0, preFind).forEach((id, i) => {
    state.found.add(id);
    state.pulses.push({ id, at: performance.now() - 5000 - i });
  });
  state.score = preFind * 125;
  state.streak = Math.min(preFind, 3);
  state.timeLeft = Math.round(lv.time * 0.62);
  if (shotMode === "win") { state.over = true; state.won = true; }
  state.message = shotMode === "win" ? "" : `Found ${preFind} — ${remaining().length} differences still hide in the festival night`;
  state.messageUntil = performance.now() + 60000;
}
requestAnimationFrame(frame);
