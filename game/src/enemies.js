// The drowned: nine kinds of horror, two named elites, and the Cantor.
// Each enemy is a silhouette (`art`), a health band, and a bag of intents it
// telegraphs one turn ahead — reading those intents (attack for X, guard,
// gather strength, curse) is the core tactical decision of every fight.
//
// Intent shapes: {kind:'attack', dmg, hits} · {kind:'defend', block} ·
// {kind:'buff', strength} · {kind:'debuff', weak|vuln} · {kind:'heal', n} ·
// {kind:'summon'} (calls a Cinder Imp, max 3 enemies) · {kind:'ritual', n}.

const E = (id, name, art, hue, hp, tier, intents, blurb) =>
  ({ id, name, art, hue, hp, tier, intents, blurb });

export const ENEMIES = Object.fromEntries([
  E('thrall', 'Drowned Thrall', 'thrall', 190, [26, 32], 'normal',
    [['attack', 6, 3], ['attack', 9, 2], ['defend', 6, 1]],
    'A keeper who stopped climbing. The water kept the body.'),
  E('mire-hound', 'Mire Hound', 'hound', 130, [22, 27], 'normal',
    [['attack', 4, 3, 2], ['attack', 8, 2], ['debuff-weak', 1, 1]],
    'It hunts by lantern-light. It is very good at it.'),
  E('bell-wraith', 'Bell Wraith', 'wraith', 265, [24, 30], 'normal',
    [['attack', 7, 2], ['debuff-vuln', 1, 2], ['defend', 8, 1]],
    'Every toll it rings is a name the tide has taken.'),
  E('cinder-imp', 'Cinder Imp', 'imp', 16, [16, 20], 'normal',
    [['attack', 5, 3], ['buff', 2, 1], ['attack', 3, 2, 1]],
    'A spark that learned to hate the lamp that made it.'),
  E('rust-knight', 'Rust Knight', 'knight', 24, [38, 46], 'normal',
    [['attack', 10, 2], ['defend', 10, 2], ['attack', 7, 1]],
    'Sworn to guard a door that drowned a century ago. Still guarding.'),
  E('flood-serpent', 'Flood Serpent', 'serpent', 168, [32, 40], 'normal',
    [['attack', 8, 2], ['attack', 5, 2, 1], ['debuff-weak', 2, 1]],
    'It wears the tower stairs like a scarf.'),
  E('choir-husk', 'Choir Husk', 'husk', 300, [28, 34], 'normal',
    [['ritual', 2, 2], ['attack', 6, 2], ['heal', 8, 1]],
    'It still sings its part. The harmony is getting stronger.'),
  E('lantern-eater', 'Lantern Eater', 'eater', 45, [34, 42], 'normal',
    [['attack', 11, 2], ['buff', 3, 1], ['defend', 7, 1]],
    'It does not want you. It wants what you are carrying.'),
  E('tide-revenant', 'Tide Revenant', 'revenant', 205, [72, 84], 'elite',
    [['attack', 13, 2], ['attack', 6, 2, 1], ['debuff-vuln', 2, 1], ['defend', 12, 1]],
    'The tide sent its best collector. It has your name spelled right.'),
  E('gilded-confessor', 'Gilded Confessor', 'confessor', 48, [66, 78], 'elite',
    [['attack', 9, 2], ['summon', 0, 2], ['buff', 3, 1], ['debuff-weak', 2, 1]],
    'Confess, and it will forgive you. Refuse, and it calls witnesses.'),
  E('drowned-cantor', 'The Drowned Cantor', 'cantor', 280, [150, 150], 'boss',
    [['attack', 14, 2], ['attack', 7, 2, 1], ['debuff-weak', 2, 1], ['summon', 0, 1], ['defend', 14, 1]],
    'She sang the tide in. She is still singing. Finish the song.'),
].map((e) => [e.id, e]));

/** Which horrors haunt which floors (index 0 = floor 1). Encounters of 1–3. */
export const ENCOUNTERS = [
  [['thrall'], ['cinder-imp', 'cinder-imp'], ['mire-hound']],
  [['thrall', 'cinder-imp'], ['bell-wraith'], ['mire-hound', 'mire-hound']],
  [['rust-knight'], ['bell-wraith', 'cinder-imp'], ['flood-serpent']],
  [['choir-husk', 'thrall'], ['lantern-eater'], ['mire-hound', 'bell-wraith']],
  [['rust-knight', 'cinder-imp'], ['flood-serpent', 'cinder-imp'], ['choir-husk', 'choir-husk']],
  [['lantern-eater', 'bell-wraith'], ['rust-knight', 'mire-hound'], ['flood-serpent', 'thrall']],
  [['choir-husk', 'lantern-eater'], ['rust-knight', 'bell-wraith'], ['mire-hound', 'mire-hound', 'cinder-imp']],
  [['lantern-eater', 'rust-knight'], ['flood-serpent', 'choir-husk'], ['bell-wraith', 'bell-wraith', 'cinder-imp']],
  [['rust-knight', 'lantern-eater'], ['flood-serpent', 'flood-serpent'], ['choir-husk', 'rust-knight']],
];
export const ELITES = ['tide-revenant', 'gilded-confessor'];
export const BOSS_ID = 'drowned-cantor';

/** Expand a compact intent tuple into the object combat executes. */
export function rollIntent(def, rng, enemy, floorScale) {
  const [kind, n, weight, hits] = rng.weighted(def.intents.map((i) => [i, i[2]]));
  void weight;
  const dmg = (base) => Math.max(1, Math.round(base * floorScale));
  switch (kind) {
    case 'attack': return { kind, dmg: dmg(n), hits: hits ?? 1 };
    case 'defend': return { kind, block: n };
    case 'buff': return { kind, strength: n };
    case 'ritual': return { kind, ritual: n };
    case 'heal': return { kind, heal: n };
    case 'debuff-weak': return { kind: 'debuff', weak: n };
    case 'debuff-vuln': return { kind: 'debuff', vuln: n };
    case 'summon': return { kind };
    default: return { kind: 'attack', dmg: dmg(6), hits: 1 };
  }
  void enemy;
}

/** Intent badge: glyph + number, readable at a glance (and in screenshots). */
export function intentBadge(intent, enemy) {
  if (!intent) return { glyph: '…', text: '', label: 'Waiting' };
  const str = enemy?.status?.strength ?? 0;
  switch (intent.kind) {
    case 'attack': {
      const per = intent.dmg + str;
      return { glyph: '⚔', text: intent.hits > 1 ? `${per}×${intent.hits}` : `${per}`,
        label: `Attacks for ${per}${intent.hits > 1 ? `, ${intent.hits} times` : ''}` };
    }
    case 'defend': return { glyph: '◆', text: `${intent.block}`, label: `Gains ${intent.block} Block` };
    case 'buff': return { glyph: '▲', text: `${intent.strength}`, label: `Gains ${intent.strength} Strength` };
    case 'ritual': return { glyph: '♪', text: `${intent.ritual}`, label: `Ritual: +${intent.ritual} Strength each turn` };
    case 'heal': return { glyph: '♥', text: `${intent.heal}`, label: `Heals ${intent.heal}` };
    case 'debuff': return { glyph: '▽', text: `${intent.weak ?? intent.vuln}`,
      label: intent.weak ? `Applies ${intent.weak} Weak to you` : `Applies ${intent.vuln} Vulnerable to you` };
    case 'summon': return { glyph: '✚', text: '', label: 'Summons a Cinder Imp' };
    default: return { glyph: '?', text: '', label: intent.kind };
  }
}
