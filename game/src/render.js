// Rendering: the whole screen is rebuilt from game state after every action
// (innerHTML), which keeps DOM and rules impossible to desync. Cards, the
// map, enemies and the HUD are DOM/CSS/SVG — sharp at any size, and the
// screenshot states are honest renders of this same markup. Input is event
// delegation on data-action attributes (see input.js).

import { NODE_KINDS, STATUS, POTIONS, MAX_POTIONS } from './config.js';
import { cardDef, cardCost, cardName, describeCard } from './cards.js';
import { intentBadge } from './enemies.js';
import { RELICS } from './relics.js';
import { icon, enemyArt, heroArt, sceneArt } from './art.js';
import { muted } from './audio.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

export function cardHtml(entry, opts = {}) {
  const def = cardDef(entry);
  const cost = cardCost(entry);
  const classes = ['card', `rarity-${def.rarity}`, `type-${def.type}`];
  if (opts.selected) classes.push('selected');
  if (opts.playable === false) classes.push('unplayable');
  if (opts.small) classes.push('small');
  if (opts.big) classes.push('big');
  const style = `--hue:${def.hue};${opts.style ?? ''}`;
  const attrs = opts.action
    ? `data-action="${opts.action}" data-arg="${opts.arg ?? ''}" role="button" tabindex="0"`
    : '';
  return `<article class="${classes.join(' ')}" style="${style}" ${attrs}
      aria-label="${esc(cardName(entry))}, cost ${cost}. ${esc(describeCard(entry))}">
    <div class="card-cost" title="Energy cost">${cost}</div>
    <div class="card-name">${esc(cardName(entry))}</div>
    <div class="card-art">${icon(def.icon, 'card-icon')}<span class="card-art-ring"></span></div>
    <div class="card-type">${def.type} · ${def.rarity}${entry.up ? ' · tempered' : ''}</div>
    <p class="card-text">${esc(describeCard(entry))}</p>
    <div class="card-foot">${{ starter: '◆', common: '◆', uncommon: '◆◆', rare: '◆◆◆' }[def.rarity]}</div>
    ${opts.key ? `<div class="card-key">${opts.key}</div>` : ''}
  </article>`;
}

function statusChips(status) {
  return Object.entries(status ?? {})
    .filter(([, n]) => n > 0)
    .map(([key, n]) => {
      const s = STATUS[key];
      if (!s) return '';
      return `<span class="chip ${s.good ? 'good' : 'bad'}" title="${s.label}: ${s.text.replace('N', n)}">${s.icon} ${n}</span>`;
    }).join('');
}

function hpBar(hp, maxHp, cls = '') {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  const tone = pct > 50 ? 'ok' : pct > 25 ? 'warn' : 'crit';
  return `<div class="hpbar ${cls}"><div class="hpfill ${tone}" style="width:${pct}%"></div>
    <span class="hptext">♥ ${hp} / ${maxHp}</span></div>`;
}

function floatersFor(game, target) {
  return game.floaters.filter((f) => f.target === target)
    .map((f, i) => `<span class="floater ${f.kind}" style="--i:${i}">${esc(f.text)}</span>`).join('');
}

function relicBar(game) {
  if (!game.player.relics.length) return '<span class="hud-dim">no relics yet</span>';
  return game.player.relics.map((id) => {
    const r = RELICS[id];
    return `<span class="relic" style="--hue:${r.hue}" title="${esc(r.name)} — ${esc(r.text)}">${r.icon}</span>`;
  }).join('');
}

function potionBar(game, clickable) {
  const slots = [];
  for (let i = 0; i < MAX_POTIONS; i++) {
    const id = game.player.potions[i];
    if (id) {
      const p = POTIONS[id];
      slots.push(`<button class="potion" style="--pc:${p.color}" ${clickable ? `data-action="potion" data-arg="${i}"` : 'disabled'}
        title="${esc(p.name)} — ${esc(p.text)}${clickable ? ' (click to drink)' : ''}">${p.icon}</button>`);
    } else {
      slots.push('<span class="potion empty" title="Empty potion slot">·</span>');
    }
  }
  return slots.join('');
}

