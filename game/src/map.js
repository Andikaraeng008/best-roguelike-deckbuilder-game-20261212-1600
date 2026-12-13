// The map of rooms: branching paths down 11 rows to the boss room that ends
// the run. Every node can reach the boss; the player picks one road.
import { MAP } from './config.js';

export const NODE_INFO = {
  battle: { icon: '⚔', label: 'Battle' },
  elite: { icon: '♛', label: 'Elite' },
  rest: { icon: '☾', label: 'Rest' },
  shop: { icon: '◉', label: 'Shop' },
  event: { icon: '?', label: 'Event' },
  boss: { icon: '♆', label: 'The Leviathan' },
};
function nodeKind(rng, row) {
  if (row === 0) return 'battle';
  if (row === MAP.rows - 1) return 'rest'; // breathe before the boss
  const r = rng.next();
  if (row >= 3 && r < 0.14) return 'elite';
  if (r < 0.26) return 'event';
  if (r < 0.36) return 'shop';
  if (r < 0.46) return 'rest';
  return 'battle';
}
export function generateMap(rng) {
  const nodes = [];
  for (let row = 0; row < MAP.rows; row++) {
    const count = row === 0 ? 3 : rng.int(2, MAP.cols);
    const cols = rng.sample([0, 1, 2, 3], count).sort((a, b) => a - b);
    for (const col of cols) {
      nodes.push({ id: nodes.length, row, col, kind: nodeKind(rng, row), next: [], done: false });
    }
  }
  const boss = { id: nodes.length, row: MAP.rows, col: 1.5, kind: 'boss', next: [], done: false };
  nodes.push(boss);
  // Edges: each node links to the nearest one or two nodes in the next row.
  for (const n of nodes) {
    if (n.kind === 'boss') continue;
    const below = nodes.filter((m) => m.row === n.row + 1);
    below.sort((a, b) => Math.abs(a.col - n.col) - Math.abs(b.col - n.col));
    n.next = below.slice(0, below.length > 1 && rng.chance(0.55) ? 2 : 1).map((m) => m.id);
  }
  // Guarantee every node is reachable from row 0: adopt orphans.
  for (const n of nodes) {
    if (n.row === 0 || n.kind === 'boss') continue;
    if (!nodes.some((m) => m.next.includes(n.id))) {
      const above = nodes.filter((m) => m.row === n.row - 1)
        .sort((a, b) => Math.abs(a.col - n.col) - Math.abs(b.col - n.col))[0];
      if (above && !above.next.includes(n.id)) above.next.push(n.id);
    }
  }
  return { nodes, bossId: boss.id };
}
export function reachableFrom(map, currentId) {
  if (currentId == null) return map.nodes.filter((n) => n.row === 0).map((n) => n.id);
  return map.nodes[currentId].next.slice();
}
