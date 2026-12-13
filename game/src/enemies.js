// Enemy roster. Each enemy cycles an intent pattern so the player can plan:
// attack (dmg x hits), block, buff (strength), debuff (weak/vuln on player),
// ink (poison on player). Intents are shown above the enemy before they land.
export const ENEMIES = {
  inkJelly:   { name: 'Ink Jelly', hp: [24, 30], art: 'jelly', scale: 1,
    pattern: [{ kind: 'attack', dmg: 6 }, { kind: 'ink', n: 2 }, { kind: 'attack', dmg: 8 }] },
  lanternFish:{ name: 'Lantern Fish', hp: [26, 33], art: 'lantern', scale: 1,
    pattern: [{ kind: 'attack', dmg: 7 }, { kind: 'debuff', weak: 1 }, { kind: 'attack', dmg: 5, hits: 2 }] },
  reefCrab:   { name: 'Reef Crab', hp: [34, 42], art: 'crab', scale: 1.05,
    pattern: [{ kind: 'block', n: 9 }, { kind: 'attack', dmg: 9 }, { kind: 'attack', dmg: 7 }, { kind: 'block', n: 7 }] },
  glassEel:   { name: 'Glass Eel', hp: [22, 28], art: 'eel', scale: 1,
    pattern: [{ kind: 'attack', dmg: 3, hits: 3 }, { kind: 'attack', dmg: 10 }, { kind: 'attack', dmg: 3, hits: 2 }] },
  drownedScribe:{ name: 'Drowned Scribe', hp: [30, 37], art: 'scribe', scale: 1,
    pattern: [{ kind: 'debuff', vuln: 1 }, { kind: 'attack', dmg: 8 }, { kind: 'ink', n: 3 }, { kind: 'attack', dmg: 6, hits: 2 }] },
  hammerShark:{ name: 'Hammer Shark', hp: [44, 54], art: 'shark', scale: 1.15, elite: true,
    pattern: [{ kind: 'attack', dmg: 12 }, { kind: 'buff', str: 2 }, { kind: 'attack', dmg: 7, hits: 2 }, { kind: 'attack', dmg: 15 }] },
  abyssTurtle:{ name: 'Abyss Turtle', hp: [58, 68], art: 'turtle', scale: 1.2, elite: true,
    pattern: [{ kind: 'block', n: 14 }, { kind: 'attack', dmg: 11 }, { kind: 'buff', str: 2 }, { kind: 'attack', dmg: 8, hits: 2 }] },
  sirenWitch: { name: 'Siren Witch', hp: [40, 48], art: 'siren', scale: 1.1, elite: true,
    pattern: [{ kind: 'debuff', weak: 2 }, { kind: 'attack', dmg: 9 }, { kind: 'ink', n: 4 }, { kind: 'attack', dmg: 6, hits: 3 }] },
  leviathan:  { name: 'The Unwritten Leviathan', hp: [150, 150], art: 'leviathan', scale: 1.7, boss: true,
    pattern: [{ kind: 'attack', dmg: 14 }, { kind: 'ink', n: 4 }, { kind: 'attack', dmg: 8, hits: 2 },
              { kind: 'debuff', vuln: 1 }, { kind: 'attack', dmg: 18 }, { kind: 'buff', str: 2 }] },
};
// Encounter tables by depth: early rooms teach, late rooms combine intents.
export function encounterFor(rng, row, kind) {
  if (kind === 'boss') return ['leviathan'];
  if (kind === 'elite') return [rng.pick(['hammerShark', 'abyssTurtle', 'sirenWitch'])];
  const early = [['inkJelly'], ['lanternFish'], ['inkJelly', 'glassEel'], ['reefCrab']];
  const mid = [['reefCrab', 'inkJelly'], ['drownedScribe'], ['glassEel', 'glassEel'], ['lanternFish', 'reefCrab'], ['drownedScribe', 'inkJelly']];
  const late = [['drownedScribe', 'glassEel'], ['reefCrab', 'drownedScribe'], ['lanternFish', 'lanternFish', 'inkJelly'], ['glassEel', 'reefCrab', 'inkJelly']];
  return rng.pick(row <= 2 ? early : row <= 6 ? mid : late).slice();
}
export function intentLabel(intent, enemy) {
  const str = enemy.str || 0;
  if (intent.kind === 'attack') {
    const d = Math.max(0, Math.floor((intent.dmg + str) * (enemy.weak > 0 ? 0.75 : 1)));
    return { icon: '⚔', text: intent.hits > 1 ? `${d}×${intent.hits}` : `${d}`, word: 'Attack' };
  }
  if (intent.kind === 'block') return { icon: '🛡', text: `${intent.n}`, word: 'Block' };
  if (intent.kind === 'buff') return { icon: '▲', text: `+${intent.str} STR`, word: 'Buff' };
  if (intent.kind === 'ink') return { icon: '☠', text: `${intent.n} Ink`, word: 'Ink' };
  return { icon: '▼', text: intent.weak ? `${intent.weak} Weak` : `${intent.vuln} Vuln`, word: 'Debuff' };
}
