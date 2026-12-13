// Pure battle engine: hand of five, energy, block, Ink, Vulnerable, Weak,
// enemy intents. No DOM here, so test.js can simulate whole runs headless.
import { HAND_SIZE, BASE_ENERGY } from './config.js';
import { cardDef } from './cards.js';
import { ENEMIES } from './enemies.js';

export function createBattle({ deck, enemyIds, rng, hp, maxHp, relics = [] }) {
  const b = {
    rng, turn: 0, over: null, log: [], floaters: [],
    player: { hp, maxHp, block: 0, str: 0, weak: 0, vuln: 0, ink: 0, thorns: 0, powers: {} },
    drawPile: rng.shuffle(deck), hand: [], discard: [], exhaust: [],
    energy: 0, maxEnergy: BASE_ENERGY, cardsPlayed: 0,
    enemies: enemyIds.map((id, i) => {
      const def = ENEMIES[id];
      return {
        id, name: def.name, art: def.art, scale: def.scale, boss: !!def.boss, elite: !!def.elite,
        hp: rng.int(def.hp[0], def.hp[1]), maxHp: 0, block: 0, str: 0,
        weak: 0, vuln: 0, ink: 0, pattern: def.pattern, step: i % def.pattern.length, intent: null,
      };
    }),
    relics,
  };
  for (const e of b.enemies) { e.maxHp = e.hp; e.intent = e.pattern[e.step]; }
  if (relics.includes('pearlPressure')) b.player.str += 1;
  if (relics.includes('barnacleCharm')) b.player.block += 6;
  if (relics.includes('sirenShell')) for (const e of b.enemies) e.weak += 1;
  startPlayerTurn(b, true);
  return b;
}
function drawCards(b, n) {
  for (let i = 0; i < n; i++) {
    if (b.drawPile.length === 0) {
      if (b.discard.length === 0) return;
      b.drawPile = b.rng.shuffle(b.discard);
      b.discard = [];
    }
    if (b.hand.length < 10) b.hand.push(b.drawPile.pop());
    else b.discard.push(b.drawPile.pop());
  }
}
function startPlayerTurn(b, first = false) {
  b.turn++;
  if (!first) b.player.block = 0;
  b.maxEnergy = BASE_ENERGY + (b.player.powers.crown ? 1 : 0);
  b.energy = b.maxEnergy + (first && b.relics.includes('tidePearl') ? 1 : 0);
  const draw = HAND_SIZE + (first && b.relics.includes('brassCompass') ? 2 : 0);
  drawCards(b, Math.max(0, draw - b.hand.filter((c) => cardDef(c).retain).length));
  b.log.push(`Turn ${b.turn}: draw to ${b.hand.length}, ${b.energy} energy.`);
}
function damageEnemy(b, e, raw) {
  let dmg = Math.max(0, Math.floor(raw * (e.vuln > 0 ? 1.5 : 1)));
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked; dmg -= blocked; e.hp -= dmg;
  b.floaters.push({ target: e, text: blocked && !dmg ? 'Blocked' : `-${dmg}`, kind: 'dmg' });
  if (e.hp <= 0 && b.enemies.every((x) => x.hp <= 0)) b.over = 'won';
  return dmg;
}
function damagePlayer(b, raw) {
  let dmg = Math.max(0, Math.floor(raw * (b.player.vuln > 0 ? 1.5 : 1)));
  const blocked = Math.min(b.player.block, dmg);
  b.player.block -= blocked; dmg -= blocked; b.player.hp -= dmg;
  b.floaters.push({ target: 'player', text: blocked && !dmg ? 'Blocked' : `-${dmg}`, kind: 'hurt' });
  if (b.player.hp <= 0) { b.player.hp = 0; b.over = 'lost'; }
  return dmg;
}
export function playableCards(b) {
  return b.hand.map((c, i) => (cardDef(c).cost <= b.energy && !b.over ? i : -1)).filter((i) => i >= 0);
}
export function needsTarget(entry) {
  const d = cardDef(entry);
  return !d.all && (d.dmg || d.ink || d.vuln || d.weak) && d.type === 'attack' || (!d.all && (d.ink || d.vuln) && d.type !== 'skill');
}
export function playCard(b, handIdx, targetIdx = 0) {
  if (b.over) return false;
  const entry = b.hand[handIdx];
  if (!entry) return false;
  const d = cardDef(entry);
  if (d.cost > b.energy) return false;
  const alive = b.enemies.filter((e) => e.hp > 0);
  if (alive.length === 0) return false;
  const target = b.enemies[targetIdx]?.hp > 0 ? b.enemies[targetIdx] : alive[0];
  b.energy -= d.cost;
  b.hand.splice(handIdx, 1);
  b.cardsPlayed++;
  const targets = d.all ? alive : [target];
  const dealt = Math.floor((d.dmg + b.player.str) * (b.player.weak > 0 ? 0.75 : 1));
  if (d.dmg) for (const e of targets) for (let h = 0; h < (d.hits || 1); h++) if (e.hp > 0) damageEnemy(b, e, dealt);
  for (const e of targets) {
    if (d.ink) e.ink += d.ink;
    if (d.vuln) e.vuln += d.vuln;
    if (d.weak) e.weak += d.weak;
  }
  if (d.block) { b.player.block += d.block; b.floaters.push({ target: 'player', text: `+${d.block} Block`, kind: 'block' }); }
  if (d.str) b.player.str += d.str;
  if (d.thorns) b.player.thorns += d.thorns;
  if (d.heal) b.player.hp = Math.min(b.player.maxHp, b.player.hp + d.heal);
  if (d.selfDmg) damagePlayer(b, d.selfDmg);
  if (d.energy) b.energy += d.energy;
  if (d.power) b.player.powers[d.power] = true;
  if (d.draw) drawCards(b, d.draw);
  (d.exhaust || d.type === 'power' ? b.exhaust : b.discard).push(entry);
  b.log.push(`Played ${d.name}.`);
  if (b.enemies.every((e) => e.hp <= 0)) b.over = 'won';
  return true;
}
export function endTurn(b) {
  if (b.over) return;
  const kept = [];
  for (const c of b.hand) (cardDef(c).retain ? kept : b.discard).push(c);
  b.hand = kept;
  // Enemies act on the intents they showed.
  for (const e of b.enemies) {
    if (e.hp <= 0 || b.over) continue;
    if (e.ink > 0) { e.hp -= e.ink; b.floaters.push({ target: e, text: `-${e.ink} Ink`, kind: 'ink' }); e.ink = Math.max(0, e.ink - 1); }
    if (e.hp <= 0) continue;
    e.block = 0;
    const it = e.intent;
    if (it.kind === 'attack') {
      const per = Math.max(0, Math.floor((it.dmg + e.str) * (e.weak > 0 ? 0.75 : 1)));
      for (let h = 0; h < (it.hits || 1); h++) {
        damagePlayer(b, per);
        if (b.player.thorns && e.hp > 0) damageEnemy(b, e, b.player.thorns);
        if (b.over) break;
      }
    } else if (it.kind === 'block') e.block += it.n;
    else if (it.kind === 'buff') e.str += it.str;
    else if (it.kind === 'ink') b.player.ink += it.n;
    else if (it.kind === 'debuff') { if (it.weak) b.player.weak += it.weak; if (it.vuln) b.player.vuln += it.vuln; }
    e.step = (e.step + 1) % e.pattern.length;
    e.intent = e.pattern[e.step];
    if (e.weak > 0) e.weak--;
    if (e.vuln > 0) e.vuln--;
  }
  if (b.enemies.every((e) => e.hp <= 0)) { b.over = 'won'; return; }
  if (b.over) return;
  if (b.player.ink > 0) { damagePlayer(b, b.player.ink); b.player.ink = Math.max(0, b.player.ink - 1); }
  if (b.player.weak > 0) b.player.weak--;
  if (b.player.vuln > 0) b.player.vuln--;
  if (!b.over) startPlayerTurn(b);
}
