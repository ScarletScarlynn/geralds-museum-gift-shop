const canvas = document.getElementById('shop');
const ctx = canvas.getContext('2d');
const jarCounter = document.getElementById('jar-counter');

canvas.tabIndex = 0;

const W = 960;
const H = 540;
const FLOOR_Y = 340;
const COUNTER = { left: 330, right: 630, top: 260, frontY: 420 };
const SHELF_Y_TOP = 190;
const MOVE_MIN = 352;
const MOVE_MAX = 608;

let geraldX = 480;
let jarEntries = 0;
let bobPhase = 0;
let dragging = false;
const NUDGE_STEP = 16;
const DRAG_THRESHOLD = 6;
let pointerDownClientX = 0;
let pointerHasDragged = false;

function updateJarCounter() {
  jarCounter.textContent = `Jar: ${jarEntries}`;
}

function resizeCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();
updateJarCounter();
canvas.focus({ preventScroll: true });
window.addEventListener('load', () => canvas.focus({ preventScroll: true }));

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground() {
  ctx.clearRect(0, 0, W, H);

  // Wall
  ctx.fillStyle = '#2e2822';
  ctx.fillRect(0, 0, W, FLOOR_Y);

  // Wainscot panel
  ctx.fillStyle = '#4a4037';
  ctx.fillRect(0, 230, W, 110);

  // Floor
  ctx.fillStyle = '#3c3129';
  ctx.fillRect(0, FLOOR_Y, W, H - FLOOR_Y);

  // Floor board lines
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 48) {
    ctx.moveTo(x, FLOOR_Y);
    ctx.lineTo(x, H);
  }
  ctx.stroke();

  // Poster
  ctx.fillStyle = '#6b5744';
  ctx.fillRect(330, 132, 150, 66);
  ctx.fillStyle = '#f3dfbe';
  ctx.font = 'bold 20px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GIFT SHOP', 405, 166);
}

function drawShelfRack(x, yTop, width) {
  const gap = 48;
  const shelfH = 8;

  ctx.fillStyle = '#5d412e';
  ctx.fillRect(x - 8, yTop - 8, 8, 138);
  ctx.fillRect(x + width, yTop - 8, 8, 138);

  ctx.fillStyle = '#7a5a3e';
  ctx.fillRect(x, yTop, width, shelfH);
  ctx.fillRect(x, yTop + gap, width, shelfH);
  ctx.fillRect(x, yTop + gap * 2, width, shelfH);

  const gifts = ['#d95f4b', '#4b8c8c', '#e0b84c', '#7e5ba8'];
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 4; i++) {
      const giftW = 32;
      const giftH = 16;
      const gx = x + 12 + i * (giftW + 10);
      const gy = yTop + row * gap - giftH - 4;
      ctx.fillStyle = gifts[(i + row) % gifts.length];
      ctx.fillRect(gx, gy, giftW, giftH);
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.fillRect(gx, gy + giftH - 4, giftW, 4);
    }
  }
}

function drawWrapStation() {
  const tableX = 730;
  const tableY = 320;
  const tableW = 180;
  const tableH = 60;

  ctx.fillStyle = '#5e4b38';
  ctx.fillRect(tableX, tableY + 12, tableW, tableH - 12);
  ctx.fillStyle = '#8f7558';
  ctx.fillRect(tableX - 10, tableY, tableW + 20, 14);

  // Wrapping paper roll
  ctx.fillStyle = '#c66b5c';
  ctx.beginPath();
  ctx.arc(tableX + 130, tableY - 18, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f3e4c8';
  ctx.fillRect(tableX + 105, tableY - 24, 50, 10);

  // Scissors
  ctx.strokeStyle = '#b9c1cd';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(tableX + 28, tableY - 2);
  ctx.lineTo(tableX + 58, tableY - 22);
  ctx.moveTo(tableX + 20, tableY - 2);
  ctx.lineTo(tableX + 46, tableY - 20);
  ctx.stroke();

  // Wrap label
  ctx.fillStyle = '#f3dfbe';
  ctx.font = 'bold 14px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WRAP', tableX + tableW / 2, tableY - 36);
}