function hud(game) {
  const p = game.player;
  return `<header class="hud">
    <div class="hud-brand">🔥 EMBERBOUND</div>
    <div class="hud-item" title="Floor of the drowned tower">⛩ Floor <b>${Math.max(1, game.floor)}/10</b></div>
    <div class="hud-hp">${hpBar(p.hp, p.maxHp, 'hudbar')}</div>
    <div class="hud-item gold" title="Gold">⬢ <b>${p.gold}</b></div>
    <button class="hud-btn" data-action="deck" title="View your deck (D)">🂠 Deck <b>${p.deck.length}</b></button>
    <div class="hud-relics" aria-label="Relics">${relicBar(game)}</div>
    <div class="hud-potions" aria-label="Potions">${potionBar(game, game.phase === 'combat')}</div>
    <div class="hud-spacer"></div>
    <div class="hud-item hud-dim" title="Run seed — add ?seed=${game.seed} to replay this climb">seed ${game.seed}</div>
    <button class="hud-btn" data-action="help" title="How to play">?</button>
    <button class="hud-btn" data-action="mute" title="Mute (M)">${muted ? '🔇' : '🔊'}</button>
  </header>`;
}

// ---- Screens ---------------------------------------------------------------

function titleScreen(game) {
  const fan = ['crownfire', 'iron-wick', 'storm-lantern'].map((id, i) =>
    cardHtml({ id, up: i === 1 }, { style: `--rot:${(i - 1) * 9}deg;--lift:${Math.abs(i - 1) * 14}px` })).join('');
  return `<main class="screen title-screen">
    <div class="title-left">
      <div class="title-kicker">A ROGUELIKE DECKBUILDER</div>
      <h1 class="title-name">EMBERBOUND</h1>
      <p class="title-tag">Climb the drowned tower. Keep the light.</p>
      <p class="title-story">You are <b>Wren</b>, last lantern-keeper. Nine flooded floors of
      drowned horrors stand between you and the crown lamp — and the
      <b>Drowned Cantor</b> is singing the tide higher. Build a deck of
      ember-spells, read every enemy's intent, and relight the dawn.</p>
      <button class="btn primary big-btn" data-action="start">▶ &nbsp;Begin the climb</button>
      <div class="title-seed">Seed <b>${game.seed}</b> · add <code>?seed=42</code> to the URL to replay a run · Enter to start</div>
    </div>
    <div class="title-right">
      <div class="title-fan">${fan}</div>
      <div class="howto">
        <h2>How to play</h2>
        <ul>
          <li><b>Choose your route</b> up the branching map — battles, elites, hearths, markets, omens.</li>
          <li><b>Energy ⚡</b> refills each turn. Click a card, then a target. Keys <b>1–9</b> play, <b>E</b> ends turn.</li>
          <li><b>Read intents:</b> ⚔ attack, ◆ guard, ▲ strengthen, ▽ curse. Block resets each turn — time it.</li>
          <li><b>Win cards</b> after every battle, temper them at hearths, pry <b>relics</b> from elites.</li>
          <li>HP persists between fights. Die, and the tower keeps your deck.</li>
        </ul>
      </div>
    </div>
  </main>`;
}

