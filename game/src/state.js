// Emberbound engine: run state, map travel, turn-based combat, rewards,
// shop / hearth / omen rooms, relics and potions. Pure logic + sound cues;
// rendering (render.js) reads this state and input (input.js) calls these
// methods. Combat resolves synchronously — animation is cosmetic (CSS +
// floating numbers), which keeps the rules exact and lets a greedy bot
// autoplay whole runs for balance verification (see autoplayRun below).

import { HERO, POTIONS, MAX_POTIONS, SCORE, RARITY } from './config.js';
import { Rng } from './random.js';
import { CARDS, STARTER_DECK, REWARD_POOL, makeCard, cardDef, cardCost, cardFx, cardName, CARD_PRICE } from './cards.js';
import { ENEMIES, ENCOUNTERS, ELITES, BOSS_ID, rollIntent } from './enemies.js';
import { RELICS, RELIC_IDS, EVENTS } from './relics.js';
import { generateMap, availableNodes } from './map.js';
import { sfx } from './audio.js';

let uidCounter = 1;

export class Game {
  constructor(seed) {
    this.seed = seed >>> 0;
    this.rng = new Rng(this.seed);
    this.phase = 'title';
    this.overlay = null;            // 'deck' | 'help' | 'upgrade' | 'remove'
    this.message = '';
    this.floaters = [];
    this.log = [];
    this.selected = null;           // hand index awaiting a target
    this.lastHit = null;            // enemy uid (or 'player') for hit flash
    this.onChange = () => {};
    this.resetRun();
  }

  resetRun() {
    this.rng = new Rng(this.seed);
    this.map = generateMap(this.rng);
    this.currentNodeId = null;
    this.visited = new Set();
    this.floor = 0;
    this.player = {
      hp: HERO.maxHp, maxHp: HERO.maxHp, gold: HERO.startGold,
      deck: STARTER_DECK.map((id) => makeCard(id)),
      relics: [], potions: ['tonic'],
    };
    this.combat = null;
    this.reward = null;
    this.shop = null;
    this.event = null;
    this.restDone = false;
    this.phoenixUsed = false;
    this.removeCount = 0;
    this.stats = { battles: 0, elites: 0, cardsPlayed: 0, damageDealt: 0, damageTaken: 0,
      goldEarned: 0, turns: 0, potionsUsed: 0, nodesVisited: 0 };
    this.selected = null;
    this.overlay = null;
    this.log = [];
  }

  startRun() {
    this.resetRun();
    this.phase = 'map';
    this.say('The tide is rising. Choose your first room, keeper.');
    this.changed();
  }

  changed() { this.onChange(); }
  say(text) { this.message = text; }
  note(text) { this.log.unshift(text); this.log = this.log.slice(0, 7); }
  floater(target, text, kind = 'dmg') {
    this.floaters.push({ id: uidCounter++, target, text, kind, at: Date.now() });
    if (this.floaters.length > 16) this.floaters.splice(0, this.floaters.length - 16);
  }
  hasRelic(id) { return this.player.relics.includes(id); }
  available() { return availableNodes(this.map, this.currentNodeId); }
  score(won = false) {
    const s = this.stats;
    return Math.max(0, Math.round(
      this.floor * SCORE.floor + s.battles * SCORE.battle + s.elites * SCORE.elite +
      (won ? SCORE.boss : 0) + this.player.gold * SCORE.gold +
      this.player.relics.length * SCORE.relic + this.player.hp * SCORE.hpLeft +
      this.player.deck.length * SCORE.card));
  }
  statusText() {
    const p = this.player;
    if (this.phase === 'combat' && this.combat) {
      const c = this.combat;
      const foes = c.enemies.filter((e) => e.hp > 0)
        .map((e) => `${e.name} ${e.hp} HP`).join(', ');
      return `Floor ${this.floor}. You: ${p.hp} of ${p.maxHp} HP, ${c.block} Block, ` +
        `${c.energy} Energy, hand of ${c.hand.length}. Enemies: ${foes}.`;
    }
    return `Floor ${this.floor} of 10. HP ${p.hp} of ${p.maxHp}, ${p.gold} gold, ` +
      `deck of ${p.deck.length} cards, ${p.relics.length} relics. ${this.message}`;
  }

