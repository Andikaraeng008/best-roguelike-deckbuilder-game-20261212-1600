// Inkbound Abyss wiring: run state, input actions, animation loop.
// A roguelike deckbuilder — hand of five, energy, enemy intents, and a map
// of rooms that ends at the Leviathan. Offline, painted art in game/art/, no network.
import { makeRng, seedFromUrl } from './random.js';
import { cardDef } from './cards.js';
import { playCard, endTurn, needsTarget } from './battle.js';
import { newRun, enterNode, finishBattle, leaveRoom, restHeal, gainRelic } from './run.js';
import { bindInput, regionAt } from './input.js';
import { sfx, toggleMute } from './audio.js';
import { stageShot } from './shots.js';
import {
  drawBackground, drawBattleScreen, drawMapScreen, drawRewardScreen, drawRestScreen,
  drawShopScreen, drawEventScreen, drawTitleScreen, drawEndScreen, drawDeckOverlay, drawFloaters,
} from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const seed = seedFromUrl();
let run = newRun(makeRng(seed));
const ui = { hover: null, selected: null, restMode: null, shopMode: null, deckOpen: false, floaters: [] };
let regions = [];

const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(run, shot);

function announce(s) { status.textContent = s; }
function drainFloaters() {
  const b = run.battle;
  if (!b) return;
  for (const f of b.floaters.splice(0)) {
    const alive = b.enemies.filter((e) => e.hp > 0);
    let x = 205, y = 210;
    if (f.target !== 'player') {
      const i = Math.max(0, alive.indexOf(f.target));
      x = (alive.length === 1 ? [880] : alive.length === 2 ? [740, 1020] : [660, 880, 1100])[i] || 880;
      y = 215;
    }
    ui.floaters.push({ ...f, x: x + (ui.floaters.length % 3 - 1) * 34, y, at: performance.now() });
  }
}
function afterBattleAction() {
  drainFloaters();
  if (run.battle?.over) {
    if (run.battle.over === 'won') sfx.win(); else sfx.lose();
    ui.selected = null;
    setTimeout(() => { finishBattle(run); announce(run.screen); }, 900);
  }
}
function tryPlayCard(i, targetIdx) {
  const b = run.battle;
  const entry = b.hand[i];
  if (!entry) return;
  const d = cardDef(entry);
  if (d.cost > b.energy) { announce(`Not enough energy for ${d.name}`); return; }
  if (targetIdx == null && needsTarget(entry) && b.enemies.filter((e) => e.hp > 0).length > 1) {
    ui.selected = i;
    announce(`Choose a target for ${d.name}`);
    return;
  }
  const firstAlive = b.enemies.findIndex((e) => e.hp > 0);
  if (playCard(b, i, targetIdx ?? firstAlive)) {
    ui.selected = null;
    if (d.dmg) sfx.hit(); else if (d.block) sfx.block(); else sfx.card();
    announce(`Played ${d.name}. Energy ${b.energy}.`);
    afterBattleAction();
  }
}
function act(region) {
  if (!region) return;
  const { action, data } = region;
  if (ui.deckOpen && action !== 'closeDeck') return;
  switch (action) {
    case 'deck': ui.deckOpen = true; break;
    case 'closeDeck': ui.deckOpen = false; break;
    case 'start': run.screen = 'map'; sfx.turn(); announce('Choose a room on the map.'); break;
    case 'restart': run = newRun(makeRng(seed + Math.floor(Math.random() * 1e9))); run.screen = 'map'; ui.selected = null; break;
    case 'node': enterNode(run, data); ui.restMode = null; ui.shopMode = null; sfx.turn();
      announce(run.screen === 'battle' ? `Battle: ${run.battle.enemies.map((e) => e.name).join(', ')}` : run.screen); break;
    case 'card': tryPlayCard(data, null); break;
    case 'enemy': if (ui.selected != null) tryPlayCard(ui.selected, data); break;
    case 'endTurn':
      if (run.screen === 'battle' && !run.battle.over) {
        endTurn(run.battle); ui.selected = null; sfx.turn();
        announce(`Turn ${run.battle.turn}. Energy ${run.battle.energy}.`);
        afterBattleAction();
      }
      break;
    case 'rewardCard': run.deck.push({ id: data, up: false }); sfx.gold(); run.screen = 'map'; break;
    case 'rewardSkip': run.screen = 'map'; break;
    case 'restHeal': restHeal(run); sfx.gold(); leaveRoom(run); break;
    case 'restUpgrade': ui.restMode = 'upgrade'; break;
    case 'upgradeCard': run.deck[data].up = true; sfx.gold(); ui.restMode = null; leaveRoom(run); break;
    case 'buyCard': {
      const item = run.shop.cards[data];
      if (!item.sold && run.gold >= item.price) {
        run.gold -= item.price; item.sold = true;
        run.deck.push({ id: item.id, up: false }); sfx.gold();
      }
      break;
    }
    case 'buyRelic':
      if (!run.shop.relicSold && run.gold >= run.shop.relicPrice) {
        run.gold -= run.shop.relicPrice; run.shop.relicSold = true; gainRelic(run); sfx.gold();
      }
      break;
    case 'shopRemove': ui.shopMode = 'remove'; break;
    case 'shopBack': ui.shopMode = null; break;
    case 'removeCard':
      if (!run.shop.removed && run.gold >= run.shop.removePrice && run.deck.length > 5) {
        run.gold -= run.shop.removePrice; run.shop.removed = true;
        run.deck.splice(data, 1); sfx.gold(); ui.shopMode = null;
      }
      break;
    case 'eventChoice': run.eventResult = run.event.choices[data].apply(run); sfx.card();
      if (run.hp <= 0) { run.hp = 0; run.screen = 'gameover'; } break;
    case 'leaveRoom': leaveRoom(run); break;
  }
}
bindInput(canvas, {
  move(x, y) {
    const r = regionAt(regions, x, y);
    ui.hover = r && (r.action === 'card' || r.action === 'rewardCard')
      ? (r.action === 'card' ? r.data : run.reward?.cards.indexOf(r.data)) : null;
  },
  click(x, y) { act(regionAt(regions, x, y)); },
  key(k) {
    if (k === 'm' || k === 'M') { announce(toggleMute() ? 'Sound off' : 'Sound on'); return; }
    if (k === 'Escape') { ui.selected = null; ui.deckOpen = false; return; }
    if (k === 'r' || k === 'R') { act({ action: 'restart' }); return; }
    if (run.screen === 'title' && (k === 'Enter' || k === ' ')) { act({ action: 'start' }); return; }
    if (run.screen === 'battle') {
      if (k >= '1' && k <= '9') tryPlayCard(Number(k) - 1, null);
      if (k === ' ' || k === 'Enter') act({ action: 'endTurn' });
    }
  },
});
function frame(now) {
  drawBackground(ctx, now);
  if (ui.deckOpen) regions = drawDeckOverlay(ctx, run);
  else if (run.screen === 'title') regions = drawTitleScreen(ctx, run, seed);
  else if (run.screen === 'map') regions = drawMapScreen(ctx, run, ui, now);
  else if (run.screen === 'battle') regions = drawBattleScreen(ctx, run, ui, now);
  else if (run.screen === 'reward') regions = drawRewardScreen(ctx, run, ui, now);
  else if (run.screen === 'rest') regions = drawRestScreen(ctx, run, ui);
  else if (run.screen === 'shop') regions = drawShopScreen(ctx, run, ui);
  else if (run.screen === 'event') regions = drawEventScreen(ctx, run);
  else if (run.screen === 'victory') regions = drawEndScreen(ctx, run, true);
  else if (run.screen === 'gameover') regions = drawEndScreen(ctx, run, false);
  ui.floaters = ui.floaters.filter((f) => now - f.at < 1150);
  drawFloaters(ctx, ui.floaters, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
