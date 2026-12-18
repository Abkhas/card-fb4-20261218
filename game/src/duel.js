// Duel state machine: draw, select, flip, play, relics, Bell ring, end turn, win/loss.
import { RULES } from './config.js';
import { createRng, shuffle } from './random.js';
import { CARDS, STARTER_DECK_IDS, buildDeckFromIds, instantiateCard, liveEnd, deadEnd } from './cards.js';
import { RIVALS } from './rivals.js';
import { RELIC_BY_ID, emptyMods } from './relics.js';
import { intentFor } from './intent.js';
import { isRingWindow, tollOverburns } from './clock.js';
import { chainPreview, previewNextPlay, applyDamage } from './chain-rules.js';
import { resolveRivalThen, resolveRivalTurn } from './rival-ai.js';
import { defaultTollSplit, payToll, refuseToll } from './toll.js';

export { payToll, refuseToll };

function buildRivalDeck(rivalIndex, rng) {
  const start = (rivalIndex * 11 + 5) % CARDS.length;
  const cards = Array.from({ length: 12 }, (_, offset) => {
    const def = CARDS[(start + offset * 7) % CARDS.length];
    return instantiateCard(def, 'day', `rival-${rivalIndex}-${offset}`);
  });
  return shuffle(cards, rng);
}

export function drawCards(state, count) {
  const drawn = [];
  for (let i = 0; i < count; i += 1) {
    if (state.deck.length === 0) {
      if (state.discard.length === 0) break;
      state.deck = shuffle(state.discard.splice(0), state.rng);
    }
    const card = state.deck.pop();
    if (!card) break;
    if (state.hand.length < RULES.maxHand) {
      state.hand.push(card);
      drawn.push(card);
    } else {
      state.discard.push(card);
    }
  }
  return drawn;
}

function beginTurn(state, first) {
  if (!first) state.turn += 1;
  state.phase = 'player';
  state.energy = state.maxEnergy;
  state.chain = [];
  state.chainTotal = 0;
  state.chainBait = null;
  state.chainTwins = 0;
  state.baitPending = true;
  state.baitTriggered = false;
  state.ringedThisTurn = false;
  state.toolsUsed = {};
  state.flipsThisTurn = 0;
  if (!first && state.player.mend > 0) {
    const mendHeal = Math.min(state.player.maxHp - state.player.hp, state.player.mend);
    if (mendHeal > 0) {
      state.player.hp += mendHeal;
      state.player.mend -= mendHeal;
      state.stats.mendHealed += mendHeal;
    }
  }
  state.player.ward = first ? (state.mods.startingWard || 0) : 0;
  state.selectedUid = null;
  state.lastArithmetic = null;
  state.lastPlay = null;
  state.lastRing = null;
  state.intent = intentFor(state.rivalDef, state.turn, state.tollNextBonus);
  state.stats.turns = state.turn;
  const drawn = drawCards(state, RULES.drawPerTurn);
  state.lastEvents = [{ type: 'turn-start', turn: state.turn, drawn: drawn.map((card) => card.name) }];
}

