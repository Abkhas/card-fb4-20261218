// Entry point: canvas boot, screenshot staging, interactive loop and input wiring.
import { VIEW_W, VIEW_H } from './config.js';
import { createApp, renderApp, updateApp, handlePointerMove, handleClick, handleKey } from './app-state.js';
import { stageShot } from './shots.js';
import { drawDuelScreen } from './render-table.js';
import { drawCoverScreen } from './render-cover.js';
import { drawTitleScreen, drawDraftScreen, drawResultSplit } from './render-screens.js';
import { createAnimations, settleAnimations } from './animations.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const statusEl = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 1) || 1;

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function renderStaged(staged) {
  if (!staged) return;
  if (staged.screen === 'cover') {
    drawCoverScreen(ctx, staged.duel, { time: 0, hover: null, animations: staged.animations });
    setStatus(`Cover: Sable's Toll ${staged.duel.toll} due. Bell ${staged.duel.bell}.`);
  } else if (staged.screen === 'duel') {
    drawDuelScreen(ctx, staged.duel, { time: 0, hover: null, animations: staged.animations });
    setStatus(`Duel against ${staged.duel.rival.name}. Bell ${staged.duel.bell}. Score ${staged.duel.score}.`);
  } else if (staged.screen === 'title') {
    drawTitleScreen(ctx, staged.campaign, { time: 0, hover: null });
    setStatus(`BELLBOUND title and campaign. ${staged.campaign.wins} of 12 rivals cleared.`);
  } else if (staged.screen === 'draft') {
    drawDraftScreen(ctx, staged.draft, { time: 0, hover: null });
    setStatus('Reward draft: choose one of three Hours.');
  } else if (staged.screen === 'result-split') {
    drawResultSplit(ctx, staged.victoryState, staged.defeatState, {
      rewardCard: staged.rewardCard,
      contracts: staged.contracts,
      keyCards: staged.keyCards,
      threatLine: staged.threatLine,
    });
    setStatus('Victory and defeat screens side by side.');
  }
}

if (shot) {
  const staged = stageShot(shot);
  if (staged) {
    renderStaged(staged);
    window.__BELLBOUND_SHOT = shot;
    window.__BELLBOUND_READY = true;
  } else {
    setStatus(`Unknown shot: ${shot}`);
  }
} else {
  const app = createApp({ seed });
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    updateApp(app, dt);
    renderApp(ctx, app);
    window.__BELLBOUND_APP = app;
    window.__BELLBOUND_READY = true;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__BELLBOUND_APP = app;

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
      y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
    };
  }
  canvas.addEventListener('pointermove', (event) => {
    const { x, y } = toCanvas(event);
    handlePointerMove(app, x, y);
  });
  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    const { x, y } = toCanvas(event);
    handleClick(app, x, y);
  });
  window.addEventListener('keydown', (event) => {
    if ([' ', 'Enter', 'Escape', 'ArrowLeft', 'ArrowRight'].includes(event.key)) event.preventDefault();
    handleKey(app, event.key);
  });
}
