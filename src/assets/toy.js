// The home page toy: line up moves, press Run, and the robot walks them.
// Each block's height (1 to 5) is also the note it plays.
const $ = (id) => document.getElementById(id);
const board = $('board'), list = $('moves'), run = $('run'), clear = $('clear'), say = $('say');
const adders = [...document.querySelectorAll('[data-move]')];
const NAMES = { f: 'forward', l: 'turn left', r: 'turn right' };
const HZ = [0, 261.63, 293.66, 329.63, 392, 440];
const MAX = 16, START = { x: 0, y: 2 }, GOAL = { x: 4, y: 0 };
// Rows run back to front. 0 is a gap. The robot starts front left, the flag is back right.
const BOARDS = [['20345', '30421', '12302'], ['43005', '21343', '10201'], ['34015', '25420', '10030']];
const still = matchMedia('(prefers-reduced-motion: reduce)');

let level = 0, program = [...'fflf'], bot, job, won = false, audio;

const height = (x, y) => Number(BOARDS[level][y]?.[x] ?? 0);
const pt = (x, y, z) => `${(226 + (x - y) * 74).toFixed(1)},${(134 + (x + y) * 34 - z).toFixed(1)}`;
const poly = (cls, points) => `<polygon class="${cls}" points="${points.join(' ')}"/>`;

/* Drawing */

function block(x, y) {
  const z = height(x, y) * 14, a = 0.46;
  const flag = x === GOAL.x && y === GOAL.y
    ? `<polyline class="pole" points="${pt(x, y - 0.32, z)} ${pt(x, y - 0.32, z + 92)}"/>`
      + poly('flag', [pt(x, y - 0.32, z + 92), pt(x + 0.28, y - 0.6, z + 76), pt(x, y - 0.32, z + 60)])
    : '';
  return `<g data-x="${x}" data-y="${y}">`
    + poly('l', [pt(x - a, y + a, z), pt(x + a, y + a, z), pt(x + a, y + a, 0), pt(x - a, y + a, 0)])
    + poly('r', [pt(x + a, y - a, z), pt(x + a, y + a, z), pt(x + a, y + a, 0), pt(x + a, y - a, 0)])
    + poly('t', [pt(x - a, y - a, z), pt(x + a, y - a, z), pt(x + a, y + a, z), pt(x - a, y + a, z)])
    + `${flag}</g>`;
}

const robot = document.createElementNS('http://www.w3.org/2000/svg', 'g');
robot.setAttribute('class', 'bot');

// depth: the robot is drawn after every block up to this x + y, so nearer blocks can cover its feet.
function drawBot({ x, y, z, angle }, depth) {
  const c = Math.cos(angle), s = Math.sin(angle);
  // u points ahead of the robot, v to its right.
  const at = (u, v, h) => pt(x + u * c - v * s, y + u * s + v * c, z + h);
  const box = (a, b, low, high) => {
    const sides = [[[a, -b], [a, b], c, s], [[a, b], [-a, b], -s, c], [[-a, b], [-a, -b], -c, -s], [[-a, -b], [a, -b], s, -c]];
    return sides.filter(([, , nx, ny]) => nx + ny > 0.01)
      .map(([p, q, nx, ny]) => poly(nx > ny ? 'br' : 'bl', [at(...p, high), at(...q, high), at(...q, low), at(...p, low)])).join('')
      + poly('bt', [at(a, -b, high), at(a, b, high), at(-a, b, high), at(-a, -b, high)]);
  };
  const eyes = c + s > 0.01
    ? [-0.11, 0.11].map((v) => poly('eye', [at(0.23, v - 0.05, 68), at(0.23, v + 0.05, 68), at(0.23, v + 0.05, 52), at(0.23, v - 0.05, 52)])).join('')
    : '';
  robot.innerHTML = box(0.24, 0.2, 0, 10) + box(0.16, 0.18, 10, 38) + box(0.23, 0.25, 40, 78) + eyes
    + poly('way', [[0.19, 0], [0, 0.17], [0, 0.06], [-0.18, 0.06], [-0.18, -0.06], [0, -0.06], [0, -0.17]].map(([u, v]) => at(u, v, 78)));
  const next = [...board.querySelectorAll('g[data-x]')].find((g) => Number(g.dataset.x) + Number(g.dataset.y) > depth) ?? null;
  if (robot.parentNode !== board || robot.nextSibling !== next) board.insertBefore(robot, next);
}

function pose() {
  drawBot({ x: bot.x, y: bot.y, z: height(bot.x, bot.y) * 14, angle: (bot.dir * Math.PI) / 2 }, bot.x + bot.y);
}

function light(x, y) {
  board.querySelector('.on')?.classList.remove('on');
  board.querySelector(`[data-x="${x}"][data-y="${y}"]`)?.classList.add('on');
}

function home() {
  bot = { ...START, dir: 0 };
  light();
  pose();
}

function drawBoard() {
  const spots = [], gaps = [];
  for (let y = 0; y < 3; y++) for (let x = 0; x < 5; x++) (height(x, y) ? spots : gaps).push({ x, y });
  board.innerHTML = spots.sort((a, b) => a.x + a.y - b.x - b.y).map(({ x, y }) => block(x, y)).join('');
  board.setAttribute('aria-label', 'A board of 3 rows and 5 columns. The robot starts at row 3, column 1, facing column 5. '
    + `The flag is at row 1, column 5. There are gaps at ${gaps.map(({ x, y }) => `row ${y + 1}, column ${x + 1}`).join('; ')}.`);
  home();
}

