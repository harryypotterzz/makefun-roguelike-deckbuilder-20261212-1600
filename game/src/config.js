// Emberbound — shared constants. One tower, nine flooded floors, one boss.
//
// You are Wren, last lantern-keeper of the Drowned Tower. The tide took the
// lower city a century ago; the great lamp at the tower's crown is the only
// thing keeping the dark water — and what sings in it — at bay. Climb floor
// by floor, build a deck of ember-spells and keeper's tools, and relight the
// crown before the Drowned Cantor's song puts every light out for good.

export const GAME_NAME = 'Emberbound';
export const TAGLINE = 'Climb the drowned tower. Keep the light.';
export const HERO = { name: 'Wren', title: 'Last Lantern-Keeper', maxHp: 74, energy: 3, handSize: 5, startGold: 80 };

export const MAP_ROWS = 9;          // climbable floors before the crown
export const MAP_LANES = 7;         // horizontal slots a room can occupy
export const MAP_PATHS = 5;         // seeded routes carved through the tower

// Room kinds on the climb. `glyph` is drawn on the map node, `label` in the
// legend; colours live in index.html (.node-<kind>).
export const NODE_KINDS = {
  battle: { glyph: '⚔', label: 'Battle', hint: 'The drowned stir. Win gold and a card.' },
  elite:  { glyph: '♜', label: 'Elite', hint: 'A named horror. Harder — but it guards a relic.' },
  rest:   { glyph: '☾', label: 'Hearth', hint: 'Rest to heal, or temper a card into its stronger form.' },
  shop:   { glyph: '⚖', label: 'Tide-Market', hint: 'Spend gold on cards, relics, potions, or forgetting.' },
  event:  { glyph: '?', label: 'Omen', hint: 'Something strange. A choice, a price, a prize.' },
  boss:   { glyph: '♛', label: 'The Crown', hint: 'The Drowned Cantor sings. End the song.' },
};

export const RARITY = {
  starter: { label: 'Keeper', weight: 0 },
  common:  { label: 'Common', weight: 62 },
  uncommon:{ label: 'Uncommon', weight: 28 },
  rare:    { label: 'Rare', weight: 10 },
};

// Status vocabulary shared by cards, enemies and the HUD. `icon` is a text
// glyph so statuses read at screenshot size; `good` tints the chip.
export const STATUS = {
  strength:  { icon: '▲', label: 'Strength', good: true,  text: 'Attacks deal +N damage.' },
  dexterity: { icon: '◆', label: 'Dexterity', good: true, text: 'Cards grant +N Block.' },
  weak:      { icon: '▽', label: 'Weak', good: false, text: 'Attacks deal 25% less damage. Fades each turn.' },
  vulnerable:{ icon: '◎', label: 'Vulnerable', good: false, text: 'Takes 50% more attack damage. Fades each turn.' },
  burn:      { icon: '✦', label: 'Burn', good: false, text: 'Takes N damage at the start of its turn, then Burn fades by 1.' },
  thorns:    { icon: '✚', label: 'Thorns', good: true, text: 'Attackers take N damage back.' },
  regen:     { icon: '♥', label: 'Regen', good: true, text: 'Heals N at the start of the turn, then fades by 1.' },
  ritual:    { icon: '♪', label: 'Ritual', good: false, text: 'Gains N Strength at the end of its turn.' },
};

export const POTIONS = {
  tonic:  { name: 'Ember Tonic', icon: '♥', color: '#e4572e', text: 'Heal 14 HP.', price: 42 },
  oil:    { name: 'Lamp Oil', icon: '⚡', color: '#f2b134', text: 'Gain 2 Energy this turn.', price: 38 },
  flask:  { name: 'Cinder Flask', icon: '✦', color: '#c73e5a', text: 'Deal 12 damage to ALL enemies.', price: 46 },
  brine:  { name: 'Brine Ward', icon: '◆', color: '#3e92cc', text: 'Gain 14 Block.', price: 36 },
};
export const MAX_POTIONS = 3;

export const SCORE = { floor: 120, battle: 90, elite: 260, boss: 900, gold: 1, relic: 150, hpLeft: 6, card: 12 };
