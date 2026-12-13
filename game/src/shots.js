// Screenshot scenes (?shot=battle|map|reward|boss): real game states staged
// deterministically so screenshots are honest renders of the game's own code.
import { enterNode, choices } from './run.js';
import { playCard, createBattle } from './battle.js';

export function stageShot(r, shot) {
  if (shot === 'map') {
    // A run in progress: three rooms cleared, relics gathered, road ahead lit.
    r.screen = 'map'; r.gold = 132; r.hp = 58;
    r.relics = ['brassCompass', 'tidePearl', 'barnacleCharm'];
    r.deck.push({ id: 'maelstrom', up: false }, { id: 'venomQuill', up: true }, { id: 'shellWall', up: false });
    let at = null;
    for (let step = 0; step < 3; step++) {
      const open = at == null ? choices(r) : r.map.nodes[at].next;
      at = open[0];
      r.map.nodes[at].done = true;
    }
    r.at = at;
    return;
  }
  if (shot === 'reward') {
    r.screen = 'reward'; r.gold = 96; r.hp = 49; r.at = r.map.nodes.find((n) => n.row === 4).id;
    r.relics = ['goldenQuill', 'pearlPressure'];
    r.reward = { gold: 38, cards: ['maelstrom', 'abyssScripture', 'inkstorm'], relic: 'sirenShell', picked: false };
    return;
  }
  if (shot === 'boss') {
    r.relics = ['brassCompass', 'tidePearl', 'pearlPressure', 'barnacleCharm'];
    r.deck.push({ id: 'sunderShell', up: true }, { id: 'eelDance', up: false }, { id: 'eventHorizon', up: false });
    r.at = r.map.bossId;
    enterNode(r, r.map.bossId);
    r.battle.enemies[0].hp = 96;
    r.battle.player.hp = 41; r.hp = 41;
    // The hand is always five distinct cards in the screenshot.
    r.battle.discard.push(...r.battle.hand);
    r.battle.hand = ['quillJab', 'abyssGuard', 'eelDance', 'deepBreath', 'inkSlash']
      .map((id) => ({ id, up: false }));
    r.battle.energy = 4;
    return;
  }
  // battle (cover): mid-fight vs two enemies, a card already played so the
  // discard, energy spend and damage all read at a glance.
  r.relics = ['tidePearl', 'barnacleCharm'];
  r.deck.push({ id: 'inkSplash', up: false }, { id: 'finSlice', up: false }, { id: 'bubbleShield', up: false });
  const first = choices(r)[0];
  enterNode(r, first);
  const b = r.battle;
  if (b.enemies.length === 1) { // stage a second foe so intents read plural
    r.battle = createBattle({ deck: r.deck, enemyIds: ['drownedScribe', 'glassEel'], rng: r.rng, hp: 63, maxHp: r.maxHp, relics: r.relics });
  }
  const bb = r.battle;
  bb.player.hp = 63; r.hp = 63;
  bb.enemies[0].hp = Math.floor(bb.enemies[0].maxHp * 0.62);
  bb.enemies[0].ink = 3;
  if (bb.enemies[1]) bb.enemies[1].vuln = 1;
  const atk = bb.hand.findIndex((c) => c.id === 'inkSlash');
  if (atk >= 0) playCard(bb, atk, 0);
  // Stage a varied five-card hand: attack, skill, power colours all read.
  bb.discard.push(...bb.hand);
  bb.hand = ['abyssGuard', 'quillJab', 'inkSplash', 'pressureSurge', 'finSlice']
    .map((id) => ({ id, up: false }));
  bb.energy = 2; // one card played: the spend reads at a glance
}
