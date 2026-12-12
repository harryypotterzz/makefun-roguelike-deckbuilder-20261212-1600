// The deck: keeper's tools and ember-spells. A card is data — cost, type,
// rarity, a target, and a list of effects the combat engine interprets —
// plus an upgraded form (`up`) tempered at a Hearth. Descriptions are
// generated from the effects, so text can never drift from behaviour.
//
// Effect ops: dmg / dmgAll (optional 3rd element = hit count), block, draw,
// energy, burn / burnAll (damage-over-time), weak / weakAll, vuln, strength,
// dexterity, heal, thorns, regen, ward (Block next turn), sacrifice (lose HP,
// gain Energy), kindle (draw, then discard at random is skipped — pure draw).

const C = (id, name, cost, type, rarity, icon, hue, target, fx, up, kw = []) =>
  ({ id, name, cost, type, rarity, icon, hue, target, fx, up, kw });

export const CARDS = Object.fromEntries([
  // ---- Starter deck (10 cards Wren climbs with) ---------------------------
  C('ember-strike', 'Ember Strike', 1, 'attack', 'starter', 'sword', 18, 'enemy',
    [['dmg', 6]], { fx: [['dmg', 9]] }),
  C('wick-guard', 'Wick Guard', 1, 'skill', 'starter', 'shield', 210, 'self',
    [['block', 5]], { fx: [['block', 8]] }),
  C('spark-dart', 'Spark Dart', 0, 'attack', 'starter', 'bolt', 42, 'enemy',
    [['dmg', 3]], { fx: [['dmg', 5]] }),
  C('lantern-swing', 'Lantern Swing', 2, 'attack', 'starter', 'lantern', 32, 'enemy',
    [['dmg', 10]], { fx: [['dmg', 14]] }),
  C('kindle', 'Kindle', 1, 'skill', 'starter', 'flame', 24, 'self',
    [['draw', 2]], { fx: [['draw', 3]] }),

  // ---- Common -------------------------------------------------------------
  C('cinder-jab', 'Cinder Jab', 1, 'attack', 'common', 'sword', 10, 'enemy',
    [['dmg', 5], ['burn', 2]], { fx: [['dmg', 7], ['burn', 3]] }),
  C('oil-slick', 'Oil Slick', 1, 'skill', 'common', 'drop', 190, 'enemy',
    [['weak', 2]], { fx: [['weak', 3]] }),
  C('bright-flare', 'Bright Flare', 1, 'skill', 'common', 'sun', 48, 'enemy',
    [['vuln', 2]], { fx: [['vuln', 3]] }),
  C('tide-wall', 'Tide Wall', 1, 'skill', 'common', 'wave', 200, 'self',
    [['block', 7]], { fx: [['block', 10]] }),
  C('double-spark', 'Double Spark', 1, 'attack', 'common', 'bolt', 45, 'enemy',
    [['dmg', 3, 2]], { fx: [['dmg', 4, 2]] }),
  C('ash-veil', 'Ash Veil', 1, 'skill', 'common', 'moon', 260, 'self',
    [['block', 4], ['draw', 1]], { fx: [['block', 6], ['draw', 1]] }),
  C('bell-toll', 'Bell Toll', 2, 'attack', 'common', 'bell', 36, 'all',
    [['dmgAll', 7]], { fx: [['dmgAll', 10]] }),
  C('second-wind', 'Second Wind', 1, 'skill', 'common', 'wind', 150, 'self',
    [['energy', 1], ['draw', 1]], { cost: 0, fx: [['energy', 1], ['draw', 1]] }, ['exhaust']),
  C('salt-line', 'Salt Line', 2, 'skill', 'common', 'shield', 175, 'self',
    [['block', 11]], { fx: [['block', 15]] }),
  C('gutter-flame', 'Gutter Flame', 0, 'attack', 'common', 'flame', 14, 'enemy',
    [['burn', 4]], { fx: [['burn', 6]] }),
  C('keeper-step', "Keeper's Step", 0, 'skill', 'common', 'boot', 130, 'self',
    [['block', 3]], { fx: [['block', 5]] }),
  C('hook-and-chain', 'Hook & Chain', 1, 'attack', 'common', 'chain', 220, 'enemy',
    [['dmg', 7], ['weak', 1]], { fx: [['dmg', 10], ['weak', 1]] }),

  // ---- Uncommon -----------------------------------------------------------
  C('pyre-brand', 'Pyre Brand', 2, 'attack', 'uncommon', 'flame', 6, 'enemy',
    [['dmg', 8], ['burn', 5]], { fx: [['dmg', 11], ['burn', 7]] }),
  C('storm-lantern', 'Storm Lantern', 2, 'attack', 'uncommon', 'lantern', 52, 'all',
    [['dmgAll', 6], ['vuln', 1]], { fx: [['dmgAll', 8], ['vuln', 2]] }),
  C('iron-wick', 'Iron Wick', 1, 'power', 'uncommon', 'anvil', 28, 'self',
    [['strength', 2]], { fx: [['strength', 3]] }),
  C('glass-dome', 'Glass Dome', 1, 'power', 'uncommon', 'dome', 195, 'self',
    [['dexterity', 2]], { fx: [['dexterity', 3]] }),
  C('briar-mantle', 'Briar Mantle', 1, 'power', 'uncommon', 'leaf', 120, 'self',
    [['thorns', 3]], { fx: [['thorns', 5]] }),
  C('deep-breath', 'Deep Breath', 1, 'skill', 'uncommon', 'wind', 165, 'self',
    [['block', 6], ['ward', 6]], { fx: [['block', 8], ['ward', 8]] }),
  C('triple-toll', 'Triple Toll', 2, 'attack', 'uncommon', 'bell', 40, 'enemy',
    [['dmg', 4, 3]], { fx: [['dmg', 5, 3]] }),
  C('ember-rain', 'Ember Rain', 2, 'attack', 'uncommon', 'rain', 20, 'all',
    [['burnAll', 4]], { fx: [['burnAll', 6]] }),
  C('blood-oil', 'Blood & Oil', 0, 'skill', 'uncommon', 'drop', 350, 'self',
    [['sacrifice', 3], ['energy', 2]], { fx: [['sacrifice', 3], ['energy', 3]] }, ['exhaust']),
  C('wardens-oath', "Warden's Oath", 2, 'skill', 'uncommon', 'shield', 215, 'self',
    [['block', 9], ['draw', 2]], { fx: [['block', 12], ['draw', 2]] }),
  C('snuff', 'Snuff', 1, 'attack', 'uncommon', 'moon', 275, 'enemy',
    [['dmg', 9]], { fx: [['dmg', 13]] }, ['retain']),
  C('choir-breaker', 'Choir Breaker', 2, 'attack', 'uncommon', 'wave', 185, 'all',
    [['dmgAll', 5], ['weakAll', 2]], { fx: [['dmgAll', 7], ['weakAll', 2]] }),

  // ---- Rare ---------------------------------------------------------------
  C('crownfire', 'Crownfire', 3, 'attack', 'rare', 'crown', 30, 'all',
    [['dmgAll', 16], ['burnAll', 3]], { fx: [['dmgAll', 21], ['burnAll', 4]] }),
  C('heart-of-the-lamp', 'Heart of the Lamp', 2, 'power', 'rare', 'heart', 340, 'self',
    [['regen', 3], ['strength', 1]], { fx: [['regen', 4], ['strength', 2]] }),
  C('last-light', 'Last Light', 3, 'attack', 'rare', 'sun', 46, 'enemy',
    [['dmg', 24]], { fx: [['dmg', 32]] }, ['exhaust']),
  C('floodgate', 'Floodgate', 2, 'skill', 'rare', 'gate', 205, 'self',
    [['block', 16], ['ward', 10]], { fx: [['block', 20], ['ward', 14]] }),
  C('phoenix-oil', 'Phoenix Oil', 1, 'skill', 'rare', 'flame', 16, 'self',
    [['heal', 9], ['energy', 1]], { fx: [['heal', 13], ['energy', 1]] }, ['exhaust']),
  C('grand-illumination', 'Grand Illumination', 2, 'skill', 'rare', 'eye', 55, 'self',
    [['draw', 4], ['energy', 1]], { fx: [['draw', 5], ['energy', 1]] }, ['exhaust']),
  C('cantor-silencer', 'Cantor Silencer', 2, 'attack', 'rare', 'bell', 290, 'enemy',
    [['dmg', 12], ['weak', 2], ['vuln', 2]], { fx: [['dmg', 16], ['weak', 3], ['vuln', 3]] }),
].map((card) => [card.id, card]));