function mapScreen(game) {
  const W = 880, H = 572, padX = 70, padTop = 64, padBot = 44;
  const x = (lane) => padX + (lane / 6) * (W - padX * 2);
  const y = (row) => H - padBot - (row / 9) * (H - padTop - padBot);
  const available = new Set(game.available());
  let edges = '', nodes = '';
  for (const node of game.map.nodes.values()) {
    for (const nextId of node.next) {
      const next = game.map.nodes.get(nextId);
      const taken = game.visited.has(node.id) && game.visited.has(nextId);
      const open = game.currentNodeId === node.id && available.has(nextId) ||
        (game.currentNodeId === null && next.row === 0);
      edges += `<line x1="${x(node.lane)}" y1="${y(node.row)}" x2="${x(next.lane)}" y2="${y(next.row)}"
        class="edge${taken ? ' taken' : ''}${open ? ' open' : ''}"/>`;
    }
  }
  for (const node of game.map.nodes.values()) {
    const kind = NODE_KINDS[node.kind];
    const isAvail = available.has(node.id);
    const isCurrent = game.currentNodeId === node.id;
    const visited = game.visited.has(node.id);
    const boss = node.kind === 'boss';
    nodes += `<button class="node node-${node.kind}${isAvail ? ' available' : ''}${isCurrent ? ' current' : ''}${visited && !isCurrent ? ' visited' : ''}${boss ? ' boss-node' : ''}"
      style="left:${x(node.lane)}px;top:${y(node.row)}px"
      ${isAvail ? `data-action="node" data-arg="${node.id}"` : 'disabled'}
      title="${kind.label} — ${kind.hint}" aria-label="${kind.label}, floor ${node.row + 1}${isAvail ? ', available' : ''}">
      <span class="node-glyph">${visited && !isCurrent ? '✓' : kind.glyph}</span>
      ${boss ? '<span class="node-label">THE CROWN</span>' : ''}
    </button>`;
  }
  const legend = Object.entries(NODE_KINDS).map(([key, k]) =>
    `<div class="legend-row"><span class="legend-dot node-${key}">${k.glyph}</span>
     <div><b>${k.label}</b><small>${k.hint}</small></div></div>`).join('');
  const p = game.player;
  return `<main class="screen map-screen">
    <section class="map-wrap">
      <h2 class="screen-title">The Drowned Tower — choose your route</h2>
      <div class="map-board" style="width:${W}px;height:${H}px">
        <svg class="map-edges" width="${W}" height="${H}">${edges}</svg>
        ${nodes}
        <div class="map-start" style="left:${W / 2}px;top:${H - 18}px">▲ you start below · floor 1</div>
      </div>
    </section>
    <aside class="side-panel">
      <h3>Rooms</h3>${legend}
      <h3>Your climb</h3>
      <div class="run-stats">
        <div>Floor <b>${Math.max(1, game.floor)} / 10</b></div>
        <div>Deck <b>${p.deck.length} cards</b> (${p.deck.filter((c) => c.up).length} tempered)</div>
        <div>Battles won <b>${game.stats.battles + game.stats.elites}</b> · Elites <b>${game.stats.elites}</b></div>
        <div>Relics <b>${p.relics.length}</b> · Gold <b>${p.gold}</b></div>
        <div>Score so far <b>${game.score()}</b></div>
      </div>
      <button class="btn" data-action="deck">🂠 View deck (${p.deck.length})</button>
      <p class="side-hint">Glowing rooms are reachable. Elites guard relics; hearths heal or temper; the floor below the Crown always offers rest.</p>
    </aside>
  </main>`;
}

function enemyHtml(game, enemy) {
  const c = game.combat;
  const badge = intentBadge(enemy.intent, enemy);
  const dead = enemy.hp <= 0;
  const targetable = game.selected !== null && !dead;
  return `<div class="enemy${dead ? ' dead' : ''}${enemy.boss ? ' boss' : ''}${enemy.elite ? ' elite' : ''}${targetable ? ' targetable' : ''}${game.lastHit === enemy.uid ? ' hit' : ''}"
      ${targetable ? `data-action="target" data-arg="${enemy.uid}" role="button" tabindex="0"` : ''}
      title="${esc(enemy.name)} — ${esc(enemy.blurb)}">
    ${floatersFor(game, enemy.uid)}
    <div class="intent intent-${enemy.intent?.kind ?? 'none'}" title="Intent: ${esc(badge.label)}">
      <span class="intent-glyph">${badge.glyph}</span>${badge.text ? `<span class="intent-num">${badge.text}</span>` : ''}
    </div>
    <div class="enemy-art">${enemyArt(enemy.art, enemy.hue, enemy.boss)}</div>
    <div class="enemy-name">${enemy.elite ? '♜ ' : enemy.boss ? '♛ ' : ''}${esc(enemy.name)}${enemy.phase2 ? ' · II' : ''}</div>
    ${hpBar(enemy.hp, enemy.maxHp)}
    <div class="enemy-chips">
      ${enemy.block > 0 ? `<span class="chip block-chip" title="Block absorbs attack damage">◆ ${enemy.block}</span>` : ''}
      ${statusChips(enemy.status)}
    </div>
  </div>`;
}

