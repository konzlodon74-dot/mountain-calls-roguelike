// render.js - ASCII map + side panel. Big monospace, high contrast,
// designed to stay legible when the screenshot is shrunk to a contact sheet.
import { W, H, REGIONS, GEAR, regionAt } from './world.js';
import { INTENTS, terrainAt } from './combat.js';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const CLASS = {
  '@': 'you', '!': 'goal', S: 'goal', '^': 'mtn', '#': 'mtn', '~': 'ice',
  '%': 'dark', '=': 'chasm', '&': 'curse', T: 'tree', ':': 'path',
  g: 'foe', k: 'foe', v: 'foe', B: 'boss',
  a: 'gear', l: 'gear', r: 'gear', w: 'gear',
};

export function mapHtml(state) {
  const { world, player } = state;
  const foes = new Map(world.enemies.filter((e) => e.alive).map((e) => [`${e.x},${e.y}`, e.glyph]));
  let html = '';
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let ch = world.grid[y][x];
      if (foes.has(`${x},${y}`)) ch = foes.get(`${x},${y}`);
      if (player.x === x && player.y === y) ch = '@';
      html += `<span class="${CLASS[ch] ?? 'gnd'}">${esc(ch)}</span>`;
    }
    html += '\n';
  }
  return html;
}

const bar = (v, max, ch) => ch.repeat(Math.max(0, v)) + '-'.repeat(Math.max(0, max - v));

export function panelHtml(state) {
  const { world, player, seed, phase, foe, log } = state;
  const region = regionAt(player.x, player.y);
  const gearList = Object.entries(GEAR).map(([id, g]) =>
    `<div class="${state.gear.has(id) ? 'have' : 'lack'}">${state.gear.has(id) ? '[x]' : '[ ]'} ${g.glyph} ${g.name} - opens ${g.opens}</div>`).join('');
  let encounter = '';
  if (foe && foe.alive) {
    encounter = `<div class="fight"><div class="fight-title">ENCOUNTER: ${foe.name} (${foe.glyph}) HP ${foe.hp}/${foe.maxHp}</div>
      <div class="intent">Intent: ${foe.name} ${INTENTS[foe.intent]} for ${foe.dmg + (foe.intent === 'heavy' ? 2 : 0)}.</div>
      <div>You stand on ${terrainAt(state.tile(player.x, player.y)).name}.</div>
      <div class="opts"><span>1 STRIKE (2 stam)</span><span>2 BRACE (+3 stam)</span>
      <span>3 USE GEAR (3 stam)</span><span>4 RETREAT to cover</span></div></div>`;
  }
  const banner = phase === 'return'
    ? '<div class="banner">QUEST DONE. Avalanche seals the old pass (#), storm rakes the east (&gt;). Follow the marked path (:) home to S.</div>'
    : phase === 'won' ? '<div class="banner win">VICTORY - you came down from the mountain alive. Press R for a new seed.</div>'
    : phase === 'dead' ? '<div class="banner dead">YOU DIED on the pass. The mountain keeps its secret. Press R to try again.</div>'
    : '';
  return `
    <div class="row"><b>SEED</b> ${seed} &nbsp; <b>REGION</b> ${region + 1}/9 ${REGIONS[region]}</div>
    <div class="quest">QUEST: ${world.quest.title}<br><span>${phase === 'return' ? 'Return to the start (S) alive.' : world.quest.verb}</span></div>
    <div class="clue">${world.quest.clue}</div>
    <div class="vitals">HP <span class="hp">${bar(player.hp, player.maxHp, '#')}</span> ${player.hp}/${player.maxHp}<br>
    STAMINA <span class="stam">${bar(player.stamina, player.maxStamina, '*')}</span> ${player.stamina}/${player.maxStamina}</div>
    <div class="gear"><b>GEAR (gates danger)</b>${gearList}</div>
    ${banner}${encounter}
    <div class="log">${log.slice(-4).map((l) => `<div>&gt; ${esc(l)}</div>`).join('')}</div>
    <div class="legend">@ you &nbsp; ! shrine &nbsp; S start &nbsp; ^ mountain &nbsp; T cover &nbsp; + high &nbsp; , scree &nbsp; &gt; wind<br>
    ~ glacier &nbsp; % cave &nbsp; = chasm &nbsp; &amp; cursewood &nbsp; g/k/v foes &nbsp; a/l/r/w gear</div>`;
}