export const STARTER_DECK = [
  'ember-strike', 'ember-strike', 'ember-strike', 'ember-strike',
  'wick-guard', 'wick-guard', 'wick-guard',
  'spark-dart', 'lantern-swing', 'kindle',
];

export const REWARD_POOL = Object.values(CARDS).filter((c) => c.rarity !== 'starter').map((c) => c.id);

/** A deck entry: which card, and whether the Hearth has tempered it. */
export const makeCard = (id, upgraded = false) => ({ id, up: upgraded });

export function cardDef(entry) { return CARDS[entry.id]; }
export function cardCost(entry) {
  const def = cardDef(entry);
  return entry.up && def.up.cost !== undefined ? def.up.cost : def.cost;
}
export function cardFx(entry) { const def = cardDef(entry); return entry.up ? def.up.fx : def.fx; }
export function cardName(entry) { return cardDef(entry).name + (entry.up ? '+' : ''); }

/** Human description generated from the effect list (see header note). */
export function describeCard(entry) {
  const def = cardDef(entry);
  const lines = cardFx(entry).map(([op, n, hits]) => {
    switch (op) {
      case 'dmg': return hits ? `Deal ${n} damage ${hits} times.` : `Deal ${n} damage.`;
      case 'dmgAll': return `Deal ${n} damage to ALL enemies.`;
      case 'block': return `Gain ${n} Block.`;
      case 'ward': return `Gain ${n} Block next turn.`;
      case 'draw': return `Draw ${n} card${n > 1 ? 's' : ''}.`;
      case 'energy': return `Gain ${n} Energy.`;
      case 'burn': return `Apply ${n} Burn.`;
      case 'burnAll': return `Apply ${n} Burn to ALL enemies.`;
      case 'weak': return `Apply ${n} Weak.`;
      case 'weakAll': return `Apply ${n} Weak to ALL enemies.`;
      case 'vuln': return `Apply ${n} Vulnerable.`;
      case 'strength': return `Gain ${n} Strength.`;
      case 'dexterity': return `Gain ${n} Dexterity.`;
      case 'thorns': return `Gain ${n} Thorns.`;
      case 'regen': return `Gain ${n} Regen.`;
      case 'heal': return `Heal ${n} HP.`;
      case 'sacrifice': return `Lose ${n} HP.`;
      default: return '';
    }
  }).filter(Boolean);
  if (def.kw.includes('exhaust')) lines.push('Exhaust.');
  if (def.kw.includes('retain')) lines.push('Retain.');
  return lines.join(' ');
}

/** Shop price by rarity, with a little seeded wobble applied by the caller. */
export const CARD_PRICE = { common: 46, uncommon: 72, rare: 138, starter: 30 };
