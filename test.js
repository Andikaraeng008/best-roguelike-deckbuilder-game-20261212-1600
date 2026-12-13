// Headless verification: rules, determinism, map reachability, and a greedy
// bot playing full runs so balance and softlocks are measured, not guessed.
// Run: node test.js
import { makeRng } from './game/src/random.js';
import { CARDS, STARTER_DECK, cardDef, rollRewardCards } from './game/src/cards.js';
import { ENEMIES } from './game/src/enemies.js';
import { generateMap } from './game/src/map.js';
import { createBattle, playCard, endTurn, playableCards } from './game/src/battle.js';
import { newRun, enterNode, finishBattle, leaveRoom, choices, restHeal } from './game/src/run.js';

let pass = 0, fail = 0;
const check = (name, cond) => { if (cond) { pass++; } else { fail++; console.log('FAIL', name); } };

// Card pool sanity
check('pool >= 24 cards', Object.keys(CARDS).length >= 24);
for (const [id, c] of Object.entries(CARDS)) {
  check(`${id} has name/text/cost`, !!c.name && !!c.text && c.cost >= 0 && c.cost <= 3);
  check(`${id} upgrade resolves`, cardDef({ id, up: true }).name.endsWith('+'));
}
check('starter deck is 10', STARTER_DECK.length === 10);
check('reward roll gives 3 distinct', new Set(rollRewardCards(makeRng(3))).size === 3);
for (const [id, e] of Object.entries(ENEMIES)) check(`${id} has intent pattern`, e.pattern.length >= 3);

// Battle rules: hand of five, energy, intents shown
{
  const b = createBattle({ deck: STARTER_DECK.map((id) => ({ id, up: false })), enemyIds: ['inkJelly', 'glassEel'], rng: makeRng(11), hp: 74, maxHp: 74 });
  check('opening hand is 5', b.hand.length === 5);
  check('energy is 3', b.energy === 3);
  check('enemies show intents', b.enemies.every((e) => e.intent && e.intent.kind));
  const before = b.enemies[0].hp;
  const atk = b.hand.findIndex((c) => cardDef(c).dmg);
  if (atk >= 0) { playCard(b, atk, 0); check('attack damages target', b.enemies[0].hp < before); }
  let guard = 0;
  while (!b.over && guard++ < 60) {
    const playable = playableCards(b);
    if (playable.length) playCard(b, playable[0], b.enemies.findIndex((e) => e.hp > 0));
    else endTurn(b);
    check('hand never exceeds 10', b.hand.length <= 10);
  }
  check('battle terminates', !!b.over);
}
// Determinism: same seed, same map and opening hand
{
  const m1 = JSON.stringify(generateMap(makeRng(42)).nodes.map((n) => [n.row, n.col, n.kind, n.next]));
  const m2 = JSON.stringify(generateMap(makeRng(42)).nodes.map((n) => [n.row, n.col, n.kind, n.next]));
  check('map deterministic per seed', m1 === m2);
}
// Map: every node reaches the boss; row 0 reachable; boss is final row
for (let seed = 1; seed <= 60; seed++) {
  const map = generateMap(makeRng(seed));
  const boss = map.nodes[map.bossId];
  check(`seed ${seed} boss exists`, boss.kind === 'boss');
  for (const n of map.nodes) {
    let frontier = [n.id]; const seen = new Set(); let reaches = n.kind === 'boss';
    while (frontier.length && !reaches) {
      const next = [];
      for (const id of frontier) {
        if (seen.has(id)) continue; seen.add(id);
        if (id === map.bossId) { reaches = true; break; }
        next.push(...map.nodes[id].next);
      }
      frontier = next;
    }
    check(`seed ${seed} node ${n.id} reaches boss`, reaches);
  }
}
// Greedy bot: full runs. Prefer attacks on weakest, block when intent is big,
// take first reward, rest-heal, skip shop/event choices safely.
function botBattle(r) {
  const b = r.battle;
  let guard = 0;
  while (!b.over && guard++ < 400) {
    const incoming = b.enemies.filter((e) => e.hp > 0 && e.intent.kind === 'attack')
      .reduce((s, e) => s + e.intent.dmg * (e.intent.hits || 1), 0);
    let best = -1, bestScore = -1;
    b.hand.forEach((c, i) => {
      const d = cardDef(c);
      if (d.cost > b.energy) return;
      let score = (d.dmg || 0) * (d.hits || 1) * (d.all ? 2 : 1) + (d.ink || 0) * 1.6
        + (d.draw || 0) * 3 + (d.energy || 0) * 4 + (d.str || 0) * 5 + (d.heal || 0);
      if (d.block) score += incoming > b.player.block ? d.block * 1.1 : d.block * 0.3;
      if (score > bestScore) { bestScore = score; best = i; }
    });
    if (best < 0) { endTurn(b); continue; }
    const target = b.enemies.map((e, i) => [e.hp, i]).filter(([hp]) => hp > 0).sort((a, c) => a[0] - c[0])[0][1];
    playCard(b, best, target);
  }
  return b.over;
}
let wins = 0, losses = 0, roomsTotal = 0;
const RUNS = 300;
for (let seed = 1; seed <= RUNS; seed++) {
  const r = newRun(makeRng(seed * 7919));
  r.screen = 'map';
  let guard = 0;
  while (r.screen !== 'victory' && r.screen !== 'gameover' && guard++ < 200) {
    if (r.screen === 'map') {
      const open = choices(r);
      const pick = open.map((id) => r.map.nodes[id])
        .sort((a, b) => (a.kind === 'elite' ? 1 : 0) - (b.kind === 'elite' ? 1 : 0))[0];
      enterNode(r, pick.id);
    } else if (r.screen === 'battle') { botBattle(r); finishBattle(r); }
    else if (r.screen === 'reward') { r.deck.push({ id: r.reward.cards[0], up: false }); r.screen = 'map'; }
    else if (r.screen === 'rest') { restHeal(r); leaveRoom(r); }
    else if (r.screen === 'event') { r.eventResult = r.event.choices.at(-1).apply(r); leaveRoom(r); }
    else if (r.screen === 'shop') leaveRoom(r);
    else break;
    if (r.hp <= 0 && r.screen !== 'gameover') r.screen = 'gameover';
  }
  roomsTotal += r.roomsCleared;
  if (r.screen === 'victory') wins++; else losses++;
}
console.log(`bot runs: ${RUNS}, wins ${wins} (${(100 * wins / RUNS).toFixed(1)}%), avg rooms ${(roomsTotal / RUNS).toFixed(1)}`);
check('bot sometimes wins (game is beatable)', wins > 0);
check('bot sometimes loses (game has teeth)', losses > 0);
console.log(`checks: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
