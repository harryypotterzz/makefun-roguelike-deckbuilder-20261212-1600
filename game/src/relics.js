// Relics: passive treasures pried from elites and bought at the Tide-Market.
// Each names the hook the engine calls; the HUD shows them with tooltips so a
// run's build is always legible. Events (Omens) live here too — small
// authored choices with a price and a prize, never a pure coin flip.

export const RELICS = Object.fromEntries([
  ['ember-heart', 'Ember Heart', '♥', 350, 'Max HP +12, and heal 12 now.', 'onGain'],
  ['brass-wick', 'Brass Wick', '⚡', 42, 'Start each combat with +1 Energy on turn 1.', 'combatStart'],
  ['salt-charm', 'Salt Charm', '◆', 190, 'Start each combat with 8 Block.', 'combatStart'],
  ['tide-pearl', 'Tide Pearl', '●', 200, 'Draw 1 extra card on turn 1 of each combat.', 'combatStart'],
  ['iron-bell', 'Iron Bell', '♪', 30, 'Start each combat with 1 Strength.', 'combatStart'],
  ['gilded-hook', 'Gilded Hook', '⚖', 48, 'Gain 40% more gold from battles.', 'gold'],
  ['phoenix-feather', 'Phoenix Feather', '✦', 18, 'The first time you would die, survive at 12 HP instead.', 'death'],
  ['hearthstone', 'Hearthstone', '☾', 120, 'Resting at a Hearth heals 50% more.', 'rest'],
  ['merchants-mark', "Merchant's Mark", '✚', 150, 'Tide-Market prices are 25% lower.', 'shop'],
  ['cinder-crown', 'Cinder Crown', '♛', 28, 'Your Burn deals +1 damage each tick.', 'burn'],
  ['whetstone', 'Whetstone', '⚔', 210, 'At each Hearth, also temper a random card for free.', 'rest'],
  ['soul-lantern', 'Soul Lantern', '☀', 55, 'Heal 3 HP whenever an enemy dies.', 'kill'],
].map(([id, name, icon, hue, text, hook]) => [id, { id, name, icon, hue, text, hook }]));

export const RELIC_IDS = Object.keys(RELICS);

// Omen events. `choices` carry machine-readable effects the engine applies:
// heal / hurt / gold / maxHp / upgradeRandom / card (random reward card) /
// relic / potion / removeRandom. Text is written so the trade is informed.
export const EVENTS = [
  {
    id: 'drowned-shrine', title: 'The Drowned Shrine', icon: '☀',
    body: 'A shrine to the first keeper, half sunk in black water. Coins glint ' +
      'in the offering bowl. The statue\'s lamp still burns — impossibly, ' +
      'underwater, and it is looking at you.',
    choices: [
      { label: 'Take the offering', detail: 'Gain 85 gold. The lamp dims: lose 6 HP.', fx: { gold: 85, hurt: 6 } },
      { label: 'Light a candle of your own', detail: 'Heal 16 HP. Leave 30 gold.', fx: { heal: 16, gold: -30 } },
      { label: 'Bow and climb on', detail: 'Nothing happens. The statue approves.', fx: {} },
    ],
  },
  {
    id: 'tide-witch', title: 'The Tide-Witch', icon: '☾',
    body: 'She sits in a doorway the water refuses to enter, mending a net of ' +
      'silver thread. "A memory for a mending, keeper. Or a mending for a ' +
      'memory. I am not particular."',
    choices: [
      { label: 'Trade a memory', detail: 'Remove a random card from your deck. Gain a relic.', fx: { removeRandom: 1, relic: 1 } },
      { label: 'Buy her mending', detail: 'Pay 60 gold. Temper a random card (+).', fx: { gold: -60, upgradeRandom: 1 } },
      { label: 'Keep your memories', detail: 'Climb on, whole.', fx: {} },
    ],
  },
  {
    id: 'flooded-vault', title: 'The Flooded Vault', icon: '⚖',
    body: 'A keeper\'s vault, its door rusted half open. Inside: strongboxes, ' +
      'and something breathing slowly in the dark water between them.',
    choices: [
      { label: 'Wade in quietly', detail: 'Gain a random card and 40 gold. Lose 8 HP to the thing in the water.', fx: { card: 1, gold: 40, hurt: 8 } },
      { label: 'Pry one strongbox from the doorway', detail: 'Gain 55 gold, safely.', fx: { gold: 55 } },
      { label: 'Seal it and climb', detail: 'Gain 6 Max HP. Some doors stay shut.', fx: { maxHp: 6 } },
    ],
  },
  {
    id: 'singing-stair', title: 'The Singing Stair', icon: '♪',
    body: 'Each step hums a different note of the Cantor\'s song. Standing ' +
      'here, you can hear how it ends. It does not end well — unless ' +
      'someone changes the tune.',
    choices: [
      { label: 'Hum the counter-melody', detail: 'Lose 5 HP. Gain a potion and temper a random card (+).', fx: { hurt: 5, potion: 1, upgradeRandom: 1 } },
      { label: 'Cover your ears and run', detail: 'Heal 8 HP from sheer relief.', fx: { heal: 8 } },
      { label: 'Listen to the whole song', detail: 'Gain 10 Max HP. Lose 10 HP now.', fx: { maxHp: 10, hurt: 10 } },
    ],
  },
];
