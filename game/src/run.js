// Run state: one descent. Deck, gold, relics, map position, room flow.
// Screens: title -> map -> battle/reward/rest/shop/event -> victory/gameover.
import { PLAYER, REWARD, SHOP, REST_HEAL } from './config.js';
import { STARTER_DECK, CARDS, rollRewardCards } from './cards.js';
import { encounterFor } from './enemies.js';
import { generateMap, reachableFrom } from './map.js';
import { createBattle } from './battle.js';

export const RELICS = {
  brassCompass: { name: 'Brass Compass', icon: '✦', text: 'Draw 2 extra cards on turn 1.' },
  tidePearl: { name: 'Tide Pearl', icon: '◐', text: '+1 Energy on turn 1.' },
  pearlPressure: { name: 'Pearl of Pressure', icon: '●', text: 'Start battles with 1 Strength.' },
  barnacleCharm: { name: 'Barnacle Charm', icon: '⬢', text: 'Start battles with 6 Block.' },
  sirenShell: { name: 'Siren Shell', icon: '♫', text: 'Enemies start with 1 Weak.' },
  goldenQuill: { name: 'Golden Quill', icon: '✎', text: 'Gain 50% more gold.' },
  glassAnchor: { name: 'Glass Anchor', icon: '⚓', text: '+10 Max HP and heal 10.' },
  inkwellHeart: { name: 'Inkwell Heart', icon: '♥', text: 'Heal 5 HP after every battle.' },
};
export const EVENTS = [
  { title: 'The Sunken Library', text: 'A drowned library hums with unwritten pages. One page bears your name.',
    choices: [
      { label: 'Read your page (lose 6 HP, gain a rare card)', apply: (r) => { r.hp -= 6; r.deck.push({ id: r.rng.pick(['leviathanCall', 'abyssScripture', 'eventHorizon', 'inkstorm']), up: false }); return 'The page rewrites you.'; } },
      { label: 'Shelve it gently (heal 12 HP)', apply: (r) => { r.hp = Math.min(r.maxHp, r.hp + 12); return 'The library exhales. You rest.'; } },
    ] },
  { title: 'A Merchant of Bubbles', text: '“Memories for gold, gold for memories,” bubbles the merchant.',
    choices: [
      { label: 'Sell a memory (remove a card, gain 60 gold)', apply: (r) => { if (r.deck.length > 5) r.deck.splice(r.rng.int(0, r.deck.length - 1), 1); r.gold += 60; return 'Lighter, richer, unsure why.'; } },
      { label: 'Buy a memory (pay 40 gold, gain a relic)', apply: (r) => { if (r.gold >= 40) { r.gold -= 40; gainRelic(r); return 'It was yours all along.'; } return 'You cannot afford your own past.'; } },
      { label: 'Swim on', apply: () => 'The bubbles follow, then fade.' },
    ] },
  { title: 'The Pressure Shrine', text: 'Stone hands press down on a glowing altar. The deep offers strength at a price.',
    choices: [
      { label: 'Kneel (lose 8 Max HP, upgrade 2 cards)', apply: (r) => { r.maxHp -= 8; r.hp = Math.min(r.hp, r.maxHp); let n = 0; for (const c of r.deck) if (!c.up && n < 2) { c.up = true; n++; } return 'Pressure makes diamonds of paper.'; } },
      { label: 'Leave an offering (pay 30 gold, heal 15 HP)', apply: (r) => { if (r.gold >= 30) { r.gold -= 30; r.hp = Math.min(r.maxHp, r.hp + 15); return 'The hands lift, briefly.'; } return 'Empty pockets, heavy water.'; } },
    ] },
];
export function gainRelic(r) {
  const pool = Object.keys(RELICS).filter((id) => !r.relics.includes(id));
  if (!pool.length) { r.gold += 80; return null; }
  const id = r.rng.pick(pool);
  r.relics.push(id);
  if (id === 'glassAnchor') { r.maxHp += 10; r.hp = Math.min(r.maxHp, r.hp + 10); }
  return id;
}
export function newRun(rng) {
  return {
    rng, screen: 'title', hp: PLAYER.maxHp, maxHp: PLAYER.maxHp, gold: PLAYER.startGold,
    deck: STARTER_DECK.map((id) => ({ id, up: false })), relics: [],
    map: generateMap(rng), at: null, battle: null, reward: null, shop: null,
    event: null, eventResult: null, roomsCleared: 0, kills: 0, startedAt: Date.now(),
  };
}
export function choices(r) { return reachableFrom(r.map, r.at); }
export function enterNode(r, nodeId) {
  const node = r.map.nodes[nodeId];
  r.at = nodeId;
  r.eventResult = null;
  if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') {
    r.battle = createBattle({
      deck: r.deck, enemyIds: encounterFor(r.rng, node.row, node.kind),
      rng: r.rng, hp: r.hp, maxHp: r.maxHp, relics: r.relics,
    });
    r.battleKind = node.kind;
    r.screen = 'battle';
  } else if (node.kind === 'rest') r.screen = 'rest';
  else if (node.kind === 'event') { r.event = r.rng.pick(EVENTS); r.screen = 'event'; }
  else if (node.kind === 'shop') {
    r.shop = {
      cards: rollRewardCards(r.rng, 3).map((id) => ({ id, price: SHOP.card[['common', 'uncommon', 'rare'].indexOf(CARDS[id].rarity)], sold: false })),
      relicPrice: SHOP.relic, relicSold: false, removePrice: SHOP.remove, removed: false,
    };
    r.screen = 'shop';
  }
  return node;
}
export function finishBattle(r) {
  const b = r.battle;
  r.hp = b.player.hp;
  r.kills += b.enemies.length;
  r.roomsCleared++;
  r.map.nodes[r.at].done = true;
  if (b.over === 'lost') { r.screen = 'gameover'; return; }
  if (r.battleKind === 'boss') { r.screen = 'victory'; return; }
  let gold = r.battleKind === 'elite' ? r.rng.int(...REWARD.goldElite) : r.rng.int(...REWARD.goldBattle);
  if (r.relics.includes('goldenQuill')) gold = Math.floor(gold * 1.5);
  r.gold += gold;
  if (r.relics.includes('inkwellHeart')) r.hp = Math.min(r.maxHp, r.hp + 5);
  const relic = r.battleKind === 'elite' ? gainRelic(r) : null;
  r.reward = { gold, cards: rollRewardCards(r.rng, 3), relic, picked: false };
  r.screen = 'reward';
}
export function leaveRoom(r) {
  if (r.at != null) r.map.nodes[r.at].done = true;
  r.roomsCleared++;
  r.screen = 'map';
}
export function restHeal(r) { r.hp = Math.min(r.maxHp, r.hp + Math.floor(r.maxHp * REST_HEAL)); }