export function createDuel({ rivalIndex = 0, deckIds = STARTER_DECK_IDS, seed = 1, mods = null } = {}) {
  const rivalDef = RIVALS[rivalIndex % RIVALS.length];
  const rng = createRng((Number(seed) >>> 0) + rivalIndex * 7919 + 17);
  const deck = shuffle(buildDeckFromIds(deckIds), rng);
  const mergedMods = { ...emptyMods(), ...(mods || {}) };
  const maxHp = RULES.playerMaxHp + (mergedMods.maxHp || 0);
  const maxEnergy = RULES.maxEnergy + (mergedMods.maxEnergy || 0);
  const state = {
    rivalIndex,
    rivalDef,
    rival: {
      ...rivalDef,
      hp: rivalDef.hp,
      maxHp: rivalDef.hp,
      ward: 0,
      handCount: 4,
      deck: buildRivalDeck(rivalIndex, rng),
      discard: [],
      played: [],
    },
    player: {
      hp: maxHp,
      maxHp,
      ward: mergedMods.startingWard || 0,
      mend: 0,
    },
    deck,
    hand: [],
    discard: [],
    chain: [],
    chainTotal: 0,
    chainBait: null,
    chainTwins: 0,
    bell: RULES.bellStart,
    turn: 1,
    phase: 'player',
    winner: null,
    grade: null,
    finalScore: 0,
    reward: 0,
    energy: maxEnergy,
    maxEnergy,
    toll: 0,
    tollDue: false,
    tollRefusals: 0,
    tollPaid: 0,
    tollNextBonus: 0,
    tollSplit: null,
    lastToll: null,
    selectedUid: null,
    intent: null,
    baitPending: true,
    baitTriggered: false,
    ringedThisTurn: false,
    toolsUsed: {},
    flipsThisTurn: 0,
    lastArithmetic: null,
    lastPlay: null,
    lastRing: null,
    lastEvents: [],
    mods: mergedMods,
    score: mergedMods.startScore || 0,
    rng,
    stats: {
      damageDealt: 0,
      damageTaken: 0,
      rings: 0,
      lowRings: 0,
      lowestRing: 99,
      chains: 0,
      bestChain: 0,
      twins: 0,
      flips: 0,
      overburns: 0,
      wardAbsorbed: 0,
      cardsPlayed: 0,
      turns: 1,
      baitsTriggered: 0,
      rivalRings: 0,
      rivalOverburns: 0,
      tollsPaid: 0,
      tollsRefused: 0,
      tollPaidTotal: 0,
      tollRefusedTotal: 0,
      mendHealed: 0,
    },
  };
  drawCards(state, RULES.openingHand);
  beginTurn(state, true);
  return state;
}

export function finishDuel(state, winner) {
  state.phase = winner === 'player' ? 'victory' : 'defeat';
  state.winner = winner;
  state.selectedUid = null;
  state.toll = 0;
  state.tollDue = false;
  state.tollSplit = null;
  state.stats.turns = state.turn;
  if (winner === 'player') {
    const ratio = state.player.hp / state.player.maxHp;
    state.grade = ratio >= 0.7 && state.stats.overburns === 0 ? 'S' : ratio >= 0.4 ? 'A' : 'B';
    state.reward = 100 + state.player.hp * 2 + state.stats.rings * 10;
    state.finalScore = state.score + state.reward;
  } else {
    const rivalRatio = state.rival.hp / state.rival.maxHp;
    state.grade = state.stats.damageDealt >= state.rival.maxHp * 0.5 || state.turn >= 4 || rivalRatio <= 0.5 ? 'C' : 'D';
    state.reward = 0;
    state.finalScore = Math.floor(state.score * 0.2);
  }
  return state;
}

export function selectCard(state, uid) {
  if (state.phase !== 'player') return null;
  state.selectedUid = state.selectedUid === uid ? null : uid;
  return state.selectedUid;
}

export function flipHandCard(state, uid) {
  if (state.phase !== 'player') return { ok: false, error: 'not player turn' };
  if (state.tollDue) return { ok: false, error: 'resolve the Toll first' };
  if (state.toolsUsed.flip) return { ok: false, error: 'flip already used this turn' };
  if (state.energy < RULES.flipCost) return { ok: false, error: 'not enough energy' };
  const card = state.hand.find((item) => item.uid === uid);
  if (!card) return { ok: false, error: 'card not in hand' };
  state.energy -= RULES.flipCost;
  const from = card.live;
  card.live = card.live === 'dusk' ? 'day' : 'dusk';
  state.toolsUsed.flip = true;
  state.flipsThisTurn += 1;
  state.stats.flips += 1;
  return { ok: true, action: 'flip', card, from, to: card.live, cost: RULES.flipCost };
}

