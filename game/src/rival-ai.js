// Rival turn resolution: THEN strike, one Hour played, overburn and the rival's Bell ring.
import { RULES } from './config.js';
import { applyDamage } from './chain-rules.js';
import { isRingWindow } from './clock.js';

function drawRivalCard(state) {
  const rival = state.rival;
  if (rival.deck.length === 0) {
    if (rival.discard.length === 0) return null;
    rival.deck = rival.discard.splice(0).reverse();
  }
  const card = rival.deck.pop() || null;
  if (card) {
    rival.played.push(card);
    if (rival.played.length > 4) rival.discard.push(rival.played.shift());
  }
  return card;
}

export function rivalRing(state) {
  const events = [];
  const bellBefore = state.bell;
  const hit = applyDamage(state.player, RULES.ringDamage);
  state.stats.damageTaken += hit.hpLoss;
  state.stats.wardAbsorbed += hit.absorbed;
  state.rival.handCount = Math.min(6, state.rival.handCount + RULES.ringDraw);
  state.bell = RULES.bellReset;
  state.stats.rivalRings += 1;
  events.push({ type: 'rival-ring', bellBefore, damage: hit.hpLoss, absorbed: hit.absorbed });
  if (state.player.hp <= 0) events.push({ type: 'defeat' });
  return events;
}

export function rivalOverburn(state) {
  const events = [];
  state.rival.hp = Math.max(0, state.rival.hp - RULES.overburnDamage);
  state.stats.rivalOverburns += 1;
  state.bell = RULES.bellReset;
  events.push({ type: 'rival-overburn', damage: RULES.overburnDamage });
  if (state.rival.hp <= 0) events.push({ type: 'victory' });
  return events;
}

export function resolveRivalThen(state) {
  const events = [];
  const then = state.intent.then;
  const hit = applyDamage(state.player, then);
  state.stats.damageTaken += hit.hpLoss;
  state.stats.wardAbsorbed += hit.absorbed;
  state.player.ward = 0;
  events.push({ type: 'rival-then', damage: hit.hpLoss, absorbed: hit.absorbed, raw: then });
  if (state.player.hp <= 0) events.push({ type: 'defeat' });
  return events;
}

export function resolveRivalTurn(state) {
  const events = [];
  state.rival.ward = 0;
  if (isRingWindow(state.bell)) {
    events.push(...rivalRing(state));
    if (state.player.hp <= 0) return { events, outcome: 'defeat' };
    return { events, outcome: null };
  }
  const card = drawRivalCard(state);
  state.rival.handCount = Math.min(6, Math.max(0, state.rival.handCount - 1) + 1);
  state.bell -= 1;
  events.push({ type: 'rival-toll', card: card ? { id: card.id, name: card.name } : null, bell: state.bell });
  if (state.bell <= 0) {
    events.push(...rivalOverburn(state));
    if (state.rival.hp <= 0) return { events, outcome: 'victory' };
  }
  if (isRingWindow(state.bell)) {
    events.push(...rivalRing(state));
    if (state.player.hp <= 0) return { events, outcome: 'defeat' };
  }
  return { events, outcome: null };
}