function combatScreen(game) {
  const c = game.combat;
  const p = game.player;
  const incoming = game.livingEnemies().reduce((sum, e) =>
    sum + (e.intent?.kind === 'attack'
      ? Math.max(0, Math.floor(((e.intent.dmg + (e.status.strength ?? 0)) *
          ((e.status.weak ?? 0) > 0 ? 0.75 : 1)) * ((c.status.vulnerable ?? 0) > 0 ? 1.5 : 1))) * e.intent.hits
      : 0), 0);
  const orbs = Array.from({ length: Math.max(c.maxEnergy, c.energy) }, (_, i) =>
    `<span class="orb${i < c.energy ? ' lit' : ''}"></span>`).join('');
  const hand = c.hand.map((entry, i) => {
    const rot = (i - (c.hand.length - 1) / 2) * 4.5;
    const lift = Math.abs(i - (c.hand.length - 1) / 2) * 7;
    return cardHtml(entry, {
      action: 'card', arg: i, key: i + 1,
      selected: game.selected === i,
      playable: cardCost(entry) <= c.energy,
      style: `--rot:${rot}deg;--lift:${lift}px;z-index:${i + 1}`,
    });
  }).join('');
  const kindLabel = c.kind === 'boss' ? '♛ The Crown' : c.kind === 'elite' ? '♜ Elite' : '⚔ Battle';
  return `<main class="screen combat-screen">
    <section class="arena">
      <div class="hero-panel${game.lastHit === 'player' ? ' hit' : ''}">
        ${floatersFor(game, 'player')}
        <div class="hero-art">${heroArt()}</div>
        <div class="hero-name">Wren · Lantern-Keeper</div>
        ${hpBar(p.hp, p.maxHp)}
        <div class="enemy-chips">
          ${c.block > 0 ? `<span class="chip block-chip" title="Block absorbs attack damage this turn">◆ ${c.block} Block</span>` : ''}
          ${c.wardNext > 0 ? `<span class="chip good" title="Block arriving next turn">Ward ${c.wardNext}</span>` : ''}
          ${statusChips(c.status)}
        </div>
        <div class="hero-potions">${potionBar(game, true)}</div>
      </div>
      <div class="enemies">${c.enemies.map((e) => enemyHtml(game, e)).join('')}</div>
      <aside class="combat-side">
        <div class="combat-kind">${kindLabel} · Floor ${game.floor}</div>
        <div class="turn-label">Turn ${c.turn}</div>
        <div class="incoming${incoming > c.block ? ' danger' : ''}" title="Total telegraphed attack damage this turn, before your Block">
          Incoming ⚔ <b>${incoming}</b>${c.block ? ` · your ◆ ${c.block}` : ''}
        </div>
        <div class="combat-log">${game.log.map((line) => `<div>${esc(line)}</div>`).join('')}</div>
      </aside>
    </section>
    <section class="hand-zone">
      <div class="pile draw-pile" title="Draw pile — cards left to draw">
        <div class="pile-stack"></div><b>${c.drawPile.length}</b><small>DECK</small>
      </div>
      <div class="energy" title="Energy — refills to ${c.maxEnergy} each turn">
        <div class="orbs">${orbs}</div>
        <div class="energy-num">${c.energy}<span>/${c.maxEnergy}</span></div>
        <small>ENERGY</small>
      </div>
      <div class="hand">${hand || '<div class="hand-empty">No cards in hand — end the turn.</div>'}</div>
      <div class="hand-right">
        <button class="btn primary end-turn" data-action="end-turn" title="End turn (E or Space)">End Turn ▸</button>
        <div class="piles-mini">
          <span title="Discard pile">🗑 ${c.discard.length}</span>
          <span title="Exhausted cards (gone this combat)">✦ ${c.exhaust.length}</span>
        </div>
      </div>
    </section>
  </main>`;
}

