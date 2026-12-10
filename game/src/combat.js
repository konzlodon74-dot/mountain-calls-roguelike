// combat.js - ordinary encounters with telegraphed intent and real choice:
// strike, brace, use gear, or retreat to cover / high ground. Stamina and
// terrain (cover, scree, wind, height) change the maths every turn.
export const INTENTS = {
  strike: 'will STRIKE',
  heavy: 'winds up a HEAVY blow',
  guard: 'GUARDS (next hit halved)',
};
const TERRAIN = {
  T: { name: 'cover (trees)', def: 2, atk: 0 },
  '+': { name: 'high ground', def: 0, atk: 2 },
  ',': { name: 'scree (bad footing)', def: -1, atk: -1 },
  '>': { name: 'storm wind', def: 0, atk: -1 },
  '.': { name: 'open pass', def: 0, atk: 0 },
  ':': { name: 'marked path', def: 0, atk: 0 },
};
export const terrainAt = (ch) => TERRAIN[ch] ?? TERRAIN['.'];

export function nextIntent(foe) {
  foe.turn += 1;
  foe.intent = ['strike', 'heavy', 'guard'][foe.turn % 3];
}

// Resolve one tactical choice. Returns log lines; mutates player + foe.
export function resolveChoice(state, foe, choice, tileCh) {
  const p = state.player, log = [], ground = terrainAt(tileCh);
  let braced = false;
  if (choice === 'strike') {
    if (p.stamina < 2) { log.push('Too winded to strike (needs 2 stamina).'); }
    else {
      p.stamina -= 2;
      let dmg = 4 + ground.atk + (state.gear.has('axe') ? 1 : 0);
      if (foe.intent === 'guard') dmg = Math.ceil(dmg / 2);
      foe.hp -= dmg;
      log.push(`You strike the ${foe.name} for ${dmg} (${ground.name}).`);
    }
  } else if (choice === 'brace') {
    braced = true; p.stamina = Math.min(p.maxStamina, p.stamina + 3);
    log.push('You brace behind your pack (+3 stamina, damage halved).');
  } else if (choice === 'gear') {
    if (p.stamina < 3) log.push('Too winded for gear (needs 3 stamina).');
    else if (state.gear.has('lantern')) {
      p.stamina -= 3; foe.hp -= 2; foe.intent = 'guard';
      log.push(`Lantern flare! ${foe.name} is blinded (-2 HP, forced to guard).`);
    } else if (state.gear.has('ward')) {
      p.stamina -= 3; p.hp = Math.min(p.maxHp, p.hp + 4);
      log.push('Ward Charm glows: +4 HP.');
    } else log.push('No usable gear yet. Find the Lantern or Ward Charm.');
  } else if (choice === 'retreat') {
    // Step to the best neighbouring tile: cover first, then high ground.
    const opts = [[0, -1], [0, 1], [-1, 0], [1, 0]]
      .map(([dx, dy]) => ({ x: p.x + dx, y: p.y + dy }))
      .filter((t) => state.passable(t.x, t.y));
    opts.sort((a, b) => terrainAt(state.tile(a.x, b.y)).def - terrainAt(state.tile(a.x, a.y)).def);
    const best = opts.find((t) => 'T+'.includes(state.tile(t.x, t.y))) ?? opts[0];
    if (best) {
      p.x = best.x; p.y = best.y;
      log.push(`You retreat to ${terrainAt(state.tile(p.x, p.y)).name}.`);
      if (Math.abs(p.x - foe.x) + Math.abs(p.y - foe.y) > 1) {
        log.push(`You break away from the ${foe.name}.`);
        return { log, ended: true };
      }
    } else log.push('Nowhere to retreat!');
  }
  if (foe.hp <= 0) {
    foe.alive = false;
    log.push(`${foe.name} falls. The pass is quiet again.`);
    return { log, ended: true, killed: true };
  }
  // Foe acts on the intent it telegraphed last turn.
  if (foe.intent === 'guard') log.push(`${foe.name} guards, watching you.`);
  else {
    let dmg = foe.dmg + (foe.intent === 'heavy' ? 2 : 0) - ground.def;
    if (braced) dmg = Math.ceil(dmg / 2);
    dmg = Math.max(0, dmg);
    p.hp -= dmg;
    log.push(`${foe.name} ${foe.intent === 'heavy' ? 'lands its HEAVY blow' : 'strikes'} for ${dmg}.`);
  }
  nextIntent(foe);
  return { log, ended: false };
}
