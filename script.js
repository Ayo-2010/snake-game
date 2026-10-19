const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

const CELL = 30;
const COLS = canvas.width / CELL;
const ROWS = canvas.height / CELL;

const scoreEl = document.getElementById('score');
const bestEl = document.getElementById('best');
const speedEl = document.getElementById('speed');
const overlay = document.getElementById('overlay');
const overlayEmoji = document.getElementById('overlayEmoji');
const overlayTitle = document.getElementById('overlayTitle');
const overlayText = document.getElementById('overlayText');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const difficulty = document.getElementById('difficulty');

const BEST_KEY = 'snake.best';

let snake = [];
let direction = { x: 1, y: 0 };
let nextDirection = { x: 1, y: 0 };
let apple = { x: 0, y: 0 };
let score = 0;
let best = Number(localStorage.getItem(BEST_KEY) || 0);
let speed = 110;
let baseSpeed = 110;
let running = false;
let paused = false;
let loopId = null;
let growth = 0;

function reset() {
  snake = [
    { x: 8, y: 10 },
    { x: 7, y: 10 },
    { x: 6, y: 10 },
  ];
  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };
  score = 0;
  growth = 0;
  speed = Number(difficulty.value);
  baseSpeed = speed;
  scoreEl.textContent = '0';
  speedEl.textContent = '1×';
  placeApple();
  draw();
}

function placeApple() {
  let candidate;
  do {
    candidate = {
      x: Math.floor(Math.random() * COLS),
      y: Math.floor(Math.random() * ROWS),
    };
  } while (snake.some((segment) => segment.x === candidate.x && segment.y === candidate.y));
  apple = candidate;
}

