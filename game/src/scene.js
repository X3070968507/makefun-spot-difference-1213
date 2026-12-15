// Procedural harbour-festival scene. drawScene paints one picture panel;
// `changed` is the set of difference ids whose altered form this panel
// shows (empty for the left/original panel). Everything is canvas shapes:
// no images, no network, identical layout on both sides.

function mulberry(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function drawScene(ctx, px, py, pw, ph, level, changed) {
  const X = (u) => px + u * pw;
  const Y = (v) => py + v * ph;
  const S = pw / 580; // shape scale
  const rnd = mulberry(20261215);
  ctx.save();
  ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();

  // Sky
  const sky = ctx.createLinearGradient(0, py, 0, Y(0.78));
  sky.addColorStop(0, level.sky[0]); sky.addColorStop(0.62, level.sky[1]); sky.addColorStop(1, level.sky[2]);
  ctx.fillStyle = sky; ctx.fillRect(px, py, pw, ph * 0.8);

  // Stars (same seeded field both panels)
  for (let i = 0; i < 90; i++) {
    const sx = rnd(), sy = rnd() * 0.45, sr = 0.8 + rnd() * 1.6;
    ctx.globalAlpha = 0.35 + rnd() * 0.6;
    ctx.fillStyle = "#fff7d6";
    ctx.beginPath(); ctx.arc(X(sx), Y(sy), sr * S, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Moon — difference: full gold moon vs pale crescent
  const mx = X(0.825), my = Y(0.15), mr = 30 * S;
  const glow = ctx.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 3.2);
  glow.addColorStop(0, "rgba(255,236,170,.55)"); glow.addColorStop(1, "rgba(255,236,170,0)");
  ctx.fillStyle = glow; ctx.fillRect(mx - mr * 3.2, my - mr * 3.2, mr * 6.4, mr * 6.4);
  ctx.fillStyle = changed.has("moon") ? "#e8ecff" : "#ffd968";
  ctx.beginPath(); ctx.arc(mx, my, mr, 0, 7); ctx.fill();
  if (changed.has("moon")) {
    ctx.fillStyle = level.sky[0];
    ctx.beginPath(); ctx.arc(mx + mr * 0.55, my - mr * 0.25, mr * 0.85, 0, 7); ctx.fill();
  } else {
    ctx.fillStyle = "rgba(214,164,60,.5)";
    for (const [dx, dy, dr] of [[-0.3, 0.15, 0.16], [0.25, -0.3, 0.12], [0.1, 0.45, 0.1]]) {
      ctx.beginPath(); ctx.arc(mx + dx * mr, my + dy * mr, dr * mr, 0, 7); ctx.fill();
    }
  }

  // Birds — difference: the middle bird is missing on the changed panel
  ctx.strokeStyle = "#1c2148"; ctx.lineWidth = 2.4 * S; ctx.lineCap = "round";
  const birds = [[0.47, 0.17, 1], [0.585, 0.13, 1.25], [0.65, 0.2, 0.85]];
  birds.forEach(([bx, by, bs], i) => {
    if (i === 1 && changed.has("bird")) return;
    const cx = X(bx), cy = Y(by), w = 13 * S * bs;
    ctx.beginPath();
    ctx.moveTo(cx - w, cy); ctx.quadraticCurveTo(cx - w * 0.4, cy - w * 0.55, cx, cy);
    ctx.quadraticCurveTo(cx + w * 0.4, cy - w * 0.55, cx + w, cy);
    ctx.stroke();
  });

  // Kite — difference: red diamond vs teal swallow shape
  drawKite(ctx, X(0.69), Y(0.3), S, changed.has("kite"));

  // Distant hills + pagoda silhouette
  ctx.fillStyle = level.hill;
  ctx.beginPath(); ctx.moveTo(px, Y(0.62));
  for (const [u, v] of [[0.12, 0.44], [0.3, 0.58], [0.48, 0.47], [0.66, 0.6], [0.84, 0.5], [1, 0.6]]) ctx.lineTo(X(u), Y(v));
  ctx.lineTo(X(1), Y(0.8)); ctx.lineTo(px, Y(0.8)); ctx.closePath(); ctx.fill();
  drawPagoda(ctx, X(0.055), Y(0.62), S);

  // Lantern string across the sky — difference: one lantern turns teal
  ctx.strokeStyle = "rgba(20,16,40,.8)"; ctx.lineWidth = 1.6 * S;
  ctx.beginPath(); ctx.moveTo(X(0.02), Y(0.16));
  ctx.quadraticCurveTo(X(0.5), Y(0.34), X(0.98), Y(0.14)); ctx.stroke();
  const lanternCols = ["#ff5a4e", "#ffb03a", "#ff5a4e", "#ffd23a", "#ff5a4e", "#ffb03a", "#ff5a4e", "#ffd23a", "#ff5a4e"];
  for (let i = 0; i < 9; i++) {
    const t = 0.06 + i * 0.11;
    const lx = X(0.02 + 0.96 * t);
    const ly = Y(0.16 + 0.36 * t * (1 - t) * 2 - 0.02 * t) + 14 * S;
    let col = lanternCols[i];
    if (i === 3 && changed.has("lantern")) col = "#2ec4b6";
    drawLantern(ctx, lx, ly, 13 * S, col);
  }

  // Shore + houses
  ctx.fillStyle = "#3a2c50"; ctx.fillRect(px, Y(0.74), pw, ph * 0.06);
  drawHouse(ctx, X(0.06), Y(0.74), 118 * S, 96 * S, "#5b3a63", "#33224a", S, changed, "left");
  drawHouse(ctx, X(0.34), Y(0.74), 150 * S, 116 * S, "#6e4258", "#3c2748", S, changed, "mid");
  drawHouse(ctx, X(0.63), Y(0.74), 104 * S, 84 * S, "#54406e", "#2e2148", S, changed, "right");

  // Chimney smoke — difference: puffs vanish
  if (!changed.has("smoke")) {
    ctx.fillStyle = "rgba(240,238,255,.75)";
    [[0.12, 0.47, 9], [0.115, 0.435, 12], [0.125, 0.4, 15]].forEach(([u, v, r]) => {
      ctx.beginPath(); ctx.arc(X(u), Y(v), r * S, 0, 7); ctx.fill();
    });
  }

  // Blossom tree — difference: pink blossom turns white-gold
  drawTree(ctx, X(0.895), Y(0.74), S, changed.has("blossom"));

  // Arched bridge + cat — difference: collar bell / tail side
  ctx.strokeStyle = "#7a4a3a"; ctx.lineWidth = 9 * S;
  ctx.beginPath(); ctx.arc(X(0.52), Y(0.86), 92 * S, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
  ctx.strokeStyle = "#96604a"; ctx.lineWidth = 3 * S;
  ctx.beginPath(); ctx.arc(X(0.52), Y(0.86), 104 * S, Math.PI * 1.14, Math.PI * 1.86); ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (1.16 + i * 0.115);
    ctx.beginPath();
    ctx.moveTo(X(0.52) + Math.cos(a) * 92 * S, Y(0.86) + Math.sin(a) * 92 * S);
    ctx.lineTo(X(0.52) + Math.cos(a) * 106 * S, Y(0.86) + Math.sin(a) * 106 * S);
    ctx.stroke();
  }
  drawCat(ctx, X(0.52), Y(0.7), S, changed.has("cat"));

  // Water
  const water = ctx.createLinearGradient(0, Y(0.8), 0, Y(1));
  water.addColorStop(0, level.water); water.addColorStop(1, "#101f3d");
  ctx.fillStyle = water; ctx.fillRect(px, Y(0.8), pw, ph * 0.2);
  ctx.strokeStyle = "rgba(255,220,150,.35)"; ctx.lineWidth = 2 * S;
  for (let i = 0; i < 26; i++) {
    const rx = rnd(), ry = 0.82 + rnd() * 0.16, rw = (8 + rnd() * 26) * S;
    ctx.beginPath(); ctx.moveTo(X(rx), Y(ry)); ctx.lineTo(X(rx) + rw, Y(ry)); ctx.stroke();
  }
  // Moon reflection
  ctx.fillStyle = "rgba(255,217,104,.5)";
  for (let i = 0; i < 5; i++) {
    const w = (34 - i * 5) * S;
    ctx.fillRect(X(0.825) - w / 2 + (i % 2 ? 4 : -4) * S, Y(0.83 + i * 0.032), w, 3 * S);
  }

  // Boats — sail difference on the left boat, flag difference on the right
  drawBoat(ctx, X(0.3), Y(0.885), S, changed.has("sail"), false);
  drawBoat(ctx, X(0.655), Y(0.845), S * 0.78, false, changed.has("flag"));

  // Foreground flowers — difference: the big right flower changes colour
  const flowerCols = ["#ff8fab", "#ffd23a", "#c39bff", "#ff8fab", "#ffb03a"];
  for (let i = 0; i < 14; i++) {
    const fx = 0.03 + rnd() * 0.94, fy = 0.945 + rnd() * 0.045;
    drawFlower(ctx, X(fx), Y(fy), 6 * S, flowerCols[i % flowerCols.length]);
  }
  drawFlower(ctx, X(0.895), Y(0.92), 13 * S, changed.has("flower") ? "#4cc9f0" : "#ff5a7d");
  ctx.strokeStyle = "#2e7d5b"; ctx.lineWidth = 3 * S;
  ctx.beginPath(); ctx.moveTo(X(0.895), Y(0.935)); ctx.lineTo(X(0.895), Y(0.985)); ctx.stroke();

  ctx.restore();
  // Panel frame
  ctx.strokeStyle = "#f2c14e"; ctx.lineWidth = 3;
  ctx.strokeRect(px, py, pw, ph);
}

function drawLantern(ctx, x, y, r, col) {
  const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 2.6);
  g.addColorStop(0, col + "aa"); g.addColorStop(1, col + "00");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.6, 0, 7); ctx.fill();
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.82, r, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(120,30,20,.55)"; ctx.lineWidth = 1.2;
  for (const f of [-0.5, 0, 0.5]) {
    ctx.beginPath(); ctx.ellipse(x, y, Math.abs(f) * r + r * 0.18, r, 0, 0, 7); ctx.stroke();
  }
  ctx.fillStyle = "#7a4a1e"; ctx.fillRect(x - r * 0.4, y - r - 3, r * 0.8, 4);
  ctx.strokeStyle = "#ffd23a"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y + r); ctx.lineTo(x, y + r * 1.7); ctx.stroke();
}

