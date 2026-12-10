// main.js - game state, keyboard turns, quest/return flow, and the
// deterministic ?shot=cover|map|return|end staging used for screenshots.
import { buildWorld, changePass, gateFor, GEAR, W, H } from './world.js';
import { resolveChoice } from './combat.js';
import { mapHtml, panelHtml } from './render.js';
import { readSeed } from './rng.js';

const params = new URLSearchParams(location.search);
const seed = readSeed(params);
const world = buildWorld(seed);

const state = {
  seed, world, phase: 'quest', foe: null, gear: new Set(),
  player: { x: world.start.x, y: world.start.y, hp: 16, maxHp: 16, stamina: 8, maxStamina: 8 },
  log: ['The mountain calls. Cross the nine regions to the Summit Shrine (!).'],
  tile(x, y) { return world.grid[y]?.[x] ?? '^'; },
  passable(x, y) {
    if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) return false;
    const ch = this.tile(x, y);
    if (ch === '^' || ch === '#') return false;
    const gate = gateFor(ch);
    return !gate || this.gear.has(gate);
  },
};

function draw() {
  document.getElementById('map').innerHTML = mapHtml(state);
  document.getElementById('panel').innerHTML = panelHtml(state);
  document.getElementById('seedline').textContent =
    `seed ${seed} - nine connected regions - quest: ${world.quest.title}`;
}

function die() { state.phase = 'dead'; state.log.push('Death ends the run.'); }
function finishQuest() {
  if (state.phase !== 'quest') return;
  state.phase = 'return';
  changePass(world);
  state.log.push('Quest complete! Avalanche! The old pass is sealed (#).');
  state.log.push('A marked path (:) leads west, then south home to S.');
}

function afterMove() {
  const p = state.player, ch = state.tile(p.x, p.y);
  const item = world.gear.find((g) => !g.taken && g.x === p.x && g.y === p.y);
  if (item) {
    item.taken = true; state.gear.add(item.id);
    state.log.push(`Picked up ${GEAR[item.id].name} - now you can cross ${GEAR[item.id].opens}.`);
    world.grid[p.y][p.x] = '.';
  }
  if (ch === '&' && !state.gear.has('ward')) { p.hp -= 1; state.log.push('Cursewood drains you (-1 HP).'); }
  p.stamina = Math.min(p.maxStamina, p.stamina + 1);
  const near = world.enemies.find((e) => e.alive && Math.abs(e.x - p.x) + Math.abs(e.y - p.y) <= 1);
  if (near) { state.foe = near; state.log.push(`${near.name} blocks the pass! Choose 1-4.`); }
  if (ch === '!' && world.quest.id !== 'beast') finishQuest();
  if (state.phase === 'return' && ch === 'S') { state.phase = 'won'; state.log.push('Home. The mountain lets you go.'); }
  if (p.hp <= 0) die();
}

function move(dx, dy) {
  if (state.phase === 'dead' || state.phase === 'won') return;
  const p = state.player, nx = p.x + dx, ny = p.y + dy;
  const foe = world.enemies.find((e) => e.alive && e.x === nx && e.y === ny);
  if (foe) { state.foe = foe; state.log.push(`You face the ${foe.name}. Choose 1-4.`); draw(); return; }
  if (!state.passable(nx, ny)) {
    const gate = gateFor(state.tile(nx, ny));
    state.log.push(gate ? `Blocked: you need the ${GEAR[gate].name} to cross ${GEAR[gate].opens}.` : 'Solid mountain. The pass goes another way.');
    draw(); return;
  }
  p.x = nx; p.y = ny;
  afterMove();
  draw();
}

const CHOICES = { 1: 'strike', 2: 'brace', 3: 'gear', 4: 'retreat' };
addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (k === 'r') { location.search = `?seed=${seed + 1}`; return; }
  if (state.foe?.alive && CHOICES[k]) {
    const res = resolveChoice(state, state.foe, CHOICES[k], state.tile(state.player.x, state.player.y));
    state.log.push(...res.log);
    if (res.killed && state.foe.boss) finishQuest();
    if (res.ended) state.foe = null;
    if (state.player.hp <= 0) die();
    draw(); return;
  }
  const dirs = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1],
                 arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
  if (dirs[k]) { ev.preventDefault(); move(...dirs[k]); }
});

// --- Screenshot staging: real game state, posed deterministically. ---
function stage(shot) {
  const p = state.player;
  if (shot === 'cover') {
    // Mid ordinary encounter on cover, gear partly collected.
    state.gear = new Set(['axe', 'lantern']);
    p.x = 24; p.y = 12; world.grid[p.y][p.x] = 'T';
    const foe = world.enemies[0];
    Object.assign(foe, { x: 25, y: 12, hp: 5, intent: 'heavy', alive: true });
    state.foe = foe; p.hp = 12; p.stamina = 6;
    state.log = [`${foe.name} blocks the Long Pass!`, 'It winds up a HEAVY blow. Brace, flare the Lantern, or retreat to cover?'];
  } else if (shot === 'map') {
    state.gear = new Set(['rope']);
    p.x = 10; p.y = 18;
    state.log = ['Nine regions, one pass, one quest.', 'Gear gates the danger: glacier, cave, chasm, cursewood.'];
  } else if (shot === 'return') {
    state.gear = new Set(['axe', 'lantern', 'rope', 'ward']);
    finishQuest();
    p.x = world.shrine.x - 3; p.y = 3; p.hp = 9;
    state.log = ['Quest complete! Avalanche seals the old pass (#).', 'Storm rakes the east. Follow the marked path (:) home to S.'];
  } else if (shot === 'end') {
    state.gear = new Set(['axe', 'lantern', 'rope', 'ward']);
    changePass(world);
    state.phase = 'won';
    p.x = world.start.x; p.y = world.start.y; p.hp = 7;
    state.log = ['You crossed all nine regions and came home.', `VICTORY - quest done: ${world.quest.title}.`];
  }
}
const shot = params.get('shot');
if (shot) stage(shot);
draw();
