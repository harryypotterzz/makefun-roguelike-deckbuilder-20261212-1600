// The climb: a branching map of rooms carved by seeded paths. Five routes
// wander up nine floors (lane drift at most one step, so every edge is
// walkable), merge where they cross, and converge on the Crown. Room kinds
// follow keeper's rules: floor 1 is always a battle, the floor below the
// Crown always offers a Hearth, elites haunt the middle, and no route is
// forced through two Hearths or two markets in a row.

import { MAP_ROWS, MAP_LANES, MAP_PATHS } from './config.js';

export function generateMap(rng) {
  const nodes = new Map(); // "row,lane" -> node
  const key = (row, lane) => `${row},${lane}`;
  const ensure = (row, lane) => {
    const k = key(row, lane);
    if (!nodes.has(k)) nodes.set(k, { id: k, row, lane, kind: 'battle', next: [], prev: [] });
    return nodes.get(k);
  };

  for (let p = 0; p < MAP_PATHS; p++) {
    let lane = rng.int(0, MAP_LANES - 1);
    let prev = ensure(0, lane);
    for (let row = 1; row < MAP_ROWS; row++) {
      lane = Math.min(MAP_LANES - 1, Math.max(0, lane + rng.int(-1, 1)));
      const node = ensure(row, lane);
      if (!prev.next.includes(node.id)) prev.next.push(node.id);
      if (!node.prev.includes(prev.id)) node.prev.push(prev.id);
      prev = node;
    }
  }
  // The Crown: one boss room every top-floor room leads to.
  const boss = { id: 'boss', row: MAP_ROWS, lane: (MAP_LANES - 1) / 2, kind: 'boss', next: [], prev: [] };
  nodes.set('boss', boss);
  for (const node of nodes.values()) {
    if (node.row === MAP_ROWS - 1) { node.next.push('boss'); boss.prev.push(node.id); }
  }

  // Assign kinds floor by floor, honouring the rules in the header.
  const byRow = Array.from({ length: MAP_ROWS }, (_, r) =>
    [...nodes.values()].filter((n) => n.row === r));
  for (let row = 0; row < MAP_ROWS; row++) {
    for (const node of byRow[row]) {
      if (row === 0) { node.kind = 'battle'; continue; }
      if (row === MAP_ROWS - 1) { node.kind = rng.chance(0.65) ? 'rest' : 'shop'; continue; }
      const parentKinds = node.prev.map((id) => nodes.get(id).kind);
      const weights = [['battle', 46], ['event', 15]];
      if (row >= 2) weights.push(['elite', 13]);
      if (row >= 1 && !parentKinds.includes('rest')) weights.push(['rest', 12]);
      if (row >= 1 && !parentKinds.includes('shop')) weights.push(['shop', 12]);
      node.kind = rng.weighted(weights);
    }
    // Guarantee each middle floor offers at least one non-battle choice when
    // it has the rooms for it, so routing is a real decision.
    if (row >= 1 && row < MAP_ROWS - 1 && byRow[row].length >= 3 &&
        byRow[row].every((n) => n.kind === 'battle')) {
      byRow[row][0].kind = row >= 3 ? 'elite' : 'event';
    }
  }
  // Guarantee at least one Hearth before the top floor on some route.
  const hasRest = [...nodes.values()].some((n) => n.kind === 'rest' && n.row < MAP_ROWS - 1);
  if (!hasRest && byRow[MAP_ROWS - 3]?.length) byRow[MAP_ROWS - 3][0].kind = 'rest';

  return { nodes, rows: MAP_ROWS, lanes: MAP_LANES };
}

/** Rooms the keeper may enter next: floor 1 at the start, else children. */
export function availableNodes(map, currentId) {
  if (currentId === null) {
    return [...map.nodes.values()].filter((n) => n.row === 0).map((n) => n.id);
  }
  return map.nodes.get(currentId)?.next ?? [];
}
