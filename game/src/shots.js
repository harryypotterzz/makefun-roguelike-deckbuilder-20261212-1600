// Deterministic screenshot setups (?shot=combat|map|reward|boss&seed=1).
// Each puts the real game into a representative mid-run state through the
// same state the engine produces in play — enriched deck, relics, a path
// already climbed — so screenshots are honest renders, never mock-ups.

import { makeCard } from './cards.js';

function midRun(game, floor) {
  game.startRun();
  const p = game.player;
  p.deck.push(
    makeCard('pyre-brand'), makeCard('bell-toll', true), makeCard('iron-wick'),
    makeCard('ash-veil'), makeCard('ember-rain'), makeCard('tide-wall', true),
    makeCard('double-spark'), makeCard('bright-flare'),
  );
  p.relics = ['ember-heart', 'salt-charm', 'tide-pearl'];
  p.maxHp = 86; p.hp = 63; p.gold = 187;
  p.potions = ['tonic', 'flask'];
  game.stats.battles = 5; game.stats.elites = 1;
  game.stats.cardsPlayed = 64; game.stats.damageDealt = 512;
  game.floor = floor;
  // Walk a plausible path up the map so visited rooms and edges light up.
  let current = null;
  for (let row = 0; row < Math.min(floor - 1, 8); row++) {
    const options = current === null
      ? [...game.map.nodes.values()].filter((n) => n.row === 0)
      : game.map.nodes.get(current).next.map((id) => game.map.nodes.get(id));
    if (!options.length) break;
    const pick = options[Math.floor(options.length / 2)];
    game.visited.add(pick.id);
    current = pick.id;
  }
  game.currentNodeId = current;
  return game;
}

function stageHand(game, ids) {
  const c = game.combat;
  c.hand = ids.map(([id, up]) => makeCard(id, up));
  c.discard = [makeCard('ember-strike'), makeCard('wick-guard'), makeCard('spark-dart')];
  c.exhaust = [makeCard('second-wind')];
}

export function applyShot(game, name) {
  if (name === 'combat') {
    // Cover shot: floor 5, three foes telegraphing intents, fanned hand,
    // lit energy orbs, Block up, relics and potions in the HUD.
    midRun(game, 5);
    game.startCombat('battle');
    const c = game.combat;
    c.enemies = ['rust-knight', 'bell-wraith', 'cinder-imp'].map((id) => game.makeEnemy(id, 5));
    c.enemies[0].hp = 31; c.enemies[0].block = 6;
    c.enemies[0].intent = { kind: 'attack', dmg: 11, hits: 1 };
    c.enemies[1].hp = 22; c.enemies[1].status = { burn: 3, vulnerable: 1 };
    c.enemies[1].intent = { kind: 'debuff', vuln: 1 };
    c.enemies[2].hp = 14; c.enemies[2].status = { weak: 1 };
    c.enemies[2].intent = { kind: 'attack', dmg: 3, hits: 2 };
    c.turn = 3; c.energy = 3; c.block = 8;
    c.status = { strength: 1 };
    stageHand(game, [['pyre-brand', false], ['tide-wall', true], ['ember-rain', false],
      ['double-spark', false], ['kindle', false]]);
    game.floater(c.enemies[1].uid, '-3', 'dmg');
    game.floater('player', '+10◆', 'block');
    game.log = ['Bell Wraith burns for 3.', 'Played Tide Wall+.', 'Rust Knight attacks for 11.'];
    game.say('Floor 5 — read the intents: 15 incoming, your Block covers 8.');
  } else if (name === 'map') {
    midRun(game, 5);
    game.phase = 'map';
    game.say('Halfway up. An elite guards a relic to the left; a hearth waits to the right.');
  } else if (name === 'reward') {
    midRun(game, 6);
    game.phase = 'reward';
    game.reward = {
      cards: [makeCard('crownfire'), makeCard('glass-dome'), makeCard('triple-toll')],
      gold: 27, relic: null, potion: 'oil', kind: 'battle',
    };
    game.say('The stair is clear. Choose a card for your deck.');
  } else if (name === 'boss') {
    midRun(game, 10);
    game.player.hp = 47;
    game.startCombat('boss');
    const c = game.combat;
    const boss = c.enemies[0];
    boss.hp = 68; boss.phase2 = true; boss.block = 12;
    boss.status = { strength: 3, burn: 4, vulnerable: 2 };
    boss.intent = { kind: 'attack', dmg: 8, hits: 2 };
    const imp = game.makeEnemy('cinder-imp', 9);
    imp.hp = 11; imp.intent = { kind: 'attack', dmg: 6, hits: 1 };
    c.enemies.push(imp);
    c.turn = 6; c.energy = 3; c.block = 11;
    c.status = { strength: 2, dexterity: 1, thorns: 3 };
    stageHand(game, [['cantor-silencer', false], ['floodgate', false], ['last-light', true],
      ['ember-strike', true], ['second-wind', false]]);
    game.log = ['The Cantor enters her second verse: +3 Strength, +12 Block.',
      'Played Floodgate.', 'Cinder Imp called from the dark!'];
    game.say('The Drowned Cantor, second verse — end the song, keeper.');
  } else {
    return false;
  }
  game.changed();
  return true;
}
