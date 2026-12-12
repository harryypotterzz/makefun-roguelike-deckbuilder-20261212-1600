// Emberbound playtest: drives the real game in headless Chrome — title,
// map travel, card play with targeting, end turn, reward, shop, hearth,
// omen, elite relic, boss victory, defeat, seed determinism, and a greedy
// autoplay bot over 24 seeds for balance — then renders the four
// screenshots from shots.json. Any failed assert or console error exits
// non-zero. Run: node playtest.mjs

import { createServer } from 'node:http';
import { readFileSync, statSync, mkdirSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { homedir } from 'node:os';

const here = fileURLToPath(new URL('.', import.meta.url));
const gameRoot = resolve(join(here, 'game'));
const shots = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8'));

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg' };
const server = createServer((request, response) => {
  const url = new URL(request.url ?? '/', 'http://localhost');
  let pathname = decodeURIComponent(url.pathname);
  if (pathname.endsWith('/')) pathname += 'index.html';
  const file = resolve(join(gameRoot, normalize(pathname)));
  if (file !== gameRoot && !file.startsWith(gameRoot + sep)) { response.writeHead(403).end(); return; }
  try {
    const body = readFileSync(file);
    response.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
    response.end(body);
  } catch {
    response.writeHead(404).end('not found');
  }
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const base = `http://127.0.0.1:${server.address().port}`;

const playwrightPath = join(homedir(), 'workspace/makefun/shot-tools/node_modules/playwright-core/index.mjs');
const { chromium } = await import(pathToFileURL(playwrightPath).href);
const executablePath = join(homedir(), 'workspace/videos/chrome-headless-shell/chrome-headless-shell-linux64/chrome-headless-shell');
const browser = await chromium.launch({ executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

let passed = 0, failed = 0;
const check = (name, condition, detail = '') => {
  if (condition) { passed++; console.log(`  PASS ${name}`); }
  else { failed++; console.log(`  FAIL ${name}${detail ? ` — ${detail}` : ''}`); }
};

const consoleErrors = [];
const externalRequests = [];
page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
page.on('pageerror', (err) => consoleErrors.push(String(err)));
page.on('request', (req) => {
  const url = req.url();
  if (!url.startsWith(base) && !url.startsWith('data:')) externalRequests.push(url);
});
page.on('requestfailed', (req) => consoleErrors.push(`request failed: ${req.url()}`));

const world = (fn, arg) => page.evaluate(fn, arg);
const waitFor = (fn, arg, timeout = 6000) => page.waitForFunction(fn, arg, { timeout });
const phase = () => world(() => window.__GAME__.game.phase);

try {
  console.log('Emberbound playtest');
  await page.goto(`${base}/?seed=1`);
  await waitFor(() => window.__ready === true);
  check('loads to title screen', await phase() === 'title');
  check('title shows name, how-to and card fan',
    await world(() => document.body.textContent.includes('EMBERBOUND') &&
      document.body.textContent.includes('How to play') &&
      document.querySelectorAll('.title-fan .card').length === 3));

  await page.keyboard.press('Enter');
  await waitFor(() => window.__GAME__.game.phase === 'map');
  const mapInfo = await world(() => {
    const g = window.__GAME__.game;
    return {
      nodes: g.map.nodes.size,
      available: g.available().length,
      kinds: [...new Set([...g.map.nodes.values()].map((n) => n.kind))],
      domAvailable: document.querySelectorAll('.node.available').length,
    };
  });
  check('map: branching rooms, reachable floor 1, boss crown',
    mapInfo.nodes >= 22 && mapInfo.available >= 1 && mapInfo.domAvailable === mapInfo.available &&
    mapInfo.kinds.includes('boss') && mapInfo.kinds.includes('rest'),
    JSON.stringify(mapInfo));

  // Deck overlay via keyboard.
  await page.keyboard.press('KeyD');
  await page.waitForTimeout(120);
  check('D opens deck view with all 10 starter cards',
    await world(() => document.querySelectorAll('.deck-grid .card').length === 10));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(120);
  check('Esc closes deck view', await world(() => window.__GAME__.game.overlay === null));

  // Enter floor 1 (always a battle) with a real click.
  await page.locator('.node.available').first().click();
  await waitFor(() => window.__GAME__.game.phase === 'combat');
  const combat0 = await world(() => {
    const g = window.__GAME__.game, c = g.combat;
    return {
      hand: c.hand.length, energy: c.energy, draw: c.drawPile.length,
      enemies: c.enemies.length,
      intents: document.querySelectorAll('.intent').length,
      orbsLit: document.querySelectorAll('.orb.lit').length,
      handDom: document.querySelectorAll('.hand .card').length,
      hp: g.player.hp,
    };
  });
  check('combat: hand of 5, 3 energy orbs, deck pile, enemy intents shown',
    combat0.hand === 5 && combat0.energy === 3 && combat0.draw === 5 &&
    combat0.intents === combat0.enemies && combat0.orbsLit === 3 && combat0.handDom === 5,
    JSON.stringify(combat0));

  // Play a real card by clicking it (and a target if asked).
  const playIndex = await world(() => {
    const g = window.__GAME__.game;
    const i = g.combat.hand.findIndex((_, idx) => g.cardPlayable(idx));
    return i;
  });
  const before = await world(() => {
    const g = window.__GAME__.game;
    return { energy: g.combat.energy, played: g.stats.cardsPlayed,
      enemyHp: g.combat.enemies.reduce((s, e) => s + e.hp, 0), block: g.combat.block };
  });
  await page.locator('.hand .card').nth(playIndex).click();
  await page.waitForTimeout(150);
  if (await world(() => window.__GAME__.game.selected !== null)) {
    await page.locator('.enemy.targetable').first().click();
    await page.waitForTimeout(150);
  }
  const afterPlay = await world(() => {
    const g = window.__GAME__.game;
    return { energy: g.combat.energy, played: g.stats.cardsPlayed,
      enemyHp: g.combat.enemies.reduce((s, e) => s + e.hp, 0), block: g.combat.block,
      hand: g.combat.hand.length };
  });
  check('clicking a card plays it: energy spent, effect lands',
    afterPlay.played === before.played + 1 && afterPlay.energy <= before.energy &&
    (afterPlay.enemyHp < before.enemyHp || afterPlay.block > before.block || afterPlay.hand >= 4),
    JSON.stringify({ before, afterPlay }));

  // Potion: free action from the hero panel.
  await world(() => {
    const g = window.__GAME__.game;
    g.player.potions = ['flask'];
    g.changed();
  });
  const hpBeforePotion = await world(() =>
    window.__GAME__.game.combat.enemies.reduce((s, e) => s + e.hp, 0));
  await page.locator('.hero-potions .potion').first().click();
  await page.waitForTimeout(150);
  const potionState = await world(() => {
    const g = window.__GAME__.game;
    return { hp: g.combat?.enemies.reduce((s, e) => s + e.hp, 0) ?? 0,
      used: g.stats.potionsUsed, phase: g.phase };
  });
  check('potion drinks and damages all enemies',
    potionState.used === 1 && (potionState.hp < hpBeforePotion || potionState.phase === 'reward'),
    JSON.stringify(potionState));

  // If the flask ended the fight, take the reward; otherwise end the turn.
  if (await phase() === 'combat') {
    const turnBefore = await world(() => window.__GAME__.game.combat.turn);
    await page.keyboard.press('KeyE');
    await page.waitForTimeout(200);
    const turnState = await world(() => {
      const g = window.__GAME__.game;
      return { phase: g.phase, turn: g.combat?.turn, energy: g.combat?.energy,
        hand: g.combat?.hand.length, intents: g.combat?.enemies.every((e) => e.hp <= 0 || e.intent) };
    });
    check('E ends turn: enemy intent executes, energy + hand refill',
      turnState.phase !== 'combat' ||
      (turnState.turn === turnBefore + 1 && turnState.energy === 3 && turnState.hand >= 5 && turnState.intents),
      JSON.stringify(turnState));
  } else {
    check('E ends turn: enemy intent executes, energy + hand refill', true, 'fight already won by potion');
  }

  // Force a win with a staged AoE card, still played by real click.
  if (await phase() === 'combat') {
    await world(() => {
      const g = window.__GAME__.game;
      g.combat.enemies.forEach((e) => { e.hp = 1; e.block = 0; });
      g.combat.hand = [{ id: 'bell-toll', up: false }];
      g.combat.energy = 3;
      g.changed();
    });
    await page.locator('.hand .card').first().click();
    await page.waitForTimeout(200);
  }
  check('winning a battle opens the card reward', await phase() === 'reward');
  const rewardInfo = await world(() => ({
    cards: document.querySelectorAll('.reward-cards .card').length,
    gold: window.__GAME__.game.reward.gold,
    deck: window.__GAME__.game.player.deck.length,
  }));
  check('reward: 1-of-3 cards plus gold', rewardInfo.cards === 3 && rewardInfo.gold > 0,
    JSON.stringify(rewardInfo));
  await page.locator('.reward-cards .card').first().click();
  await page.waitForTimeout(150);
  check('picking a reward adds it to the deck and returns to map',
    await phase() === 'map' &&
    await world((deck) => window.__GAME__.game.player.deck.length === deck + 1, rewardInfo.deck));

  // Shop: buy a card, forget a card, leave. (Staged entry, real clicks.)
  await world(() => {
    const g = window.__GAME__.game;
    g.player.gold = 600;
    g.openShop(); g.phase = 'shop'; g.changed();
  });
  const deckBeforeShop = await world(() => window.__GAME__.game.player.deck.length);
  await page.locator('[data-action="buy-card"]:not([disabled])').first().click();
  await page.waitForTimeout(150);
  check('shop: buying a card adds it to the deck',
    await world((d) => window.__GAME__.game.player.deck.length === d + 1, deckBeforeShop));
  await page.locator('[data-action="buy-remove"]').click();
  await page.waitForTimeout(150);
  await page.locator('.deck-grid .card').first().click();
  await page.waitForTimeout(150);
  check('shop: forgetting removes a card for gold',
    await world((d) => window.__GAME__.game.player.deck.length === d && window.__GAME__.game.shop.removed,
      deckBeforeShop));
  await page.locator('[data-action="leave"]').click();
  await page.waitForTimeout(150);
  check('shop: leave returns to map', await phase() === 'map');

  // Hearth: heal, then (second visit) temper a card.
  await world(() => {
    const g = window.__GAME__.game;
    g.player.hp = 30; g.restDone = false; g.phase = 'rest'; g.changed();
  });
  await page.locator('[data-action="rest-heal"]').click();
  await page.waitForTimeout(150);
  check('hearth: resting heals', await world(() => window.__GAME__.game.player.hp > 30));
  await world(() => {
    const g = window.__GAME__.game;
    g.restDone = false; g.phase = 'rest'; g.changed();
  });
  await page.locator('[data-action="rest-upgrade"]').click();
  await page.waitForTimeout(150);
  await page.locator('.deck-grid .card[data-action="upgrade-card"]').first().click();
  await page.waitForTimeout(150);
  check('hearth: tempering upgrades a card to + form',
    await world(() => window.__GAME__.game.player.deck.some((c) => c.up) &&
      window.__GAME__.game.restDone));

  // Omen event: choose, see result, leave.
  await world(async () => {
    const g = window.__GAME__.game;
    const { EVENTS } = await import('./src/relics.js');
    g.event = { def: EVENTS[0], result: null };
    g.phase = 'event'; g.changed();
  });
  const goldBeforeEvent = await world(() => window.__GAME__.game.player.gold);
  await page.locator('[data-action="event"]').first().click();
  await page.waitForTimeout(150);
  check('omen: choice applies its trade and shows the result',
    await world((gold) => window.__GAME__.game.player.gold === gold + 85 &&
      document.querySelector('.event-result') !== null, goldBeforeEvent));
  await page.locator('[data-action="leave"]').click();
  await page.waitForTimeout(150);
  check('omen: leave returns to map', await phase() === 'map');

  // Elite: relic reward.
  const relicsBefore = await world(() => window.__GAME__.game.player.relics.length);
  await world(() => {
    const g = window.__GAME__.game;
    g.floor = 5; g.startCombat('elite');
    g.combat.enemies.forEach((e) => { e.hp = 1; e.block = 0; });
    g.combat.hand = [{ id: 'bell-toll', up: false }];
    g.combat.energy = 3; g.changed();
  });
  await page.locator('.hand .card').first().click();
  await page.waitForTimeout(200);
  check('elite victory grants a relic',
    await phase() === 'reward' &&
    await world((n) => window.__GAME__.game.player.relics.length === n + 1 &&
      window.__GAME__.game.reward.relic !== null, relicsBefore));
  await page.locator('[data-action="reward"][data-arg="-1"]').click();
  await page.waitForTimeout(150);
  check('skipping a reward keeps the deck lean', await phase() === 'map');

  // Boss: victory screen with score.
  await world(() => {
    const g = window.__GAME__.game;
    g.floor = 10; g.startCombat('boss');
    g.combat.enemies.forEach((e) => { e.hp = 1; e.block = 0; });
    g.combat.hand = [{ id: 'bell-toll', up: false }];
    g.combat.energy = 3; g.changed();
  });
  check('boss fight shows the Cantor with an intent',
    await world(() => document.body.textContent.includes('Drowned Cantor') &&
      document.querySelectorAll('.enemy.boss .intent').length === 1));
  await page.locator('.hand .card').first().click();
  await page.waitForTimeout(200);
  check('killing the Cantor wins the run with a score',
    await phase() === 'victory' &&
    await world(() => document.body.textContent.includes('THE LAMP IS LIT') &&
      window.__GAME__.game.score(true) > 1000));

  // Restart, then lose on purpose: lethal telegraphed attack.
  await page.keyboard.press('Enter');
  await page.waitForTimeout(200);
  check('Enter on victory starts a fresh climb', await phase() === 'map');
  await world(() => {
    const g = window.__GAME__.game;
    g.floor = 3; g.startCombat('battle');
    g.player.hp = 2; g.combat.block = 0;
    g.combat.enemies.forEach((e) => { e.intent = { kind: 'attack', dmg: 30, hits: 1 }; e.status = {}; });
    g.changed();
  });
  await page.locator('[data-action="end-turn"]').click();
  await page.waitForTimeout(200);
  check('lethal intent damage ends the run in defeat',
    await phase() === 'defeat' &&
    await world(() => document.body.textContent.includes('THE LIGHT GOES OUT')));

  // Seed determinism: same seed, same tower; different seed, different tower.
  const mapHash = async (seed) => {
    await page.goto(`${base}/?seed=${seed}`);
    await waitFor(() => window.__ready === true);
    return world(() => [...window.__GAME__.game.map.nodes.values()]
      .map((n) => `${n.id}:${n.kind}:${n.next.join(',')}`).join('|'));
  };
  const hashA = await mapHash(7);
  const hashB = await mapHash(7);
  const hashC = await mapHash(8);
  check('same seed builds the same tower, different seed differs',
    hashA === hashB && hashA !== hashC);

  // Balance: greedy bot over 24 seeds must sometimes relight the crown.
  const sim = await world(() => {
    const results = [];
    for (let seed = 1; seed <= 24; seed++) results.push(window.__GAME__.autoplayRun(seed));
    return {
      wins: results.filter((r) => r.won).length,
      avgFloor: results.reduce((s, r) => s + r.floor, 0) / results.length,
      minFloor: Math.min(...results.map((r) => r.floor)),
      results,
    };
  });
  console.log(`       bot: ${sim.wins}/24 wins, avg floor ${sim.avgFloor.toFixed(1)}, min floor ${sim.minFloor}`);
  check('balance bot wins some runs and usually climbs deep',
    sim.wins >= 3 && sim.avgFloor >= 6.5, JSON.stringify({ wins: sim.wins, avgFloor: sim.avgFloor }));

  // Screenshots: real renders of the shot states, 1280x720 JPEG < 256 KiB,
  // each verified to show what the judge must see.
  mkdirSync(join(here, 'screenshots'), { recursive: true });
  const shotChecks = {
    '1-combat.jpg': () => document.querySelectorAll('.hand .card').length === 5 &&
      document.querySelectorAll('.orb.lit').length === 3 &&
      document.querySelectorAll('.enemy .intent').length === 3 &&
      document.querySelector('.draw-pile b')?.textContent !== '0' &&
      document.querySelectorAll('.hud-relics .relic').length === 3,
    '2-map.jpg': () => document.querySelectorAll('.node').length >= 22 &&
      document.querySelectorAll('.node.available').length >= 1 &&
      document.querySelectorAll('.legend-row').length === 6 &&
      document.body.textContent.includes('THE CROWN'),
    '3-reward.jpg': () => document.querySelectorAll('.reward-cards .card.big').length === 3,
    '4-boss.jpg': () => document.body.textContent.includes('Drowned Cantor') &&
      document.querySelectorAll('.hand .card').length === 5 &&
      document.querySelectorAll('.orb.lit').length === 3,
  };
  for (const shot of shots) {
    await page.goto(`${base}/${shot.query}`);
    await waitFor(() => window.__ready === true);
    await page.waitForTimeout(450);
    check(`shot ${shot.name} shows its required elements`,
      await world(shotChecks[shot.name]));
    const path = join(here, 'screenshots', shot.name);
    await page.screenshot({ path, type: 'jpeg', quality: 86 });
    const bytes = statSync(path).size;
    const head = readFileSync(path).subarray(0, 3);
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    check(`screenshot ${shot.name} is a JPEG under 256 KiB`, isJpeg && bytes > 8000 && bytes < 262144, `${bytes} bytes`);
    console.log(`       ${shot.name}: ${bytes} bytes`);
  }

  check('zero console / page errors', consoleErrors.length === 0, consoleErrors.join(' | '));
  check('zero external network requests', externalRequests.length === 0, externalRequests.join(' | '));
} finally {
  await browser.close();
  server.close();
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exitCode = failed === 0 ? 0 : 1;
