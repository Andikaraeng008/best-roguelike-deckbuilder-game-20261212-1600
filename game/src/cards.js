// The card pool. Effects are data; battle.js interprets them.
// Fields: dmg (per hit), hits, all (hits every enemy), block, draw, energy,
// ink (poison: damage at the enemy's turn start), vuln (+50% damage taken),
// weak (-25% damage dealt), str (strength), heal, selfDmg, thorns, power,
// exhaust (leaves the battle), retain (stays in hand at turn end).
export const CARDS = {
  inkSlash:    { name: 'Ink Slash', cost: 1, type: 'attack', rarity: 'starter', icon: 'slash', dmg: 6, text: 'Deal 6 damage.', up: { dmg: 9, text: 'Deal 9 damage.' } },
  abyssGuard:  { name: 'Abyss Guard', cost: 1, type: 'skill', rarity: 'starter', icon: 'shield', block: 5, text: 'Gain 5 Block.', up: { block: 8, text: 'Gain 8 Block.' } },
  quillJab:    { name: 'Quill Jab', cost: 1, type: 'attack', rarity: 'starter', icon: 'quill', dmg: 4, draw: 1, text: 'Deal 4 damage. Draw 1 card.', up: { dmg: 6, text: 'Deal 6 damage. Draw 1 card.' } },
  deepBreath:  { name: 'Deep Breath', cost: 0, type: 'skill', rarity: 'starter', icon: 'bubble', energy: 1, exhaust: true, text: 'Gain 1 Energy. Exhaust.', up: { energy: 2, text: 'Gain 2 Energy. Exhaust.' } },

  riptide:     { name: 'Riptide', cost: 1, type: 'attack', rarity: 'common', icon: 'wave', dmg: 8, text: 'Deal 8 damage.', up: { dmg: 11, text: 'Deal 11 damage.' } },
  shellWall:   { name: 'Shell Wall', cost: 1, type: 'skill', rarity: 'common', icon: 'shell', block: 8, text: 'Gain 8 Block.', up: { block: 11, text: 'Gain 11 Block.' } },
  inkSplash:   { name: 'Ink Splash', cost: 1, type: 'attack', rarity: 'common', icon: 'splash', dmg: 3, all: true, ink: 1, text: 'Deal 3 damage to ALL enemies. Apply 1 Ink to ALL.', up: { dmg: 4, ink: 2, text: 'Deal 4 damage to ALL enemies. Apply 2 Ink to ALL.' } },
  finSlice:    { name: 'Fin Slice', cost: 1, type: 'attack', rarity: 'common', icon: 'fin', dmg: 4, hits: 2, text: 'Deal 4 damage twice.', up: { dmg: 5, text: 'Deal 5 damage twice.' } },
  bubbleShield:{ name: 'Bubble Shield', cost: 1, type: 'skill', rarity: 'common', icon: 'bubble', block: 4, draw: 1, text: 'Gain 4 Block. Draw 1 card.', up: { block: 6, text: 'Gain 6 Block. Draw 1 card.' } },
  venomQuill:  { name: 'Venom Quill', cost: 1, type: 'attack', rarity: 'common', icon: 'quill', dmg: 2, ink: 3, text: 'Deal 2 damage. Apply 3 Ink.', up: { ink: 5, text: 'Deal 2 damage. Apply 5 Ink.' } },
  currentStep: { name: 'Current Step', cost: 0, type: 'skill', rarity: 'common', icon: 'wave', draw: 2, exhaust: true, text: 'Draw 2 cards. Exhaust.', up: { draw: 3, text: 'Draw 3 cards. Exhaust.' } },
  anchorDrop:  { name: 'Anchor Drop', cost: 2, type: 'attack', rarity: 'common', icon: 'anchor', dmg: 14, text: 'Deal 14 damage.', up: { dmg: 18, text: 'Deal 18 damage.' } },
  pressurePoke:{ name: 'Pressure Poke', cost: 0, type: 'attack', rarity: 'common', icon: 'slash', dmg: 3, vuln: 1, text: 'Deal 3 damage. Apply 1 Vulnerable.', up: { dmg: 4, vuln: 2, text: 'Deal 4 damage. Apply 2 Vulnerable.' } },
  reefBrace:   { name: 'Reef Brace', cost: 1, type: 'skill', rarity: 'common', icon: 'reef', block: 6, thorns: 2, text: 'Gain 6 Block and 2 Thorns this battle.', up: { block: 8, thorns: 3, text: 'Gain 8 Block and 3 Thorns this battle.' } },

  maelstrom:   { name: 'Maelstrom', cost: 2, type: 'attack', rarity: 'uncommon', icon: 'wave', dmg: 7, all: true, draw: 1, text: 'Deal 7 damage to ALL enemies. Draw 1 card.', up: { dmg: 9, text: 'Deal 9 damage to ALL enemies. Draw 1 card.' } },
  eelDance:    { name: 'Glass Eel Dance', cost: 1, type: 'attack', rarity: 'uncommon', icon: 'eel', dmg: 3, hits: 3, text: 'Deal 3 damage 3 times.', up: { hits: 4, text: 'Deal 3 damage 4 times.' } },
  pressureSurge:{ name: 'Pressure Surge', cost: 1, type: 'power', rarity: 'uncommon', icon: 'pressure', str: 2, text: 'Gain 2 Strength.', up: { str: 3, text: 'Gain 3 Strength.' } },
  leechScript: { name: 'Leech Script', cost: 1, type: 'attack', rarity: 'uncommon', icon: 'quill', dmg: 7, heal: 3, text: 'Deal 7 damage. Heal 3 HP.', up: { dmg: 9, heal: 4, text: 'Deal 9 damage. Heal 4 HP.' } },
  inkPact:     { name: 'Inkbound Pact', cost: 0, type: 'skill', rarity: 'uncommon', icon: 'pact', selfDmg: 3, draw: 3, energy: 1, exhaust: true, text: 'Lose 3 HP. Draw 3 cards. Gain 1 Energy. Exhaust.', up: { draw: 4, text: 'Lose 3 HP. Draw 4 cards. Gain 1 Energy. Exhaust.' } },
  sunderShell: { name: 'Sunder Shell', cost: 2, type: 'attack', rarity: 'uncommon', icon: 'shell', dmg: 11, vuln: 2, text: 'Deal 11 damage. Apply 2 Vulnerable.', up: { dmg: 14, vuln: 3, text: 'Deal 14 damage. Apply 3 Vulnerable.' } },
  tideTurn:    { name: 'Tide Turn', cost: 1, type: 'skill', rarity: 'uncommon', icon: 'wave', block: 5, energy: 1, retain: true, text: 'Retain. Gain 5 Block and 1 Energy.', up: { block: 8, text: 'Retain. Gain 8 Block and 1 Energy.' } },
  blindingInk: { name: 'Blinding Ink', cost: 1, type: 'skill', rarity: 'uncommon', icon: 'splash', weak: 2, all: true, block: 4, text: 'Apply 2 Weak to ALL enemies. Gain 4 Block.', up: { weak: 3, block: 6, text: 'Apply 3 Weak to ALL enemies. Gain 6 Block.' } },
  deepFocus:   { name: 'Deep Focus', cost: 1, type: 'skill', rarity: 'uncommon', icon: 'eye', draw: 3, exhaust: true, text: 'Draw 3 cards. Exhaust.', up: { cost: 0, text: 'Draw 3 cards. Exhaust.' } },
  harpoonLine: { name: 'Harpoon Line', cost: 1, type: 'attack', rarity: 'uncommon', icon: 'harpoon', dmg: 6, draw: 1, vuln: 1, text: 'Deal 6 damage. Apply 1 Vulnerable. Draw 1 card.', up: { dmg: 8, text: 'Deal 8 damage. Apply 1 Vulnerable. Draw 1 card.' } },

  leviathanCall:{ name: 'Leviathan Call', cost: 3, type: 'attack', rarity: 'rare', icon: 'leviathan', dmg: 20, all: true, text: 'Deal 20 damage to ALL enemies.', up: { dmg: 26, text: 'Deal 26 damage to ALL enemies.' } },
  abyssScripture:{ name: 'Abyssal Scripture', cost: 2, type: 'power', rarity: 'rare', icon: 'book', str: 3, draw: 2, text: 'Gain 3 Strength. Draw 2 cards.', up: { str: 4, text: 'Gain 4 Strength. Draw 2 cards.' } },
  eventHorizon:{ name: 'Event Horizon', cost: 2, type: 'skill', rarity: 'rare', icon: 'eye', ink: 6, vuln: 2, all: true, text: 'Apply 6 Ink and 2 Vulnerable to ALL enemies.', up: { ink: 8, vuln: 3, text: 'Apply 8 Ink and 3 Vulnerable to ALL enemies.' } },
  secondHeart: { name: 'Second Heart', cost: 1, type: 'skill', rarity: 'rare', icon: 'heart', heal: 14, exhaust: true, text: 'Heal 14 HP. Exhaust.', up: { heal: 20, text: 'Heal 20 HP. Exhaust.' } },
  crownPressure:{ name: 'Crown of Pressure', cost: 2, type: 'power', rarity: 'rare', icon: 'crown', power: 'crown', text: 'At the start of your turn, gain 1 extra Energy.', up: { cost: 1, text: 'At the start of your turn, gain 1 extra Energy.' } },
  inkstorm:    { name: 'Inkstorm', cost: 2, type: 'attack', rarity: 'rare', icon: 'splash', dmg: 4, hits: 4, ink: 2, text: 'Deal 4 damage 4 times. Apply 2 Ink.', up: { dmg: 5, text: 'Deal 5 damage 4 times. Apply 2 Ink.' } },
};
export const STARTER_DECK = [
  'inkSlash', 'inkSlash', 'inkSlash', 'inkSlash',
  'abyssGuard', 'abyssGuard', 'abyssGuard', 'abyssGuard',
  'quillJab', 'deepBreath',
];
export const REWARD_POOL = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');
// A deck entry is {id, up}. cardDef resolves the upgraded numbers.
export function cardDef(entry) {
  const base = CARDS[entry.id];
  if (!entry.up || !base.up) return { ...base, id: entry.id, up: false };
  return { ...base, ...base.up, id: entry.id, up: true, name: base.name + '+' };
}
export function rollRewardCards(rng, n = 3) {
  const weighted = [];
  for (const id of REWARD_POOL) {
    const w = CARDS[id].rarity === 'rare' ? 1 : CARDS[id].rarity === 'uncommon' ? 4 : 7;
    for (let i = 0; i < w; i++) weighted.push(id);
  }
  const out = [];
  while (out.length < n) {
    const id = rng.pick(weighted);
    if (!out.includes(id)) out.push(id);
  }
  return out;
}