export function ringBell(state) {
  if (state.phase !== 'player') return { ok: false, error: 'not player turn' };
  if (state.tollDue) return { ok: false, error: 'resolve the Toll first' };
  if (!isRingWindow(state.bell)) return { ok: false, error: 'Bell is not in the ring window' };
  if (state.energy < RULES.ringCost) return { ok: false, error: 'not enough energy' };
  if (state.ringedThisTurn || state.toolsUsed.ring) return { ok: false, error: 'already rang this turn' };
  const bellBefore = state.bell;
  state.energy -= RULES.ringCost;
  state.ringedThisTurn = true;
  state.toolsUsed.ring = true;
  const steal = state.chainTotal + (state.mods.ringDamage || 0);
  const hit = applyDamage(state.rival, steal, { pierce: RULES.ringPiercesWard });
  state.stats.damageDealt += hit.hpLoss;
  state.score += hit.hpLoss + 5;
  state.stats.rings += 1;
  state.stats.lowestRing = Math.min(state.stats.lowestRing, bellBefore);
  if (bellBefore <= 2) state.stats.lowRings += 1;
  const drawn = drawCards(state, RULES.ringDraw + (state.mods.ringDraw || 0));
  const heal = Math.min(state.player.maxHp - state.player.hp, state.mods.ringHeal || 0);
  if (heal > 0) state.player.hp += heal;
  state.bell = RULES.bellReset;
  state.toll += 1;
  state.tollDue = true;
  state.tollSplit = defaultTollSplit(state);
  state.lastRing = { bellBefore, damage: hit.hpLoss, absorbed: hit.absorbed, drawn: drawn.length, heal, raw: steal, tollAfter: state.toll };
  if (state.rival.hp <= 0) {
    finishDuel(state, 'player');
    state.lastRing.tollAfter = 0;
    return { ok: true, action: 'ring', victory: true, ...state.lastRing };
  }
  return { ok: true, action: 'ring', victory: false, ...state.lastRing };
}

export function useRelic(state, relicId) {
  const relic = RELIC_BY_ID[relicId];
  if (!relic || !relic.action) return { ok: false, error: 'not an active relic' };
  if (state.phase !== 'player') return { ok: false, error: 'not player turn' };
  if (state.tollDue) return { ok: false, error: 'resolve the Toll first' };
  if (state.toolsUsed[relic.action]) return { ok: false, error: 'tool already used this turn' };
  if (state.energy < relic.price) return { ok: false, error: 'not enough energy' };
  if (relic.action === 'flip') {
    if (!state.selectedUid) return { ok: false, error: 'select a card to flip' };
    return flipHandCard(state, state.selectedUid);
  }
  if (relic.action === 'ward') {
    state.energy -= relic.price;
    const amount = (relic.amount || RULES.wardAmount) + (state.mods.ward || 0);
    state.player.ward += amount;
    state.toolsUsed.ward = true;
    return { ok: true, action: 'ward', amount };
  }
  if (relic.action === 'mend') {
    state.energy -= relic.price;
    const amount = (relic.amount || RULES.mendAmount) + (state.mods.mend || 0);
    state.player.mend += amount;
    state.toolsUsed.mend = true;
    return { ok: true, action: 'mend', amount };
  }
  if (relic.action === 'ring') return ringBell(state);
  return { ok: false, error: 'unknown relic action' };
}