  // ---- Map travel ---------------------------------------------------------
  enterNode(id) {
    if (!this.available().includes(id)) return false;
    const node = this.map.nodes.get(id);
    this.currentNodeId = id;
    this.visited.add(id);
    this.floor = node.row + 1;
    this.stats.nodesVisited++;
    this.selected = null;
    sfx.click();
    if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') {
      this.startCombat(node.kind);
    } else if (node.kind === 'shop') {
      this.openShop(); this.phase = 'shop';
      this.say('The Tide-Market: everything the water gave back, for a price.');
    } else if (node.kind === 'rest') {
      this.restDone = false; this.phase = 'rest';
      this.say('A keeper\'s hearth, still warm. Rest, or temper a card.');
    } else if (node.kind === 'event') {
      this.event = { def: this.rng.pick(EVENTS), result: null };
      this.phase = 'event';
      this.say('An omen on the stair…');
    }
    this.changed();
    return true;
  }

  backToMap(message) {
    this.phase = 'map';
    this.combat = null; this.reward = null; this.shop = null; this.event = null;
    this.overlay = null; this.selected = null;
    if (message) this.say(message);
    this.changed();
  }

  // ---- Combat setup -------------------------------------------------------
  makeEnemy(defId, floor) {
    const def = ENEMIES[defId];
    const scale = def.tier === 'boss' ? 1 : 1 + Math.max(0, floor - 1) * 0.055;
    const hp = Math.round(this.rng.int(def.hp[0], def.hp[1]) * scale);
    const enemy = {
      uid: uidCounter++, defId, name: def.name, art: def.art, hue: def.hue,
      hp, maxHp: hp, block: 0, status: {}, intent: null,
      elite: def.tier === 'elite', boss: def.tier === 'boss', phase2: false, blurb: def.blurb,
    };
    enemy.intent = rollIntent(def, this.rng, enemy, 1 + Math.max(0, floor - 1) * 0.045);
    return enemy;
  }

  startCombat(kind) {
    const floor = this.floor;
    let ids;
    if (kind === 'boss') ids = [BOSS_ID];
    else if (kind === 'elite') ids = [this.rng.pick(ELITES)];
    else ids = this.rng.pick(ENCOUNTERS[Math.min(floor - 1, ENCOUNTERS.length - 1)]);
    const drawPile = this.rng.shuffle(this.player.deck.map((c) => ({ ...c })));
    this.combat = {
      kind, enemies: ids.map((id) => this.makeEnemy(id, floor)),
      hand: [], drawPile, discard: [], exhaust: [],
      energy: 0, maxEnergy: HERO.energy, block: 0, wardNext: 0,
      status: {}, turn: 0, over: false,
    };
    if (this.hasRelic('salt-charm')) this.combat.block += 8;
    if (this.hasRelic('iron-bell')) this.combat.status.strength = 1;
    this.phase = 'combat';
    this.log = [];
    const names = this.combat.enemies.map((e) => e.name).join(' and ');
    this.say(kind === 'boss' ? 'The Drowned Cantor rises from the crown pool. End the song.'
      : kind === 'elite' ? `${names} guards this floor — and a relic.`
      : `${names} ${this.combat.enemies.length > 1 ? 'block' : 'blocks'} the stair.`);
    this.note(this.message);
    this.beginPlayerTurn(true);
  }

  drawCards(n) {
    const c = this.combat;
    for (let i = 0; i < n; i++) {
      if (c.drawPile.length === 0) {
        if (c.discard.length === 0) return;
        c.drawPile = this.rng.shuffle(c.discard);
        c.discard = [];
        this.note('Discard shuffled back into the deck.');
      }
      if (c.hand.length >= 10) return;
      c.hand.push(c.drawPile.pop());
    }
    sfx.draw();
  }

  beginPlayerTurn(first = false) {
    const c = this.combat;
    c.turn++;
    this.stats.turns++;
    if (!first) { c.block = 0; }
    if (c.wardNext > 0) { c.block += c.wardNext; c.wardNext = 0; }
    c.energy = c.maxEnergy + (first && this.hasRelic('brass-wick') ? 1 : 0);
    const regen = c.status.regen ?? 0;
    if (regen > 0 && !first) {
      this.healPlayer(regen);
      c.status.regen = regen - 1;
      if (c.status.regen <= 0) delete c.status.regen;
    }
    this.drawCards(HERO.handSize + (first && this.hasRelic('tide-pearl') ? 1 : 0));
    this.selected = null;
  }

  livingEnemies() { return this.combat.enemies.filter((e) => e.hp > 0); }
  enemyByUid(uid) { return this.combat.enemies.find((e) => e.uid === uid); }

  // ---- Damage & healing ---------------------------------------------------
  healPlayer(n) {
    const p = this.player;
    const healed = Math.min(n, p.maxHp - p.hp);
    p.hp += healed;
    if (healed > 0) this.floater('player', `+${healed}`, 'heal');
    return healed;
  }

  damageEnemy(enemy, amount, { ignoreBlock = false, silent = false } = {}) {
    if (enemy.hp <= 0 || amount <= 0) return 0;
    let remaining = amount;
    if (!ignoreBlock && enemy.block > 0) {
      const absorbed = Math.min(enemy.block, remaining);
      enemy.block -= absorbed; remaining -= absorbed;
      if (!silent) this.floater(enemy.uid, absorbed === amount ? 'Blocked' : `-${absorbed}◆`, 'block');
    }
    enemy.hp -= remaining;
    this.stats.damageDealt += remaining;
    this.lastHit = enemy.uid;
    if (remaining > 0 && !silent) this.floater(enemy.uid, `-${remaining}`, 'dmg');
    if (enemy.boss && !enemy.phase2 && enemy.hp > 0 && enemy.hp <= enemy.maxHp / 2) {
      enemy.phase2 = true;
      enemy.status.strength = (enemy.status.strength ?? 0) + 3;
      enemy.block += 12;
      this.say('The Cantor\'s song cracks into a scream — she fights harder now!');
      this.note('The Cantor enters her second verse: +3 Strength, +12 Block.');
      sfx.debuff();
    }
    if (enemy.hp <= 0) {
      enemy.hp = 0;
      this.note(`${enemy.name} is extinguished.`);
      this.floater(enemy.uid, '✦', 'kill');
      sfx.enemyDie();
      if (this.hasRelic('soul-lantern')) this.healPlayer(3);
    }
    return remaining;
  }

  damagePlayer(amount, attacker = null) {
    const c = this.combat;
    if (amount <= 0) return 0;
    let remaining = amount;
    if (c && c.block > 0) {
      const absorbed = Math.min(c.block, remaining);
      c.block -= absorbed; remaining -= absorbed;
      this.floater('player', absorbed === amount ? 'Blocked' : `-${absorbed}◆`, 'block');
    }
    if (remaining > 0) {
      this.player.hp -= remaining;
      this.stats.damageTaken += remaining;
      this.lastHit = 'player';
      this.floater('player', `-${remaining}`, 'hurt');
      sfx.hurt();
    }
    const thorns = c?.status.thorns ?? 0;
    if (attacker && thorns > 0 && attacker.hp > 0) {
      this.damageEnemy(attacker, thorns, { ignoreBlock: true });
      this.note(`Thorns bite ${attacker.name} for ${thorns}.`);
    }
    if (this.player.hp <= 0) this.checkDeath();
    return remaining;
  }

  checkDeath() {
    if (this.player.hp > 0) return false;
    if (this.hasRelic('phoenix-feather') && !this.phoenixUsed) {
      this.phoenixUsed = true;
      this.player.hp = 12;
      this.say('The Phoenix Feather burns — Wren rises at 12 HP!');
      this.note('Phoenix Feather: death refused.');
      sfx.relic();
      return false;
    }
    this.player.hp = 0;
    this.phase = 'defeat';
    if (this.combat) this.combat.over = true;
    sfx.defeat();
    return true;
  }

  // ---- Playing cards ------------------------------------------------------
  cardPlayable(index) {
    const c = this.combat;
    if (!c || c.over || this.phase !== 'combat') return false;
    const entry = c.hand[index];
    return Boolean(entry) && cardCost(entry) <= c.energy;
  }

  /** Click/keyboard entry: select if a target is needed, else play at once. */
  chooseCard(index) {
    const c = this.combat;
    if (!this.cardPlayable(index)) {
      if (c?.hand[index]) { this.say('Not enough Energy for that card.'); sfx.click(); this.changed(); }
      return false;
    }
    const def = cardDef(c.hand[index]);
    if (def.target === 'enemy' && this.livingEnemies().length > 1) {
      this.selected = this.selected === index ? null : index;
      this.say(this.selected === null ? '' : `Choose a target for ${cardName(c.hand[index])}.`);
      sfx.click(); this.changed();
      return true;
    }
    const target = def.target === 'enemy' ? this.livingEnemies()[0] : null;
    return this.playCard(index, target?.uid);
  }

  playCard(index, targetUid = null) {
    const c = this.combat;
    if (!this.cardPlayable(index)) return false;
    const entry = c.hand[index];
    const def = cardDef(entry);
    let target = targetUid ? this.enemyByUid(targetUid) : null;
    if (def.target === 'enemy') {
      if (!target || target.hp <= 0) target = this.livingEnemies()[0];
      if (!target) return false;
    }
    c.hand.splice(index, 1);
    c.energy -= cardCost(entry);
    this.selected = null;
    this.stats.cardsPlayed++;
    this.note(`Played ${cardName(entry)}.`);
    sfx.card();
    for (const [op, n, hits] of cardFx(entry)) {
      if (this.phase !== 'combat') break;
      this.applyEffect(op, n, hits, target);
      if (target && target.hp <= 0) target = this.livingEnemies()[0] ?? target;
    }
    if (def.kw.includes('exhaust')) c.exhaust.push(entry);
    else c.discard.push(entry);
    if (this.livingEnemies().length === 0 && this.phase === 'combat') this.winCombat();
    this.changed();
    return true;
  }

  applyEffect(op, n, hits, target) {
    const c = this.combat;
    const st = c.status;
    const attackDamage = (base, enemy) => {
      let dmg = base + (st.strength ?? 0);
      if ((st.weak ?? 0) > 0) dmg = Math.floor(dmg * 0.75);
      if ((enemy.status.vulnerable ?? 0) > 0) dmg = Math.floor(dmg * 1.5);
      return Math.max(0, dmg);
    };
    switch (op) {
      case 'dmg':
        for (let i = 0; i < (hits ?? 1) && target?.hp > 0; i++) {
          this.damageEnemy(target, attackDamage(n, target)); sfx.attack();
        }
        break;
      case 'dmgAll':
        for (const e of this.livingEnemies()) this.damageEnemy(e, attackDamage(n, e));
        sfx.attack(); break;
      case 'block': {
        const gain = n + (st.dexterity ?? 0);
        c.block += gain; this.floater('player', `+${gain}◆`, 'block'); sfx.block(); break;
      }
      case 'ward': c.wardNext += n; this.floater('player', `Ward ${n}`, 'block'); break;
      case 'draw': this.drawCards(n); break;
      case 'energy': c.energy += n; this.floater('player', `+${n}⚡`, 'energy'); sfx.buff(); break;
      case 'burn': if (target) this.addStatus(target, 'burn', n); sfx.burn(); break;
      case 'burnAll': for (const e of this.livingEnemies()) this.addStatus(e, 'burn', n); sfx.burn(); break;
      case 'weak': if (target) this.addStatus(target, 'weak', n); sfx.debuff(); break;
      case 'weakAll': for (const e of this.livingEnemies()) this.addStatus(e, 'weak', n); sfx.debuff(); break;
      case 'vuln': if (target) this.addStatus(target, 'vulnerable', n); sfx.debuff(); break;
      case 'strength': st.strength = (st.strength ?? 0) + n; this.floater('player', `▲${st.strength}`, 'buff'); sfx.buff(); break;
      case 'dexterity': st.dexterity = (st.dexterity ?? 0) + n; this.floater('player', `◆${st.dexterity}`, 'buff'); sfx.buff(); break;
      case 'thorns': st.thorns = (st.thorns ?? 0) + n; this.floater('player', `✚${st.thorns}`, 'buff'); sfx.buff(); break;
      case 'regen': st.regen = (st.regen ?? 0) + n; this.floater('player', `♥${st.regen}`, 'heal'); sfx.buff(); break;
      case 'heal': this.healPlayer(n); sfx.potion(); break;
      case 'sacrifice':
        this.player.hp -= n; this.stats.damageTaken += n;
        this.floater('player', `-${n}`, 'hurt'); this.checkDeath(); break;
      default: break;
    }
  }

  addStatus(enemy, key, n) {
    enemy.status[key] = (enemy.status[key] ?? 0) + n;
    const glyph = { burn: '✦', weak: '▽', vulnerable: '◎' }[key] ?? '';
    this.floater(enemy.uid, `${glyph}${enemy.status[key]}`, 'debuff');
  }

  usePotion(index) {
    const p = this.player;
    const id = p.potions[index];
    if (!id || this.phase !== 'combat' || !this.combat || this.combat.over) return false;
    p.potions.splice(index, 1);
    this.stats.potionsUsed++;
    sfx.potion();
    this.note(`Drank ${POTIONS[id].name}.`);
    if (id === 'tonic') this.healPlayer(14);
    else if (id === 'oil') { this.combat.energy += 2; this.floater('player', '+2⚡', 'energy'); }
    else if (id === 'brine') { this.combat.block += 14; this.floater('player', '+14◆', 'block'); }
    else if (id === 'flask') for (const e of this.livingEnemies()) this.damageEnemy(e, 12);
    if (this.livingEnemies().length === 0 && this.phase === 'combat') this.winCombat();
    this.changed();
    return true;
  }

  // ---- Enemy turn ---------------------------------------------------------
  endTurn() {
    const c = this.combat;
    if (!c || c.over || this.phase !== 'combat') return false;
    this.selected = null;
    // Unplayed cards are discarded, except Retain cards which stay in hand.
    const kept = [];
    for (const entry of c.hand) {
      if (cardDef(entry).kw.includes('retain')) kept.push(entry);
      else c.discard.push(entry);
    }
    c.hand = kept;
    if ((c.status.weak ?? 0) > 0) { c.status.weak--; if (!c.status.weak) delete c.status.weak; }
    sfx.turn();

    for (const enemy of [...c.enemies]) {
      if (this.phase !== 'combat') break;
      if (enemy.hp <= 0) continue;
      enemy.block = 0;
      const burn = enemy.status.burn ?? 0;
      if (burn > 0) {
        const tick = burn + (this.hasRelic('cinder-crown') ? 1 : 0);
        this.note(`${enemy.name} burns for ${tick}.`);
        this.damageEnemy(enemy, tick, { ignoreBlock: true });
        enemy.status.burn = burn - 1;
        if (enemy.status.burn <= 0) delete enemy.status.burn;
        if (enemy.hp <= 0) continue;
      }
      this.executeIntent(enemy);
      if ((enemy.status.ritual ?? 0) > 0) {
        enemy.status.strength = (enemy.status.strength ?? 0) + enemy.status.ritual;
        this.note(`${enemy.name}'s ritual deepens: +${enemy.status.ritual} Strength.`);
      }
      for (const key of ['weak', 'vulnerable']) {
        if ((enemy.status[key] ?? 0) > 0) {
          enemy.status[key]--;
          if (!enemy.status[key]) delete enemy.status[key];
        }
      }
      if (enemy.hp > 0) {
        enemy.intent = rollIntent(ENEMIES[enemy.defId], this.rng, enemy,
          1 + Math.max(0, this.floor - 1) * 0.045 + (enemy.phase2 ? 0.15 : 0));
      }
    }
    if ((c.status.vulnerable ?? 0) > 0) {
      c.status.vulnerable--;
      if (!c.status.vulnerable) delete c.status.vulnerable;
    }
    if (this.phase !== 'combat') { this.changed(); return true; }
    if (this.livingEnemies().length === 0) { this.winCombat(); this.changed(); return true; }
    this.beginPlayerTurn();
    this.say(`Turn ${c.turn}. The lantern holds.`);
    this.changed();
    return true;
  }

  executeIntent(enemy) {
    const c = this.combat;
    const intent = enemy.intent;
    if (!intent) return;
    switch (intent.kind) {
      case 'attack': {
        for (let i = 0; i < intent.hits && this.phase === 'combat'; i++) {
          let dmg = intent.dmg + (enemy.status.strength ?? 0);
          if ((enemy.status.weak ?? 0) > 0) dmg = Math.floor(dmg * 0.75);
          if ((c.status.vulnerable ?? 0) > 0) dmg = Math.floor(dmg * 1.5);
          this.note(`${enemy.name} attacks for ${Math.max(0, dmg)}.`);
          this.damagePlayer(Math.max(0, dmg), enemy);
          sfx.attack();
        }
        break;
      }
      case 'defend': enemy.block += intent.block; this.floater(enemy.uid, `+${intent.block}◆`, 'block'); break;
      case 'buff':
        enemy.status.strength = (enemy.status.strength ?? 0) + intent.strength;
        this.floater(enemy.uid, `▲${enemy.status.strength}`, 'buff'); sfx.buff(); break;
      case 'ritual':
        enemy.status.ritual = (enemy.status.ritual ?? 0) + intent.ritual;
        this.floater(enemy.uid, `♪${enemy.status.ritual}`, 'buff'); sfx.debuff(); break;
      case 'heal':
        enemy.hp = Math.min(enemy.maxHp, enemy.hp + intent.heal);
        this.floater(enemy.uid, `+${intent.heal}`, 'heal'); break;
      case 'debuff': {
        const key = intent.weak ? 'weak' : 'vulnerable';
        const n = intent.weak ?? intent.vuln;
        c.status[key] = (c.status[key] ?? 0) + n;
        this.floater('player', `${key === 'weak' ? '▽' : '◎'}${c.status[key]}`, 'debuff');
        this.note(`${enemy.name} curses you: ${n} ${key === 'weak' ? 'Weak' : 'Vulnerable'}.`);
        sfx.debuff(); break;
      }
      case 'summon': {
        if (this.livingEnemies().length < 3) {
          const imp = this.makeEnemy('cinder-imp', this.floor);
          c.enemies.push(imp);
          this.note(`${enemy.name} calls a Cinder Imp from the dark!`);
          sfx.debuff();
        } else {
          enemy.block += 8;
          this.note(`${enemy.name} gathers itself instead: +8 Block.`);
        }
        break;
      }
      default: break;
    }
  }

  // ---- Rewards ------------------------------------------------------------
  rollRewardCards(count, elite = false) {
    const picked = new Set();
    const cards = [];
    while (cards.length < count) {
      const rarity = this.rng.weighted([
        ['common', RARITY.common.weight],
        ['uncommon', RARITY.uncommon.weight + (elite ? 14 : 0)],
        ['rare', RARITY.rare.weight + (elite ? 12 : 0)],
      ]);
      const pool = REWARD_POOL.filter((id) => CARDS[id].rarity === rarity && !picked.has(id));
      if (!pool.length) continue;
      const id = this.rng.pick(pool);
      picked.add(id);
      cards.push(makeCard(id));
    }
    return cards;
  }

  gainRelic(id = null) {
    const unowned = RELIC_IDS.filter((r) => !this.hasRelic(r));
    if (!unowned.length) return null;
    const relicId = id && unowned.includes(id) ? id : this.rng.pick(unowned);
    this.player.relics.push(relicId);
    if (relicId === 'ember-heart') { this.player.maxHp += 12; this.healPlayer(12); }
    sfx.relic();
    return relicId;
  }

  winCombat() {
    const c = this.combat;
    c.over = true;
    const kind = c.kind;
    if (kind === 'boss') {
      this.stats.battles++;
      this.phase = 'victory';
      this.say('The song ends. The crown lamp flares — dawn, at last, over the water.');
      sfx.victory();
      return;
    }
    if (kind === 'elite') this.stats.elites++; else this.stats.battles++;
    let gold = kind === 'elite' ? this.rng.int(45, 68) : this.rng.int(18, 32);
    if (this.hasRelic('gilded-hook')) gold = Math.round(gold * 1.4);
    this.player.gold += gold;
    this.stats.goldEarned += gold;
    let relic = null;
    if (kind === 'elite') relic = this.gainRelic();
    let potion = null;
    if (this.player.potions.length < MAX_POTIONS && this.rng.chance(0.35)) {
      potion = this.rng.pick(Object.keys(POTIONS));
      this.player.potions.push(potion);
    }
    this.reward = { cards: this.rollRewardCards(3, kind === 'elite'), gold, relic, potion, kind };
    this.phase = 'reward';
    this.say(kind === 'elite' ? 'The elite falls. Its relic is yours.' : 'The stair is clear. Choose a card for your deck.');
    sfx.gold();
  }

  pickReward(index) {
    if (this.phase !== 'reward' || !this.reward) return false;
    if (index >= 0 && this.reward.cards[index]) {
      this.player.deck.push(this.reward.cards[index]);
      this.say(`${cardName(this.reward.cards[index])} joins your deck (${this.player.deck.length} cards). Choose the next room.`);
      sfx.card();
    } else {
      this.say('You leave the spoils and climb. Choose the next room.');
    }
    this.backToMap(this.message);
    return true;
  }

  // ---- Shop / hearth / omen ----------------------------------------------
  price(base) {
    const wobble = this.rng.int(-6, 8);
    const discount = this.hasRelic('merchants-mark') ? 0.75 : 1;
    return Math.max(10, Math.round((base + wobble) * discount));
  }

  openShop() {
    const cards = this.rollRewardCards(4).map((entry) => ({
      entry, price: this.price(CARD_PRICE[cardDef(entry).rarity]), sold: false,
    }));
    const unowned = RELIC_IDS.filter((r) => !this.hasRelic(r));
    const relic = unowned.length
      ? { id: this.rng.pick(unowned), price: this.price(150), sold: false } : null;
    const potionId = this.rng.pick(Object.keys(POTIONS));
    this.shop = {
      cards, relic,
      potion: { id: potionId, price: this.price(POTIONS[potionId].price), sold: false },
      removePrice: this.price(70 + this.removeCount * 25), removed: false,
    };
  }

  buyShop(kind, index = 0) {
    const shop = this.shop;
    if (this.phase !== 'shop' || !shop) return false;
    const p = this.player;
    if (kind === 'card') {
      const item = shop.cards[index];
      if (!item || item.sold || p.gold < item.price) return this.deny();
      p.gold -= item.price; item.sold = true;
      p.deck.push(item.entry);
      this.say(`${cardName(item.entry)} bought. Deck: ${p.deck.length} cards.`);
    } else if (kind === 'relic') {
      if (!shop.relic || shop.relic.sold || p.gold < shop.relic.price) return this.deny();
      p.gold -= shop.relic.price; shop.relic.sold = true;
      this.gainRelic(shop.relic.id);
      this.say(`${RELICS[shop.relic.id].name} is yours.`);
    } else if (kind === 'potion') {
      if (shop.potion.sold || p.gold < shop.potion.price || p.potions.length >= MAX_POTIONS) return this.deny();
      p.gold -= shop.potion.price; shop.potion.sold = true;
      p.potions.push(shop.potion.id);
      this.say(`${POTIONS[shop.potion.id].name} tucked into your belt.`);
    } else if (kind === 'remove') {
      if (shop.removed || p.gold < shop.removePrice) return this.deny();
      this.overlay = 'remove';
      this.say('Choose a card to forget forever.');
      this.changed(); return true;
    }
    sfx.gold(); this.changed(); return true;
  }

  deny() { this.say('Not enough gold — or no room in your belt.'); sfx.click(); this.changed(); return false; }

  removeCardAt(deckIndex) {
    const shop = this.shop;
    if (this.overlay !== 'remove' || !shop || shop.removed) return false;
    const [gone] = this.player.deck.splice(deckIndex, 1);
    if (!gone) return false;
    this.player.gold -= shop.removePrice;
    shop.removed = true;
    this.removeCount++;
    this.overlay = null;
    this.say(`Forgot ${cardName(gone)}. The deck breathes easier (${this.player.deck.length} cards).`);
    sfx.gold(); this.changed(); return true;
  }

  restHeal() {
    if (this.phase !== 'rest' || this.restDone) return false;
    const base = Math.round(this.player.maxHp * 0.3);
    const amount = this.hasRelic('hearthstone') ? Math.round(base * 1.5) : base;
    const healed = this.healPlayer(amount);
    this.restDone = true;
    this.maybeWhetstone();
    this.say(`You rest by the hearth and mend ${healed} HP.`);
    sfx.potion(); this.changed(); return true;
  }

  maybeWhetstone() {
    if (!this.hasRelic('whetstone')) return;
    const plain = this.player.deck.filter((c) => !c.up);
    if (plain.length) { const c = this.rng.pick(plain); c.up = true; this.note(`Whetstone tempers ${cardName(c)}.`); }
  }

  restUpgradeChoice() {
    if (this.phase !== 'rest' || this.restDone) return false;
    this.overlay = 'upgrade';
    this.say('Choose a card to temper into its stronger form.');
    this.changed(); return true;
  }

  upgradeCardAt(deckIndex) {
    if (this.overlay !== 'upgrade') return false;
    const entry = this.player.deck[deckIndex];
    if (!entry || entry.up) return false;
    entry.up = true;
    this.overlay = null;
    this.restDone = true;
    this.maybeWhetstone();
    this.say(`${cardName(entry)} tempered at the hearth.`);
    sfx.relic(); this.changed(); return true;
  }

  chooseEvent(index) {
    if (this.phase !== 'event' || !this.event || this.event.result) return false;
    const choice = this.event.def.choices[index];
    if (!choice) return false;
    const fx = choice.fx;
    const notes = [];
    if (fx.gold) {
      const delta = fx.gold < 0 ? -Math.min(-fx.gold, this.player.gold) : fx.gold;
      this.player.gold += delta;
      if (delta > 0) this.stats.goldEarned += delta;
      notes.push(`${delta >= 0 ? '+' : ''}${delta} gold`);
    }
    if (fx.heal) notes.push(`healed ${this.healPlayer(fx.heal)} HP`);
    if (fx.maxHp) { this.player.maxHp += fx.maxHp; notes.push(`+${fx.maxHp} Max HP`); }
    if (fx.hurt) {
      this.player.hp -= fx.hurt; this.stats.damageTaken += fx.hurt;
      notes.push(`-${fx.hurt} HP`);
    }
    if (fx.card) {
      const [card] = this.rollRewardCards(1);
      this.player.deck.push(card);
      notes.push(`${cardName(card)} joins your deck`);
    }
    if (fx.relic) { const r = this.gainRelic(); if (r) notes.push(`relic: ${RELICS[r].name}`); }
    if (fx.potion && this.player.potions.length < MAX_POTIONS) {
      const id = this.rng.pick(Object.keys(POTIONS));
      this.player.potions.push(id);
      notes.push(`potion: ${POTIONS[id].name}`);
    }
    if (fx.upgradeRandom) {
      const plain = this.player.deck.filter((c) => !c.up);
      if (plain.length) { const c = this.rng.pick(plain); c.up = true; notes.push(`tempered ${cardName(c)}`); }
    }
    if (fx.removeRandom && this.player.deck.length > 5) {
      const i = this.rng.int(0, this.player.deck.length - 1);
      const [gone] = this.player.deck.splice(i, 1);
      notes.push(`forgot ${cardName(gone)}`);
    }
    this.event.result = notes.length ? notes.join(' · ') : 'The tower keeps its counsel.';
    sfx.gold();
    if (this.player.hp <= 0) this.checkDeath();
    this.changed();
    return true;
  }
}