function drawGerald(x, bob) {
  const gx = x;
  const gy = 230 + bob;

  ctx.save();

  // Wobble aura
  const auraAlpha = 0.12 + Math.abs(bob) * 0.02;
  ctx.fillStyle = `rgba(246,201,107,${auraAlpha.toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(gx, gy - 12, 70, 40, 0, 0, Math.PI * 2);
  ctx.fill();

  // Shadow under feet
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(gx, 416, 46, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Feet
  ctx.fillStyle = '#565b66';
  ctx.fillRect(gx - 30, 378 + bob, 20, 36);
  ctx.fillRect(gx + 10, 378 + bob, 20, 36);

  // Legs
  ctx.fillStyle = '#666d7b';
  ctx.fillRect(gx - 24, 322 + bob, 16, 58);
  ctx.fillRect(gx + 8, 322 + bob, 16, 58);

  // Torso
  ctx.fillStyle = '#7c8494';
  roundRect(gx - 40, gy, 80, 102, 12);
  ctx.fill();

  // Chest panel
  ctx.fillStyle = '#9aa3b5';
  roundRect(gx - 28, gy + 16, 56, 62, 8);
  ctx.fill();

  // Guard badge
  ctx.fillStyle = '#4c5566';
  ctx.fillRect(gx - 16, gy + 28, 32, 10);
  ctx.fillStyle = '#e8e2d0';
  ctx.font = 'bold 9px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GUARD', gx, gy + 34);

  // Arms
  ctx.fillStyle = '#7c8494';
  roundRect(gx - 52, gy + 10, 16, 66, 8);
  ctx.fill();
  roundRect(gx + 36, gy + 10, 16, 66, 8);
  ctx.fill();

  // Head
  ctx.fillStyle = '#7c8494';
  roundRect(gx - 30, gy - 52, 60, 58, 12);
  ctx.fill();

  // Face screen
  ctx.fillStyle = '#2f3b4d';
  ctx.fillRect(gx - 20, gy - 38, 40, 34);

  // Eyes
  ctx.fillStyle = '#f6c96b';
  ctx.beginPath();
  ctx.arc(gx - 8, gy - 20, 5, 0, Math.PI * 2);
  ctx.arc(gx + 8, gy - 20, 5, 0, Math.PI * 2);
  ctx.fill();

  // Mouth line
  ctx.strokeStyle = '#f6c96b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(gx - 8, gy - 8);
  ctx.lineTo(gx + 8, gy - 8);
  ctx.stroke();

  // Antenna
  ctx.strokeStyle = '#7c8494';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(gx, gy - 52);
  ctx.lineTo(gx, gy - 80);
  ctx.stroke();

  ctx.fillStyle = '#e05b4b';
  ctx.beginPath();
  ctx.arc(gx, gy - 84, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawCounter() {
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(COUNTER.left + 4, COUNTER.frontY, COUNTER.right - COUNTER.left, 8);

  ctx.fillStyle = '#6a4a33';
  ctx.fillRect(COUNTER.left, COUNTER.top + 14, COUNTER.right - COUNTER.left, COUNTER.frontY - (COUNTER.top + 14));

  ctx.fillStyle = '#8a6544';
  ctx.fillRect(COUNTER.left, COUNTER.top, COUNTER.right - COUNTER.left, 16);

  ctx.fillStyle = '#a9825d';
  ctx.fillRect(COUNTER.left, COUNTER.top, COUNTER.right - COUNTER.left, 4);
}

function drawCashRegister(x, y) {
  ctx.fillStyle = '#3e4b5c';
  ctx.fillRect(x, y, 70, 36);
  ctx.fillStyle = '#2e3845';
  ctx.fillRect(x + 6, y + 6, 58, 10);
  ctx.fillStyle = '#9fb4c7';
  ctx.font = 'bold 9px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SALE', x + 35, y + 11);
  ctx.fillStyle = '#556579';
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      ctx.fillRect(x + 14 + col * 16, y + 22 + row * 5, 10, 3);
    }
  }
}

function drawMoveZoneLabel() {
  ctx.fillStyle = 'rgba(246,201,107,0.28)';
  ctx.font = 'bold 13px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('NUDGE ZONE', (MOVE_MIN + MOVE_MAX) / 2, H - 70);
}

function drawMuseumSign() {
  ctx.fillStyle = '#3a2f28';
  ctx.fillRect(20, 108, 180, 40);
  ctx.strokeStyle = '#8f7558';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 108, 180, 40);
  ctx.fillStyle = '#f3dfbe';
  ctx.font = 'bold 15px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MUSEUM', 110, 128);
}

function drawMoveZone() {
  const zoneLeft = MOVE_MIN - 8;
  const zoneRight = MOVE_MAX + 8;
  const zoneTop = FLOOR_Y + 4;
  const zoneBottom = H - 16;

  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  roundRect(zoneLeft, zoneTop, zoneRight - zoneLeft, zoneBottom - zoneTop, 10);
  ctx.fill();

  ctx.strokeStyle = 'rgba(246,201,107,0.16)';
  ctx.lineWidth = 2;
  roundRect(zoneLeft, zoneTop, zoneRight - zoneLeft, zoneBottom - zoneTop, 10);
  ctx.stroke();
}

function drawJar(x, y) {
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(x, y + 70, 26, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(225,214,188,0.68)';
  ctx.fillRect(x - 28, y, 56, 66);

  ctx.fillStyle = '#c9b594';
  ctx.fillRect(x - 28, y, 56, 14);

  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(x - 26, y + 18, 52, 3);

  ctx.fillStyle = '#4f3d2c';
  ctx.font = 'bold 20px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(jarEntries).padStart(2, '0'), x, y + 40);

  ctx.fillStyle = 'rgba(246,223,192,0.55)';
  ctx.font = 'bold 10px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('JAR', x, y - 8);
}

function draw() {
  drawBackground();
  drawMoveZone();
  drawMoveZoneLabel();
  drawMuseumSign();
  drawShelfRack(40, SHELF_Y_TOP, 230);
  drawShelfRack(690, SHELF_Y_TOP, 230);
  drawWrapStation();
  drawGerald(geraldX, bobPhase);
  drawCounter();
  drawCashRegister(COUNTER.left + 40, COUNTER.top - 42);
  drawJar(COUNTER.right - 74, COUNTER.top - 64);

  // Control hint
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.font = '13px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('drag, tap, or press ← → / A D to nudge Gerald', W / 2, 500);
}

function pointerToCanvasX(clientX) {
  const rect = canvas.getBoundingClientRect();
  return (clientX - rect.left) / rect.width * W;
}

function clampGeraldX(x) {
  return Math.max(MOVE_MIN, Math.min(MOVE_MAX, x));
}

function moveGeraldToClientX(clientX) {
  geraldX = clampGeraldX(pointerToCanvasX(clientX));
}

canvas.addEventListener('pointerdown', (event) => {
  canvas.focus();
  dragging = true;
  pointerHasDragged = false;
  pointerDownClientX = event.clientX;
  if (canvas.setPointerCapture) {
    canvas.setPointerCapture(event.pointerId);
  }
});

canvas.addEventListener('pointermove', (event) => {
  if (!dragging) return;
  if (!pointerHasDragged && Math.abs(event.clientX - pointerDownClientX) > DRAG_THRESHOLD) {
    pointerHasDragged = true;
  }
  if (pointerHasDragged) {
    moveGeraldToClientX(event.clientX);
  }
});

function stopDragging(event) {
  if (dragging && !pointerHasDragged && event.pointerId !== undefined) {
    const tapX = pointerToCanvasX(pointerDownClientX);
    if (tapX < geraldX - 2) {
      geraldX = clampGeraldX(geraldX - NUDGE_STEP);
    } else if (tapX > geraldX + 2) {
      geraldX = clampGeraldX(geraldX + NUDGE_STEP);
    }
  }
  dragging = false;
  if (typeof event.pointerId === 'number' && canvas.hasPointerCapture && canvas.hasPointerCapture(event.pointerId)) {
    canvas.releasePointerCapture(event.pointerId);
  }
}

canvas.addEventListener('pointerup', stopDragging);
canvas.addEventListener('pointercancel', stopDragging);

window.addEventListener('keydown', (event) => {
  const isLeft = event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A';
  const isRight = event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D';
  if (!isLeft && !isRight) return;

  event.preventDefault();
  if (document.activeElement !== canvas) {
    canvas.focus({ preventScroll: true });
  }
  const step = NUDGE_STEP;
  if (isLeft) {
    geraldX = clampGeraldX(geraldX - step);
  } else {
    geraldX = clampGeraldX(geraldX + step);
  }
});

function frame(now) {
  bobPhase = Math.sin(now / 620) * 4;
  draw();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
