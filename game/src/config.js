// Inkbound Abyss tuning: every number a balance pass touches lives here.
export const VIEW = { w: 1280, h: 720 };
export const HAND_SIZE = 5; // Sappo's design choice: a hand is always five cards
export const BASE_ENERGY = 3;
export const PLAYER = { maxHp: 74, startGold: 60 };
export const MAP = { rows: 11, cols: 4 }; // 11 room rows, then the boss room ends the run
export const REWARD = { goldBattle: [12, 20], goldElite: [30, 42], goldBoss: 90 };
export const SHOP = { card: [45, 75, 110], relic: 150, remove: 75 }; // by rarity: common, uncommon, rare
export const REST_HEAL = 0.3;
export const PALETTE = {
  deep: '#04101e', abyss: '#07263d', teal: '#0e4d64', glow: '#37e0c8',
  ink: '#101828', parchment: '#f3e5c3', gold: '#f2b544', coral: '#ff7a66',
  violet: '#9b7bff', foam: '#dff6f2', dim: '#8fb6c4', danger: '#ff5470',
};
export const CARD_COLORS = { attack: '#c94f42', skill: '#2e7fa8', power: '#7a5fc0' };
export const RARITY_COLORS = { starter: '#8fb6c4', common: '#cfe3ea', uncommon: '#37e0c8', rare: '#f2b544' };