// ---- Balance bot ----------------------------------------------------------
// A greedy keeper: blocks when the telegraphed damage demands it, focuses
// the frailest foe, takes relics and value cards, rests when hurt. If this
// bot can sometimes relight the crown, a thoughtful human certainly can.

function cardValue(entry) {
  let v = 0;
  for (const [op, n, hits] of cardFx(entry)) {
    if (op === 'dmg') v += n * (hits ?? 1);
    else if (op === 'dmgAll') v += n * 1.7;
    else if (op === 'block' || op === 'ward') v += n * 0.8;
    else if (op === 'burn' || op === 'burnAll') v += n * 1.4;
    else if (op === 'draw') v += n * 4;
    else if (op === 'energy') v += n * 5;
    else if (op === 'strength' || op === 'dexterity' || op === 'thorns' || op === 'regen') v += n * 6;
    else if (op === 'weak' || op === 'vuln' || op === 'weakAll') v += n * 4;
    else if (op === 'heal') v += n * 0.7;
    else if (op === 'sacrifice') v -= n;
  }
  return v / (cardCost(entry) + 0.6) + (entry.up ? 2 : 0);
}

export function autoplayRun(seed) {
  const game = new Game(seed);
  game.startRun();
  let guard = 0;
  while (!['victory', 'defeat'].includes(game.phase) && guard++ < 4000) {
    const p = game.player;
    if (game.phase === 'map') {
      const options = game.available().map((id) => game.map.nodes.get(id));
      const hpFrac = p.hp / p.maxHp;
      const rank = (node) => {
        if (node.kind === 'boss') return 50;
        if (node.kind === 'rest') return hpFrac < 0.55 ? 90 : 30;
        if (node.kind === 'elite') return hpFrac > 0.62 ? 70 : 5;
        if (node.kind === 'shop') return p.gold >= 110 ? 65 : 25;
        if (node.kind === 'event') return 45;
        return 40;
      };
      options.sort((a, b) => rank(b) - rank(a));
      game.enterNode(options[0].id);
    } else if (game.phase === 'combat') {
      const c = game.combat;
      if (p.hp / p.maxHp < 0.3 && p.potions.includes('tonic')) {
        game.usePotion(p.potions.indexOf('tonic')); continue;
      }
      const incoming = game.livingEnemies().reduce((sum, e) =>
        sum + (e.intent?.kind === 'attack' ? (e.intent.dmg + (e.status.strength ?? 0)) * e.intent.hits : 0), 0);
      let best = -1, bestScore = 0;
      c.hand.forEach((entry, i) => {
        if (cardCost(entry) > c.energy) return;
        const def = cardDef(entry);
        let score = cardValue(entry);
        if (def.type === 'power' && c.turn <= 3) score += 8;
        if (cardFx(entry).some(([op]) => op === 'draw' || op === 'energy')) score += 6;
        if (cardFx(entry).some(([op]) => op === 'block')) {
          score += incoming > c.block ? 10 : -6;
        }
        if (score > bestScore) { bestScore = score; best = i; }
      });
      if (best === -1) { game.endTurn(); continue; }
      const def = cardDef(c.hand[best]);
      let target = null;
      if (def.target === 'enemy') {
        const foes = game.livingEnemies();
        target = foes.reduce((a, b) => (a.hp <= b.hp ? a : b));
      }
      if (!game.playCard(best, target?.uid)) game.endTurn();
    } else if (game.phase === 'reward') {
      const values = game.reward.cards.map(cardValue);
      const best = values.indexOf(Math.max(...values));
      game.pickReward(p.deck.length > 24 && values[best] < 6 ? -1 : best);
    } else if (game.phase === 'shop') {
      const shop = game.shop;
      let acted = false;
      if (shop.relic && !shop.relic.sold && p.gold >= shop.relic.price + 20) acted = game.buyShop('relic');
      if (!acted) {
        const affordable = shop.cards.map((item, i) => ({ item, i }))
          .filter(({ item }) => !item.sold && p.gold >= item.price && cardValue(item.entry) > 6)
          .sort((a, b) => cardValue(b.item.entry) - cardValue(a.item.entry));
        if (affordable.length) acted = game.buyShop('card', affordable[0].i);
      }
      if (!acted && !shop.removed && p.gold >= shop.removePrice + 40 && p.deck.length > 12) {
        const strike = p.deck.findIndex((c) => c.id === 'ember-strike' && !c.up);
        if (strike >= 0 && game.buyShop('remove')) acted = game.removeCardAt(strike);
      }
      if (!acted) game.backToMap();
    } else if (game.phase === 'rest') {
      if (game.restDone) game.backToMap();
      else if (p.hp / p.maxHp < 0.68) game.restHeal();
      else {
        const plain = p.deck.map((c, i) => ({ c, i })).filter(({ c }) => !c.up)
          .sort((a, b) => cardValue(b.c) - cardValue(a.c));
        if (plain.length && game.restUpgradeChoice()) game.upgradeCardAt(plain[0].i);
        else game.restHeal();
      }
    } else if (game.phase === 'event') {
      if (game.event.result) game.backToMap();
      else {
        const scores = game.event.def.choices.map((choice) => {
          const fx = choice.fx;
          return (fx.gold ?? 0) / 8 + (fx.heal ?? 0) + (fx.maxHp ?? 0) * 2 -
            (fx.hurt ?? 0) * 1.4 + (fx.relic ? 26 : 0) + (fx.card ? 8 : 0) +
            (fx.upgradeRandom ? 9 : 0) + (fx.potion ? 5 : 0) - (fx.removeRandom ? 4 : 0);
        });
        game.chooseEvent(scores.indexOf(Math.max(...scores)));
      }
    } else break;
  }
  return {
    seed, won: game.phase === 'victory', phase: game.phase, floor: game.floor,
    hp: game.player.hp, maxHp: game.player.maxHp, deck: game.player.deck.length,
    relics: game.player.relics.length, score: game.score(game.phase === 'victory'),
    turns: game.stats.turns,
  };
}