function rewardScreen(game) {
  const r = game.reward;
  const extras = [
    `⬢ +${r.gold} gold`,
    r.relic ? `${RELICS[r.relic].icon} Relic: <b>${esc(RELICS[r.relic].name)}</b> — ${esc(RELICS[r.relic].text)}` : '',
    r.potion ? `${POTIONS[r.potion].icon} Potion: <b>${esc(POTIONS[r.potion].name)}</b>` : '',
  ].filter(Boolean).join('<span class="dot">·</span>');
  return `<main class="screen center-screen">
    <div class="panel reward-panel">
      <h2 class="screen-title">${r.kind === 'elite' ? '♜ Elite vanquished' : '⚔ Victory'} — choose a card</h2>
      <div class="reward-extras">${extras}</div>
      <div class="reward-cards">
        ${r.cards.map((entry, i) => cardHtml(entry, { action: 'reward', arg: i, big: true })).join('')}
      </div>
      <button class="btn" data-action="reward" data-arg="-1">Skip — keep the deck lean (${game.player.deck.length} cards)</button>
    </div>
  </main>`;
}

function shopScreen(game) {
  const shop = game.shop;
  const p = game.player;
  const cardTiles = shop.cards.map((item, i) => `
    <div class="shop-tile${item.sold ? ' sold' : ''}">
      ${cardHtml(item.entry, { small: true })}
      <button class="btn price-btn" data-action="buy-card" data-arg="${i}"
        ${item.sold || p.gold < item.price ? 'disabled' : ''}>
        ${item.sold ? 'Sold' : `⬢ ${item.price}`}</button>
    </div>`).join('');
  const relicTile = shop.relic ? `
    <div class="shop-tile wide${shop.relic.sold ? ' sold' : ''}">
      <div class="shop-relic" style="--hue:${RELICS[shop.relic.id].hue}">${RELICS[shop.relic.id].icon}</div>
      <b>${esc(RELICS[shop.relic.id].name)}</b>
      <p>${esc(RELICS[shop.relic.id].text)}</p>
      <button class="btn price-btn" data-action="buy-relic" ${shop.relic.sold || p.gold < shop.relic.price ? 'disabled' : ''}>
        ${shop.relic.sold ? 'Sold' : `⬢ ${shop.relic.price}`}</button>
    </div>` : '';
  return `<main class="screen center-screen">
    <div class="panel shop-panel">
      <h2 class="screen-title">⚖ The Tide-Market <span class="gold-note">⬢ ${p.gold} gold</span></h2>
      <p class="panel-sub">“Everything the water gave back, keeper. No refunds from the deep.”</p>
      <div class="shop-grid">
        ${cardTiles}
        ${relicTile}
        <div class="shop-tile wide${shop.potion.sold ? ' sold' : ''}">
          <div class="shop-relic" style="--hue:40">${POTIONS[shop.potion.id].icon}</div>
          <b>${esc(POTIONS[shop.potion.id].name)}</b><p>${esc(POTIONS[shop.potion.id].text)}</p>
          <button class="btn price-btn" data-action="buy-potion"
            ${shop.potion.sold || p.gold < shop.potion.price || p.potions.length >= MAX_POTIONS ? 'disabled' : ''}>
            ${shop.potion.sold ? 'Sold' : `⬢ ${shop.potion.price}`}</button>
        </div>
        <div class="shop-tile wide${shop.removed ? ' sold' : ''}">
          <div class="shop-relic" style="--hue:280">✂</div>
          <b>Forget a card</b><p>Remove one card from your deck (${p.deck.length}) forever.</p>
          <button class="btn price-btn" data-action="buy-remove" ${shop.removed || p.gold < shop.removePrice ? 'disabled' : ''}>
            ${shop.removed ? 'Done' : `⬢ ${shop.removePrice}`}</button>
        </div>
      </div>
      <button class="btn primary" data-action="leave">Climb on ▸</button>
    </div>
  </main>`;
}

