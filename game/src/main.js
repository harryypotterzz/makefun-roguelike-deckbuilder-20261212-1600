// Emberbound entry point: build the game from the URL seed, render, wire
// input, apply any ?shot= screenshot state, and expose a debug hook the
// playtest drives (window.__GAME__). Floating combat numbers expire here.

import { Game, autoplayRun } from './state.js';
import { seedFromUrl } from './random.js';
import { render } from './render.js';
import { bindInput } from './input.js';
import { applyShot } from './shots.js';

const root = document.getElementById('app');

// The stage is authored at 1280×720 and scaled to fit any window, so card
// text and intent badges stay legible instead of reflowing into mush.
function fit() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  root.style.transform = `translate(-50%, -50%) scale(${scale})`;
}
window.addEventListener('resize', fit);
fit();
const game = new Game(seedFromUrl());
game.onChange = () => render(game, root);

bindInput(game, root, {
  restart() {
    const seed = (Math.random() * 0xffffffff) >>> 0;
    history.replaceState(null, '', `?seed=${seed}`);
    game.seed = seed;
    game.startRun();
  },
  replaySeed() { game.startRun(); },
});

// Expire floating numbers so the arena never accumulates stale damage text.
setInterval(() => {
  const cutoff = Date.now() - 1400;
  const before = game.floaters.length;
  game.floaters = game.floaters.filter((f) => f.at > cutoff);
  if (game.floaters.length !== before && game.phase === 'combat') render(game, root);
}, 500);

const shot = new URLSearchParams(location.search).get('shot');
if (shot) applyShot(game, shot);
else render(game, root);

window.__GAME__ = { game, autoplayRun, version: '1.0.0' };
window.__ready = true;
