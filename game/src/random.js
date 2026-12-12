// Deterministic randomness: one mulberry32 stream per run, seeded from
// ?seed= (or a fresh random seed when the parameter is absent). Every map,
// shuffle, reward and enemy intent draws from this stream, so a seed fully
// replays a run — the playtest leans on that, and so do shared challenges.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Rng {
  constructor(seed) { this.seed = seed >>> 0; this.next = mulberry32(this.seed); }
  /** Float in [0, 1). */
  float() { return this.next(); }
  /** Integer in [min, max], both ends included. */
  int(min, max) { return min + Math.floor(this.next() * (max - min + 1)); }
  /** True with probability p. */
  chance(p) { return this.next() < p; }
  pick(list) { return list[Math.floor(this.next() * list.length)]; }
  /** Weighted pick over [value, weight] pairs. */
  weighted(pairs) {
    let total = 0;
    for (const [, w] of pairs) total += w;
    let roll = this.next() * total;
    for (const [value, w] of pairs) { roll -= w; if (roll <= 0) return value; }
    return pairs[pairs.length - 1][0];
  }
  /** In-place Fisher–Yates; returns the same array for chaining. */
  shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }
  /** n distinct items sampled without replacement. */
  sample(list, n) { return this.shuffle([...list]).slice(0, n); }
}

/** Seed from the URL: ?seed=123 wins, anything else gets a fresh run. */
export function seedFromUrl() {
  const raw = new URLSearchParams(location.search).get('seed');
  const parsed = raw === null ? NaN : Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed >>> 0 : (Math.random() * 0xffffffff) >>> 0;
}
