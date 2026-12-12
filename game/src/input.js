// Input: one delegated click handler for every data-action in the rendered
// markup, plus keyboard shortcuts. Keeping input this thin means the
// playtest's real clicks and keys exercise exactly what a player does.

import { wakeAudio, setMuted, muted, sfx } from './audio.js';

export function bindInput(game, root, hooks) {
  root.addEventListener('pointerdown', () => wakeAudio());
  root.addEventListener('click', (event) => {
    const el = event.target.closest('[data-action]');
    if (!el || el.disabled) return;
    const action = el.dataset.action;
    const arg = el.dataset.arg;
    if (action === 'overlay-bg' && event.target !== el) return;
    switch (action) {
      case 'start': game.startRun(); break;
      case 'restart': hooks.restart(); break;
      case 'replay-seed': hooks.replaySeed(); break;
      case 'node': game.enterNode(arg); break;
      case 'card': game.chooseCard(Number(arg)); break;
      case 'target':
        if (game.selected !== null) game.playCard(game.selected, Number(arg));
        break;
      case 'end-turn': game.endTurn(); break;
      case 'potion': game.usePotion(Number(arg)); break;
      case 'reward': game.pickReward(Number(arg)); break;
      case 'buy-card': game.buyShop('card', Number(arg)); break;
      case 'buy-relic': game.buyShop('relic'); break;
      case 'buy-potion': game.buyShop('potion'); break;
      case 'buy-remove': game.buyShop('remove'); break;
      case 'remove-card': game.removeCardAt(Number(arg)); break;
      case 'rest-heal': game.restHeal(); break;
      case 'rest-upgrade': game.restUpgradeChoice(); break;
      case 'upgrade-card': game.upgradeCardAt(Number(arg)); break;
      case 'event': game.chooseEvent(Number(arg)); break;
      case 'leave': game.backToMap('Choose the next room.'); break;
      case 'deck': game.overlay = 'deck'; sfx.click(); game.changed(); break;
      case 'help': game.overlay = 'help'; sfx.click(); game.changed(); break;
      case 'close-overlay': case 'overlay-bg':
        game.overlay = null; game.changed(); break;
      case 'mute': setMuted(!muted); game.changed(); break;
      default: break;
    }
  });

  window.addEventListener('keydown', (event) => {
    wakeAudio();
    const key = event.key.toLowerCase();
    if (key === 'm') { setMuted(!muted); game.changed(); return; }
    if (event.key === 'Escape') {
      if (game.overlay) { game.overlay = null; game.changed(); }
      else if (game.selected !== null) { game.selected = null; game.changed(); }
      return;
    }
    if (game.phase === 'title' && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault(); game.startRun(); return;
    }
    if ((game.phase === 'victory' || game.phase === 'defeat') && event.key === 'Enter') {
      hooks.restart(); return;
    }
    if (key === 'd' && game.phase !== 'title') {
      game.overlay = game.overlay === 'deck' ? null : 'deck';
      game.changed(); return;
    }
    if (game.phase !== 'combat' || game.overlay) return;
    if (/^[1-9]$/.test(event.key)) {
      const index = Number(event.key) - 1;
      if (game.combat?.hand[index]) game.chooseCard(index);
    } else if (key === 'e' || event.key === ' ') {
      event.preventDefault();
      game.endTurn();
    }
  });
}