function restScreen(game) {
  const p = game.player;
  const heal = Math.round(p.maxHp * 0.3 * (game.hasRelic('hearthstone') ? 1.5 : 1));
  return `<main class="screen center-screen">
    <div class="panel rest-panel">
      <div class="rest-fire">🔥</div>
      <h2 class="screen-title">☾ Keeper's Hearth</h2>
      <p class="panel-sub">Dry stone, warm coals, a kettle that remembers better centuries.
      HP ${p.hp} / ${p.maxHp}.</p>
      ${game.restDone ? '<p class="rest-done">The hearth dims. The stair waits.</p>' : `
      <div class="choice-row">
        <button class="choice-card" data-action="rest-heal">
          <span class="choice-icon">♥</span><b>Rest</b>
          <small>Heal ${heal} HP (30% of max${game.hasRelic('hearthstone') ? ', Hearthstone-boosted' : ''}).</small>
        </button>
        <button class="choice-card" data-action="rest-upgrade">
          <span class="choice-icon">⚒</span><b>Temper a card</b>
          <small>Upgrade one card in your deck to its stronger + form, forever.</small>
        </button>
      </div>`}
      <button class="btn ${game.restDone ? 'primary' : ''}" data-action="leave">Climb on ▸</button>
    </div>
  </main>`;
}

function eventScreen(game) {
  const { def, result } = game.event;
  return `<main class="screen center-screen">
    <div class="panel event-panel">
      <div class="event-icon">${def.icon}</div>
      <h2 class="screen-title">${esc(def.title)}</h2>
      <p class="event-body">${esc(def.body)}</p>
      ${result ? `<div class="event-result">${esc(result)}</div>
        <button class="btn primary" data-action="leave">Climb on ▸</button>`
      : `<div class="event-choices">${def.choices.map((choice, i) => `
          <button class="choice-card wide-choice" data-action="event" data-arg="${i}">
            <b>${esc(choice.label)}</b><small>${esc(choice.detail)}</small>
          </button>`).join('')}
        </div>`}
    </div>
  </main>`;
}

function endScreen(game, won) {
  const p = game.player;
  const s = game.stats;
  const rows = [
    ['Floors climbed', `${game.floor} / 10`],
    ['Battles won', s.battles], ['Elites felled', s.elites],
    ['Cards played', s.cardsPlayed], ['Deck size', p.deck.length],
    ['Relics', p.relics.length], ['Damage dealt', s.damageDealt],
    ['Damage taken', s.damageTaken], ['Gold earned', s.goldEarned],
    ['Turns fought', s.turns], ['Seed', game.seed],
  ].map(([k, v]) => `<div class="stat-row"><span>${k}</span><b>${v}</b></div>`).join('');
  return `<main class="screen center-screen">
    <div class="panel end-panel ${won ? 'won' : 'lost'}">
      <div class="end-icon">${won ? '☀' : '☾'}</div>
      <h2 class="end-title">${won ? 'THE LAMP IS LIT' : 'THE LIGHT GOES OUT'}</h2>
      <p class="panel-sub">${won
        ? 'The Cantor\'s song ends mid-note. Dawn spills over the water, and the drowned city breathes again. Wren hangs the lantern on the crown hook and, finally, rests.'
        : `On floor ${game.floor}, the water closes over the lantern. Somewhere below, a new keeper is already climbing. Seed ${game.seed} will replay this exact tower.`}</p>
      <div class="end-score">Score <b>${game.score(won)}</b></div>
      <div class="end-stats">${rows}</div>
      <div class="end-relics">${relicBar(game)}</div>
      <div class="choice-row">
        <button class="btn primary big-btn" data-action="restart">▶ Climb again (new seed)</button>
        <button class="btn big-btn" data-action="replay-seed">↺ Replay seed ${game.seed}</button>
      </div>
    </div>
  </main>`;
}

// ---- Overlays ---------------------------------------------------------------