/* The program */

const icon = (m) => `<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#move-${m}"/></svg>`;

function drawProgram() {
  list.innerHTML = program.map((m, i) =>
    `<li><button type="button" aria-label="Move ${i + 1}: ${NAMES[m]}. Remove it.">${icon(m)}</button></li>`).join('');
  buttons();
}

function buttons() {
  run.textContent = job ? 'Stop' : won ? (level === BOARDS.length - 1 ? 'Start over' : 'Next board') : 'Run';
  adders.forEach((b) => { b.disabled = Boolean(job) || program.length >= MAX; });
  clear.disabled = Boolean(job) || !program.length;
}

function mark(i, cls) {
  [...list.children].forEach((li, j) => { li.className = j === i ? cls : ''; });
}

function edited() {
  won = false;
  say.textContent = program.length ? 'Press Run to try it.' : 'Add a move first.';
  drawProgram();
}

/* Running */

function note(hz, delay = 0, length = 0.5) {
  if (!audio) return;
  const osc = audio.createOscillator(), gain = audio.createGain(), t = audio.currentTime + delay;
  osc.type = 'triangle';
  osc.frequency.value = hz;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(audio.destination);
  osc.start(t);
  osc.stop(t + length + 0.05);
}

// Calls step(0..1) on each frame. Resolves false if the run was stopped.
function tween(ms, step, me) {
  if (still.matches) return new Promise((done) => setTimeout(() => { if (job === me) step(1); done(job === me); }, ms));
  return new Promise((done) => {
    const t0 = performance.now();
    requestAnimationFrame(function frame(now) {
      if (job !== me) return done(false);
      const t = Math.min(1, Math.max(0, (now - t0) / ms));
      step(t);
      if (t < 1) requestAnimationFrame(frame); else done(true);
    });
  });
}
const ease = (t) => t * t * (3 - 2 * t);

async function go(me) {
  for (const [i, m] of program.entries()) {
    mark(i, 'now');
    const { x, y, dir } = bot, z = height(x, y) * 14, angle = (dir * Math.PI) / 2;
    if (m !== 'f') {
      const turn = m === 'l' ? -1 : 1;
      if (!await tween(320, (t) => drawBot({ x, y, z, angle: angle + (ease(t) * turn * Math.PI) / 2 }, x + y), me)) return;
      bot.dir += turn;
      continue;
    }
    const dx = Math.round(Math.cos(angle)), dy = Math.round(Math.sin(angle)), nx = x + dx, ny = y + dy;
    if (!height(nx, ny)) {
      note(130.81, 0.12, 0.35);
      if (!await tween(420, (t) => { const k = 0.3 * Math.sin(Math.PI * t); drawBot({ x: x + dx * k, y: y + dy * k, z, angle }, x + y); }, me)) return;
      finish(`No block there. Press move ${i + 1} to remove it, then try again.`);
      mark(i, 'bad');
      return;
    }
    const nz = height(nx, ny) * 14, here = x + y, there = nx + ny;
    if (!await tween(420, (t) => {
      const k = ease(t), depth = there > here ? (t > 0.25 ? there : here) : (t > 0.75 ? there : here);
      drawBot({ x: x + dx * k, y: y + dy * k, z: z + (nz - z) * k + 120 * t * (1 - t), angle }, depth);
    }, me)) return;
    Object.assign(bot, { x: nx, y: ny });
    light(nx, ny);
    note(HZ[height(nx, ny)]);
    if (nx === GOAL.x && ny === GOAL.y) {
      [523.25, 659.25, 783.99].forEach((hz, n) => note(hz, 0.2 + n * 0.12, 0.7));
      won = true;
      finish(`The robot reached the flag in ${i + 1} moves.`);
      return;
    }
  }
  finish('Not at the flag yet. Add more moves and run it again.');
}

function finish(text) {
  job = undefined;
  mark(-1);
  say.textContent = text;
  buttons();
  const old = audio;
  audio = undefined;
  setTimeout(() => old?.close(), 1500); // let the last notes ring
}

run.addEventListener('click', () => {
  if (job) {
    finish('Stopped.');
    home();
  } else if (won) {
    level = (level + 1) % BOARDS.length;
    won = false;
    program = [];
    drawBoard();
    drawProgram();
    say.textContent = 'A new board. Add your moves, then press Run.';
  } else if (!program.length) {
    say.textContent = 'Add a move first.';
  } else {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      audio = AC ? new AC() : undefined;
    } catch {
      audio = undefined;
    }
    job = {};
    home();
    buttons();
    say.textContent = 'Running.';
    go(job);
  }
});
adders.forEach((b) => b.addEventListener('click', () => {
  program.push(b.dataset.move);
  edited();
  if (program.length >= MAX) say.textContent = `That is the most moves it can hold (${MAX}).`;
}));
clear.addEventListener('click', () => {
  program = [];
  edited();
  home();
  say.textContent = 'Cleared. Add your moves, then press Run.';
  adders[0].focus();
});
list.addEventListener('click', (e) => {
  const li = e.target.closest('li');
  if (!li || job) return;
  const i = [...list.children].indexOf(li);
  program.splice(i, 1);
  edited();
  (list.children[Math.min(i, program.length - 1)]?.firstChild ?? adders[0]).focus();
});

drawBoard();
drawProgram();
$('toy').hidden = false;