export function playCard(state, uid) {
  if (state.phase !== 'player') return { ok: false, error: 'not player turn' };
  if (state.tollDue) return { ok: false, error: 'resolve the Toll first' };
  const index = state.hand.findIndex((item) => item.uid === uid);
  if (index < 0) return { ok: false, error: 'card not in hand' };
  const card = state.hand[index];
  const live = liveEnd(card);
  if (state.energy < live.cost) return { ok: false, error: 'not enough energy' };
  state.hand.splice(index, 1);
  state.energy -= live.cost;
  const previous = state.chain;
  const lastSuit = previous.length > 0 ? liveEnd(previous[previous.length - 1]).suit : null;
  const continues = lastSuit === live.suit;
  if (continues) {
    state.chain.push(card);
  } else {
    if (previous.length > 0) state.discard.push(...previous);
    state.chain = [card];
  }
  let bait = null;
  let adjustFirst = false;
  let baitTriggered = false;
  if (continues) {
    bait = state.chainBait;
    adjustFirst = Boolean(bait);
  } else if (state.baitPending && state.intent && state.intent.bait && live.kind !== 'ward') {
    bait = state.intent.bait;
    adjustFirst = true;
    state.chainBait = bait;
    state.baitPending = false;
    state.baitTriggered = true;
    state.rival.ward += bait.ward;
    baitTriggered = true;
    state.stats.baitsTriggered += 1;
  } else {
    state.chainBait = null;
  }
  const preview = chainPreview(state.chain, { bait, adjustFirst });
  const previousTotal = continues ? (state.chainTotal || 0) : 0;
  const previousTwins = continues ? (state.chainTwins || 0) : 0;
  const delta = preview.total - previousTotal;
  const newTwins = preview.twins - previousTwins;
  state.chainTotal = preview.total;
  state.chainTwins = preview.twins;
  let hpLoss = 0;
  let absorbed = 0;
  let drawn = 0;
  let energyGain = 0;
  let victory = false;
  let defeat = false;
  let overburn = false;
  if (preview.isWard) {
    state.player.ward += delta;
  } else {
    const hit = applyDamage(state.rival, delta, { pierce: preview.kind === 'pierce' });
    hpLoss = hit.hpLoss;
    absorbed = hit.absorbed;
    state.stats.damageDealt += hpLoss;
    state.score += hpLoss + (newTwins > 0 ? 5 : 0) + (continues && preview.links > 0 ? 3 : 0);
    if (preview.kind === 'tempo' && state.chain.length >= 2) {
      drawn = drawCards(state, 1).length;
    }
    if (preview.kind === 'tithe' && state.chain.length >= 2 && state.energy < state.maxEnergy) {
      state.energy = Math.min(state.maxEnergy, state.energy + 1);
      energyGain = 1;
    }
    if (state.rival.hp <= 0) victory = true;
  }
  state.stats.cardsPlayed += 1;
  state.stats.bestChain = Math.max(state.stats.bestChain, state.chain.length);
  if (newTwins > 0) state.stats.twins += newTwins;
  if (continues && preview.links > 0) state.stats.chains += 1;
  state.lastArithmetic = preview.arithmetic;
  state.lastPlay = { card, preview, continues, delta, previousTotal, hpLoss, absorbed, baitTriggered, drawn, energyGain, overburn: false };
  state.selectedUid = null;
  if (victory) {
    finishDuel(state, 'player');
    return { ok: true, action: 'play', victory: true, hpLoss, absorbed, baitTriggered, preview, drawn, energyGain };
  }
  state.bell -= 1;
  if (state.bell <= 0) {
    overburn = true;
    state.player.hp = Math.max(0, state.player.hp - RULES.overburnDamage);
    state.stats.overburns += 1;
    state.stats.damageTaken += RULES.overburnDamage;
    state.bell = RULES.bellReset;
    state.lastPlay.overburn = true;
    if (state.player.hp <= 0) {
      defeat = true;
      finishDuel(state, 'rival');
    }
  }
  return { ok: true, action: 'play', victory: false, defeat, hpLoss, absorbed, baitTriggered, preview, drawn, energyGain, overburn };
}