function deckOverlay(game) {
  const mode = game.overlay;
  const title = mode === 'upgrade' ? '⚒ Choose a card to temper (+)'
    : mode === 'remove' ? '✂ Choose a card to forget forever'
    : `🂠 Your deck — ${game.player.deck.length} cards`;
  const sorted = game.player.deck.map((entry, i) => ({ entry, i }))
    .sort((a, b) => cardDef(a.entry).cost - cardDef(b.entry).cost ||
      cardName(a.entry).localeCompare(cardName(b.entry)));
  const cards = sorted.map(({ entry, i }) => {
    const actionable = mode === 'remove' || (mode === 'upgrade' && !entry.up);
    return cardHtml(entry, {
      small: true,
      action: actionable ? (mode === 'upgrade' ? 'upgrade-card' : 'remove-card') : null,
      arg: i, playable: mode === 'deck' ? true : actionable,
    });
  }).join('');
  return `<div class="overlay" data-action="overlay-bg">
    <div class="overlay-panel deck-panel">
      <h2 class="screen-title">${title}</h2>
      <div class="deck-grid">${cards}</div>
      <button class="btn" data-action="close-overlay">${mode === 'deck' ? 'Close (Esc)' : 'Cancel'}</button>
    </div>
  </div>`;
}

function helpOverlay() {
  return `<div class="overlay" data-action="overlay-bg">
    <div class="overlay-panel help-panel">
      <h2 class="screen-title">How to play Emberbound</h2>
      <div class="help-cols">
        <div><h3>The climb</h3><ul>
          <li>Pick a glowing room on the map. Reach the <b>Crown (floor 10)</b> and defeat the Drowned Cantor.</li>
          <li>⚔ Battle · ♜ Elite (relic) · ☾ Hearth (heal/temper) · ⚖ Market · ? Omen.</li>
          <li>HP, gold, deck and relics persist. Death ends the run.</li></ul>
        <h3>Combat</h3><ul>
          <li><b>⚡ Energy</b> refills each turn; unspent energy is lost.</li>
          <li>Click a card (or press <b>1–9</b>), then click a target if asked. <b>E / Space</b> ends the turn, <b>Esc</b> deselects.</li>
          <li>Unplayed cards are discarded; <b>Retain</b> cards stay, <b>Exhaust</b> cards leave the fight.</li>
          <li>When the draw pile empties, the discard shuffles back in.</li></ul></div>
        <div><h3>Reading the fight</h3><ul>
          <li>Intent badges telegraph next moves: <b>⚔</b> attack, <b>◆</b> guard, <b>▲</b> strength, <b>▽</b> curse, <b>♪</b> ritual, <b>✚</b> summon.</li>
          <li><b>Block ◆</b> absorbs attack damage, then resets next turn.</li>
          <li><b>Weak ▽</b> −25% attack · <b>Vulnerable ◎</b> +50% damage taken · <b>Burn ✦</b> damage each turn, fading.</li>
          <li><b>Strength ▲</b> adds to every hit; <b>Dexterity ◆</b> to every Block card. <b>Powers</b> last the whole fight.</li></ul>
        <h3>Building the deck</h3><ul>
          <li>Choose 1 of 3 cards after battles — or skip to stay lean.</li>
          <li>Temper cards at hearths; forget weak ones at markets.</li>
          <li>Potions (top bar) are free actions in combat. <b>D</b> deck · <b>M</b> mute.</li></ul></div>
      </div>
      <button class="btn primary" data-action="close-overlay">Back to the climb</button>
    </div>
  </div>`;
}

export function render(game, root) {
  let screen;
  switch (game.phase) {
    case 'title': screen = titleScreen(game); break;
    case 'map': screen = mapScreen(game); break;
    case 'combat': screen = combatScreen(game); break;
    case 'reward': screen = rewardScreen(game); break;
    case 'shop': screen = shopScreen(game); break;
    case 'rest': screen = restScreen(game); break;
    case 'event': screen = eventScreen(game); break;
    case 'victory': screen = endScreen(game, true); break;
    case 'defeat': screen = endScreen(game, false); break;
    default: screen = titleScreen(game);
  }
  const overlay = game.overlay === 'help' ? helpOverlay()
    : game.overlay ? deckOverlay(game) : '';
  root.innerHTML = `
    ${sceneArt(Math.max(1, game.floor))}
    <div class="vignette"></div>
    ${game.phase === 'title' ? '' : hud(game)}
    ${screen}
    ${game.phase !== 'title' && game.message
      ? `<div class="toast" role="status">${esc(game.message)}</div>` : ''}
    ${overlay}`;
  const status = document.getElementById('status');
  if (status) status.textContent = game.statusText();
}