function drawPagoda(ctx, x, baseY, S) {
  ctx.fillStyle = "#241c44";
  let w = 54 * S, y = baseY;
  for (let i = 0; i < 4; i++) {
    const h = 30 * S;
    ctx.fillRect(x - w / 2 + 8 * S, y - h, w - 16 * S, h);
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 6 * S, y - h); ctx.lineTo(x, y - h - 15 * S); ctx.lineTo(x + w / 2 + 6 * S, y - h);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffd23a";
    ctx.fillRect(x - 3 * S, y - h + 9 * S, 6 * S, 9 * S);
    ctx.fillStyle = "#241c44";
    y -= h + 12 * S; w *= 0.8;
  }
  ctx.fillRect(x - 1.5 * S, y - 16 * S, 3 * S, 18 * S);
}

function drawHouse(ctx, x, baseY, w, h, wall, roof, S, changed, which) {
  ctx.fillStyle = wall; ctx.fillRect(x, baseY - h, w, h);
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x - 10 * S, baseY - h); ctx.lineTo(x + w / 2, baseY - h - 34 * S); ctx.lineTo(x + w + 10 * S, baseY - h);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#4a3350"; ctx.fillRect(x + w * 0.72, baseY - h - 30 * S, 12 * S, 26 * S); // chimney
  // Windows: the left house's right window is the "window" difference.
  const wins = [[0.16, 0.34], [0.58, 0.34], [0.16, 0.68], [0.58, 0.68]];
  wins.forEach(([u, v], i) => {
    const dark = which === "left" && i === 1 && changed.has("window");
    ctx.fillStyle = dark ? "#241c3d" : "#ffd968";
    ctx.fillRect(x + u * w, baseY - h + v * h * 0.8, 17 * S, 20 * S);
    ctx.strokeStyle = "#2c1e3e"; ctx.lineWidth = 2 * S;
    ctx.strokeRect(x + u * w, baseY - h + v * h * 0.8, 17 * S, 20 * S);
    ctx.beginPath();
    ctx.moveTo(x + u * w + 8.5 * S, baseY - h + v * h * 0.8);
    ctx.lineTo(x + u * w + 8.5 * S, baseY - h + v * h * 0.8 + 20 * S);
    ctx.stroke();
  });
  // Door + step lantern
  ctx.fillStyle = "#33224a"; ctx.fillRect(x + w * 0.4, baseY - 34 * S, 20 * S, 34 * S);
  drawLantern(ctx, x + w * 0.4 - 12 * S, baseY - 30 * S, 7 * S, "#ffb03a");
  // Shop sign on the middle house — difference: glyph and board colour swap
  if (which === "mid") {
    const sx = x + w * 0.34, sy = baseY - h - 6 * S;
    ctx.fillStyle = changed.has("sign") ? "#14532d" : "#7c2d12";
    ctx.fillRect(sx, sy, 46 * S, 30 * S);
    ctx.strokeStyle = "#f2c14e"; ctx.lineWidth = 2 * S; ctx.strokeRect(sx, sy, 46 * S, 30 * S);
    ctx.fillStyle = "#ffe9a8";
    ctx.font = `bold ${21 * S}px Georgia, serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(changed.has("sign") ? "茶" : "灯", sx + 23 * S, sy + 16 * S);
  }
}

function drawTree(ctx, x, baseY, S, changedBlossom) {
  ctx.strokeStyle = "#3d2b33"; ctx.lineWidth = 10 * S; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x, baseY); ctx.quadraticCurveTo(x - 8 * S, baseY - 70 * S, x + 4 * S, baseY - 118 * S); ctx.stroke();
  ctx.lineWidth = 6 * S;
  ctx.beginPath(); ctx.moveTo(x, baseY - 80 * S); ctx.quadraticCurveTo(x - 42 * S, baseY - 105 * S, x - 58 * S, baseY - 128 * S); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 2 * S, baseY - 95 * S); ctx.quadraticCurveTo(x + 40 * S, baseY - 115 * S, x + 52 * S, baseY - 140 * S); ctx.stroke();
  const cols = changedBlossom ? ["#fff3c4", "#ffe9a8", "#fff8e1"] : ["#ff9ebb", "#ffb7cd", "#ff8fab"];
  const rnd = mulberry(777);
  for (let i = 0; i < 46; i++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd());
    const bx = x + Math.cos(a) * d * 62 * S, by = baseY - 140 * S + Math.sin(a) * d * 40 * S;
    ctx.fillStyle = cols[i % 3]; ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.arc(bx, by, (7 + rnd() * 8) * S, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawCat(ctx, x, y, S, changed) {
  ctx.fillStyle = "#17122b";
  ctx.beginPath(); ctx.ellipse(x, y, 15 * S, 11 * S, 0, 0, 7); ctx.fill(); // body
  ctx.beginPath(); ctx.arc(x + 13 * S, y - 10 * S, 8.5 * S, 0, 7); ctx.fill(); // head
  for (const dx of [7, 18]) { // ears
    ctx.beginPath();
    ctx.moveTo(x + dx * S, y - 15 * S); ctx.lineTo(x + (dx + 3) * S, y - 24 * S); ctx.lineTo(x + (dx + 6) * S, y - 14 * S);
    ctx.closePath(); ctx.fill();
  }
  // Tail curls left normally, right when changed
  ctx.strokeStyle = "#17122b"; ctx.lineWidth = 4.5 * S; ctx.lineCap = "round";
  ctx.beginPath();
  if (changed) { ctx.moveTo(x - 13 * S, y + 4 * S); ctx.quadraticCurveTo(x - 30 * S, y + 2 * S, x - 27 * S, y - 14 * S); }
  else { ctx.moveTo(x - 13 * S, y + 4 * S); ctx.quadraticCurveTo(x - 30 * S, y - 6 * S, x - 20 * S, y - 20 * S); }
  ctx.stroke();
  // Collar bell appears only on the changed panel
  if (changed) {
    ctx.fillStyle = "#ffd23a";
    ctx.beginPath(); ctx.arc(x + 15 * S, y - 2 * S, 3.6 * S, 0, 7); ctx.fill();
    ctx.strokeStyle = "#ff5a4e"; ctx.lineWidth = 2.4 * S;
    ctx.beginPath(); ctx.arc(x + 13 * S, y - 8 * S, 7 * S, 0.3, 2.4); ctx.stroke();
  }
  ctx.fillStyle = "#ffe9a8"; // eyes
  ctx.beginPath(); ctx.arc(x + 11 * S, y - 11 * S, 1.4 * S, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 17 * S, y - 11 * S, 1.4 * S, 0, 7); ctx.fill();
}

function drawBoat(ctx, x, y, S, changedSail, changedFlag) {
  // Hull
  ctx.fillStyle = "#5b3a2e";
  ctx.beginPath();
  ctx.moveTo(x - 52 * S, y); ctx.lineTo(x + 52 * S, y); ctx.lineTo(x + 36 * S, y + 18 * S); ctx.lineTo(x - 36 * S, y + 18 * S);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#7a4a3a"; ctx.fillRect(x - 52 * S, y - 5 * S, 104 * S, 6 * S);
  // Mast + sail — difference: plain cream sail gains red stripes
  ctx.strokeStyle = "#3d2b33"; ctx.lineWidth = 3.5 * S;
  ctx.beginPath(); ctx.moveTo(x, y - 4 * S); ctx.lineTo(x, y - 74 * S); ctx.stroke();
  ctx.fillStyle = "#f7ead2";
  ctx.beginPath();
  ctx.moveTo(x + 3 * S, y - 72 * S); ctx.quadraticCurveTo(x + 44 * S, y - 40 * S, x + 3 * S, y - 8 * S);
  ctx.closePath(); ctx.fill();
  if (changedSail) {
    ctx.save(); ctx.clip();
    ctx.fillStyle = "#d64541";
    for (const v of [-58, -40, -22]) ctx.fillRect(x, y + v * S, 48 * S, 8 * S);
    ctx.restore();
  }
  ctx.fillStyle = "#e8dcc2";
  ctx.beginPath();
  ctx.moveTo(x - 3 * S, y - 66 * S); ctx.quadraticCurveTo(x - 34 * S, y - 38 * S, x - 3 * S, y - 8 * S);
  ctx.closePath(); ctx.fill();
  // Flag — difference: gold pennant becomes a blue swallowtail
  ctx.fillStyle = changedFlag ? "#4cc9f0" : "#ffd23a";
  ctx.beginPath();
  ctx.moveTo(x, y - 74 * S); ctx.lineTo(x + 24 * S, y - 68 * S);
  if (changedFlag) ctx.lineTo(x + 17 * S, y - 66 * S);
  ctx.lineTo(x, y - 60 * S); ctx.closePath(); ctx.fill();
  // Stern lantern + fisherman silhouette
  drawLantern(ctx, x - 44 * S, y - 16 * S, 7 * S, "#ff5a4e");
  ctx.fillStyle = "#241c3d";
  ctx.beginPath(); ctx.arc(x + 26 * S, y - 16 * S, 6 * S, 0, 7); ctx.fill();
  ctx.fillRect(x + 21 * S, y - 11 * S, 10 * S, 12 * S);
  ctx.beginPath(); ctx.ellipse(x + 26 * S, y - 21 * S, 11 * S, 3.5 * S, 0, 0, 7); ctx.fill(); // hat
}

function drawKite(ctx, x, y, S, changed) {
  ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 1.3 * S;
  ctx.beginPath(); ctx.moveTo(x, y + 16 * S);
  ctx.quadraticCurveTo(x - 26 * S, y + 58 * S, x - 8 * S, y + 96 * S); ctx.stroke();
  if (changed) {
    ctx.fillStyle = "#2ec4b6";
    ctx.beginPath();
    ctx.moveTo(x - 26 * S, y - 6 * S); ctx.quadraticCurveTo(x, y - 22 * S, x + 26 * S, y - 6 * S);
    ctx.quadraticCurveTo(x + 8 * S, y + 2 * S, x, y + 18 * S);
    ctx.quadraticCurveTo(x - 8 * S, y + 2 * S, x - 26 * S, y - 6 * S);
    ctx.fill();
  } else {
    ctx.fillStyle = "#e63946";
    ctx.beginPath();
    ctx.moveTo(x, y - 24 * S); ctx.lineTo(x + 17 * S, y); ctx.lineTo(x, y + 26 * S); ctx.lineTo(x - 17 * S, y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffd23a";
    ctx.beginPath();
    ctx.moveTo(x, y - 24 * S); ctx.lineTo(x + 17 * S, y); ctx.lineTo(x, y); ctx.lineTo(x - 17 * S, y);
    ctx.closePath(); ctx.fill();
  }
  // Tail bows
  for (let i = 0; i < 3; i++) {
    const bx = x - (10 + i * 4) * S, by = y + (34 + i * 20) * S;
    ctx.fillStyle = ["#ffd23a", "#ff8fab", "#4cc9f0"][i];
    ctx.beginPath(); ctx.arc(bx, by, 4 * S, 0, 7); ctx.fill();
  }
}

function drawFlower(ctx, x, y, r, col) {
  ctx.fillStyle = col;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75, r * 0.62, 0, 7); ctx.fill();
  }
  ctx.fillStyle = "#fff3c4";
  ctx.beginPath(); ctx.arc(x, y, r * 0.45, 0, 7); ctx.fill();
}