export function endPlayerTurn(state) {
  if (state.phase !== 'player') return { ok: false, error: 'not player turn' };
  if (state.tollDue) return { ok: false, error: 'resolve the Toll first' };
  if (state.chain.length > 0) {
    state.discard.push(...state.chain);
    state.chain = [];
  }
  state.selectedUid = null;
  const events = [];
  events.push(...resolveRivalThen(state));
  if (state.player.hp <= 0) {
    finishDuel(state, 'rival');
    return { ok: true, events, outcome: 'defeat' };
  }
  const rivalResult = resolveRivalTurn(state);
  events.push(...rivalResult.events);
  if (rivalResult.outcome === 'victory') {
    finishDuel(state, 'player');
    return { ok: true, events, outcome: 'victory' };
  }
  if (rivalResult.outcome === 'defeat') {
    finishDuel(state, 'rival');
    return { ok: true, events, outcome: 'defeat' };
  }
  beginTurn(state, false);
  return { ok: true, events, outcome: null };
}

export function getPrimaryAction(state) {
  if (state.phase === 'victory') return { kind: 'result', line1: 'VICTORY', line2: 'claim reward', enabled: true };
  if (state.phase === 'defeat') return { kind: 'result', line1: 'DEFEAT', line2: 'retry duel', enabled: true };
  if (state.tollDue) return { kind: 'toll', line1: 'TOLL DUE', line2: `PAY ${state.toll} or REFUSE`, enabled: true, toll: state.toll };
  const selected = state.selectedUid ? state.hand.find((card) => card.uid === state.selectedUid) : null;
  if (selected) {
    const live = liveEnd(selected);
    if (state.energy >= live.cost) {
      const { preview, delta } = previewNextPlay(state, selected);
      const overburn = tollOverburns(state.bell);
      if (preview.isWard) {
        return { kind: 'play', uid: selected.uid, line1: `PLAY WARD +${delta}`, line2: `+${delta} ward · Bell −1`, enabled: true, preview, overburn, delta };
      }
      const line1 = preview.links > 0 ? `PLAY CHAIN +${delta}` : `PLAY +${delta}`;
      const line2 = overburn ? `${delta} dmg · OVERBURN 6` : `${delta} dmg · Bell −1`;
      return { kind: 'play', uid: selected.uid, line1, line2, enabled: true, preview, overburn, delta };
    }
    if (state.energy >= RULES.flipCost && !state.toolsUsed.flip) {
      const other = deadEnd(selected);
      return { kind: 'flip', uid: selected.uid, line1: 'FLIP 1', line2: `wake ${other.value} · ${other.cost} energy`, enabled: true };
    }
  }
  if (isRingWindow(state.bell) && state.energy >= RULES.ringCost && !state.ringedThisTurn && !state.toolsUsed.ring) {
    const steal = state.chainTotal + (state.mods.ringDamage || 0);
    return { kind: 'ring', line1: 'RING BELL', line2: `steal ${steal} · reset ${RULES.bellReset}`, enabled: true, steal };
  }
  return { kind: 'end', line1: 'END TURN', line2: `${state.rival.callout} THEN hits ${state.intent.then}`, enabled: true };
}

export function triggerPrimaryAction(state) {
  const action = getPrimaryAction(state);
  if (action.kind === 'play') return playCard(state, action.uid);
  if (action.kind === 'flip') return flipHandCard(state, action.uid);
  if (action.kind === 'ring') return ringBell(state);
  if (action.kind === 'end') return endPlayerTurn(state);
  return { ok: false, error: 'no primary action' };
}

export function getPlayPreview(state, uid) {
  const card = state.hand.find((item) => item.uid === uid);
  if (!card) return null;
  return previewNextPlay(state, card);
}

export function validateDuelData() {
  const duel = createDuel({ rivalIndex: 0, seed: 1 });
  return {
    phase: duel.phase,
    hand: duel.hand.length,
    deck: duel.deck.length,
    bell: duel.bell,
    rivalHp: duel.rival.hp,
    playerHp: duel.player.hp,
    toll: duel.toll,
    mend: duel.player.mend,
    intent: duel.intent.shortText,
  };
}