function draw() {
  ctx.fillStyle = '#16291d';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#1b3324';
  ctx.lineWidth = 1;
  for (let x = 1; x < COLS; x++) {
    ctx.beginPath();
    ctx.moveTo(x * CELL, 0);
    ctx.lineTo(x * CELL, canvas.height);
    ctx.stroke();
  }
  for (let y = 1; y < ROWS; y++) {
    ctx.beginPath();
    ctx.moveTo(0, y * CELL);
    ctx.lineTo(canvas.width, y * CELL);
    ctx.stroke();
  }

  const pulse = 1 + Math.sin(Date.now() / 220) * 0.08;
  ctx.fillStyle = '#ff5f6d';
  ctx.shadowColor = '#ff5f6d';
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.arc(
    apple.x * CELL + CELL / 2,
    apple.y * CELL + CELL / 2,
    (CELL / 2 - 4) * pulse,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.shadowBlur = 0;

  snake.forEach((segment, i) => {
    const isHead = i === 0;
    ctx.fillStyle = isHead ? '#86efac' : '#4ade80';
    const inset = isHead ? 1.5 : 3;
    roundRect(
      segment.x * CELL + inset,
      segment.y * CELL + inset,
      CELL - inset * 2,
      CELL - inset * 2,
      isHead ? 9 : 7
    );

    if (isHead) {
      ctx.fillStyle = '#0d1a12';
      const eyeSize = 4;
      const cx = segment.x * CELL + CELL / 2;
      const cy = segment.y * CELL + CELL / 2;
      const ox = direction.x * 5;
      const oy = direction.y * 5;
      const perpX = direction.y !== 0 ? 6 : 0;
      const perpY = direction.x !== 0 ? 6 : 0;
      ctx.beginPath();
      ctx.arc(cx + ox + perpX, cy + oy + perpY, eyeSize, 0, Math.PI * 2);
      ctx.arc(cx + ox - perpX, cy + oy - perpY, eyeSize, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}

function step() {
  direction = nextDirection;

  const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };

  const hitWall = head.x < 0 || head.y < 0 || head.x >= COLS || head.y >= ROWS;
  const hitSelf = snake.some((segment, i) => i !== snake.length - 1 && segment.x === head.x && segment.y === head.y);
  if (hitWall || hitSelf) {
    gameOver();
    return;
  }

  snake.unshift(head);

  if (head.x === apple.x && head.y === apple.y) {
    score++;
    growth += 1;
    scoreEl.textContent = score;
    placeApple();

    if (score % 5 === 0) {
      speed = Math.max(55, speed - 8);
      speedEl.textContent = `${Math.round((baseSpeed / speed) * 10) / 10}×`;
    }
  }

  if (growth > 0) {
    growth--;
  } else {
    snake.pop();
  }

  draw();
}

function start() {
  reset();
  running = true;
  paused = false;
  pauseBtn.textContent = 'Pause';
  overlay.classList.add('hidden');
  clearInterval(loopId);
  loopId = setInterval(step, speed);
}

function gameOver() {
  clearInterval(loopId);
  running = false;

  if (score > best) {
    best = score;
    localStorage.setItem(BEST_KEY, String(best));
    bestEl.textContent = best;
    overlayEmoji.textContent = '🏆';
    overlayTitle.textContent = 'New high score!';
  } else {
    overlayEmoji.textContent = '💀';
    overlayTitle.textContent = 'Game over';
  }

  overlayText.textContent = `You scored ${score} point${score === 1 ? '' : 's'}.`;
  startBtn.textContent = 'Play again';
  overlay.classList.remove('hidden');
}

function togglePause() {
  if (!running) return;
  paused = !paused;

  if (paused) {
    clearInterval(loopId);
    pauseBtn.textContent = 'Resume';
    overlayEmoji.textContent = '⏸';
    overlayTitle.textContent = 'Paused';
    overlayText.textContent = 'Press space or resume to continue.';
    startBtn.textContent = 'Resume';
    overlay.classList.remove('hidden');
  } else {
    paused = false;
    pauseBtn.textContent = 'Pause';
    overlay.classList.add('hidden');
    loopId = setInterval(step, speed);
  }
}

function turn(nx, ny) {
  if (nx === -direction.x && ny === -direction.y) return;
  nextDirection = { x: nx, y: ny };
}

const KEYS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
};

document.addEventListener('keydown', (e) => {
  if (e.key === ' ') {
    e.preventDefault();
    if (!running) {
      start();
    } else {
      togglePause();
    }
    return;
  }

  if (e.key === 'Enter' && !running) {
    start();
    return;
  }

  const dir = KEYS[e.key];
  if (dir && running && !paused) {
    e.preventDefault();
    turn(dir[0], dir[1]);
  }
});

document.querySelectorAll('.dir').forEach((button) => {
  button.addEventListener('click', () => {
    const map = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    const dir = map[button.dataset.dir];
    if (dir) turn(dir[0], dir[1]);
  });
});

startBtn.addEventListener('click', () => {
  if (paused) {
    togglePause();
  } else {
    start();
  }
});

pauseBtn.addEventListener('click', togglePause);

difficulty.addEventListener('change', () => {
  if (running) {
    speed = Number(difficulty.value);
    baseSpeed = speed;
    speedEl.textContent = '1×';
    clearInterval(loopId);
    loopId = setInterval(step, speed);
  }
});

let touchX = 0;
let touchY = 0;

canvas.addEventListener('touchstart', (e) => {
  touchX = e.touches[0].clientX;
  touchY = e.touches[0].clientY;
}, { passive: true });

canvas.addEventListener('touchend', (e) => {
  const dx = e.changedTouches[0].clientX - touchX;
  const dy = e.changedTouches[0].clientY - touchY;
  if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return;

  if (Math.abs(dx) > Math.abs(dy)) {
    turn(dx > 0 ? 1 : -1, 0);
  } else {
    turn(0, dy > 0 ? 1 : -1);
  }
});

setInterval(() => {
  if (running && !paused) draw();
}, 120);

bestEl.textContent = best;
reset();

const helpTrigger = document.getElementById('helpBtn');
const helpOverlay = document.getElementById('helpModal');
const helpCloseBtn = document.getElementById('helpClose');

function openHelp() {
  helpOverlay.hidden = false;
  document.body.classList.add('help-open');
  helpCloseBtn.focus();
}

function closeHelp() {
  if (helpOverlay.hidden) return;

  helpOverlay.hidden = true;
  document.body.classList.remove('help-open');
  helpTrigger.focus();
}

helpTrigger.addEventListener('click', openHelp);
helpCloseBtn.addEventListener('click', closeHelp);
helpOverlay.querySelectorAll('[data-close]').forEach((element) => {
  element.addEventListener('click', closeHelp);
});

document.addEventListener('keydown', (event) => {
  if (helpOverlay.hidden) return;

  if (event.key === 'Escape') {
    closeHelp();
    event.stopImmediatePropagation();
    return;
  }

  if (event.key !== 'Tab') {
    event.preventDefault();
  }

  event.stopImmediatePropagation();
}, true);
