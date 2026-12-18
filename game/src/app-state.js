// Application state and actions: title, duel, reward draft and result flow.
import { COLORS } from './config.js';
import { createCampaign, campaignMods, recordVictory, advanceDraft } from './campaign.js';
import { createDuel, selectCard, playCard, flipHandCard, ringBell, useRelic, endPlayerTurn, getPrimaryAction } from './duel.js';
import { ACTIVE_RELICS } from './relics.js';
import { RIVALS } from './rivals.js';
import { intentFor } from './intent.js';
import { evaluateContracts, contractsForRival, CONTRACTS } from './contracts.js';
import { generateDraftOptions } from './draft.js';
import { payToll, refuseToll, adjustTollSplit, canPayToll } from './toll.js';
import {
  createAnimations, resetAnimations, triggerDeal, triggerFlip, triggerChainSnap,
  addFloater, updateAnimations,
} from './animations.js';
import { sfx, unlockAudio } from './sound.js';
import { handFanRects, duelLayout, titleLayout, draftLayout, tollModalLayout, inRect, pointInRotatedRect } from './layout.js';
import { drawTitleScreen, drawDraftScreen, drawSingleResult } from './render-screens.js';
import { drawDuelScreen } from './render-table.js';

export function createApp({ seed = 1, shot = null } = {}) {
  return {
    screen: 'title',
    campaign: createCampaign(seed),
    duel: null,
    duelSeed: null,
    draft: null,
    result: null,
    pendingDraft: null,
    pendingContracts: [],
    hover: null,
    animations: createAnimations(),
    time: 0,
    seed,
    shot,
  };
}

export function startDuel(app, rivalIndex = app.campaign.rivalIndex, seedOverride = null) {
  const seed = seedOverride ?? app.seed + rivalIndex * 101;
  const duel = createDuel({
    rivalIndex,
    deckIds: app.campaign.deckIds,
    seed,
    mods: campaignMods(app.campaign),
  });
  app.duel = duel;
  app.duelSeed = seed;
  app.screen = 'duel';
  app.result = null;
  app.draft = null;
  app.hover = null;
  resetAnimations(app.animations);
  triggerDeal(app.animations, duel.hand);
  sfx('deal');
  return duel;
}

function finishToResult(app, duel) {
  const isVictory = duel.phase === 'victory';
  resetAnimations(app.animations);
  app.animations.resultFlourish = 0;
  if (isVictory) {
    const options = generateDraftOptions({ rivalIndex: duel.rivalIndex, seed: app.seed + 40, count: 3 });
    const contracts = evaluateContracts(duel, app.campaign.completedContracts);
    const nextRival = RIVALS[duel.rivalIndex + 1] || null;
    app.pendingDraft = {
      options,
      rivalIndex: duel.rivalIndex,
      defeatedName: RIVALS[duel.rivalIndex].name,
      nextRival,
      nextIntent: nextRival ? intentFor(nextRival, 1) : null,
      combo: { label: 'TWIN MELD + CHAIN', line: '6 + 6 + 4 + CHAIN +6 + TWIN +4 = 26' },
      contracts: nextRival ? contractsForRival(duel.rivalIndex + 1) : [],
      contractsCleared: app.campaign.completedContracts.length + contracts.length,
      contractsTotal: CONTRACTS.length,
    };
    app.pendingContracts = contracts;
    app.result = { state: duel, rewardCard: null, contracts, keyCards: [], threatLine: '' };
    sfx('win');
  } else {
    const keyCards = duel.rival.played.slice(-3).reverse();
    const threatLine = `THEN ${duel.intent.then} · RING 9 ×${duel.stats.rivalRings} · OVERBURN 6 ×${duel.stats.overburns}`;
    app.result = { state: duel, rewardCard: null, contracts: [], keyCards, threatLine };
    sfx('lose');
  }
  app.screen = 'result';
  app.hover = null;
}

function handlePlayResult(app, result, uid) {
  if (!result || !result.ok) return;
  const duel = app.duel;
  const anim = app.animations;
  anim.bellPulse = 1;
  triggerChainSnap(anim, uid, 512, 528);
  const delta = duel.lastPlay ? duel.lastPlay.delta : 0;
  if (result.preview.isWard) {
    addFloater(anim, `+${delta} WARD`, 512, 300, COLORS.cyan, 30);
    sfx('ward');
  } else {
    if (result.hpLoss > 0) addFloater(anim, `-${result.hpLoss}`, 512, 300, COLORS.gold, 34);
    if (result.baitTriggered) addFloater(anim, 'BAIT!', 512, 266, COLORS.coral, 24);
    if (result.absorbed > 0) addFloater(anim, `WARD -${result.absorbed}`, 512, 334, COLORS.cyan, 22);
    sfx(result.preview.links > 0 || result.preview.twins > 0 ? 'chain' : 'play');
  }
  if (result.overburn) {
    anim.overburnFlash = 1;
    addFloater(anim, 'OVERBURN -6', 150, 590, COLORS.coral, 28);
    sfx('overburn');
  }
  if (result.victory || result.defeat) finishToResult(app, duel);
}

function handleRingResult(app, result) {
  if (!result || !result.ok) return;
  const anim = app.animations;
  anim.bellPulse = 1;
  addFloater(anim, `RING -${result.damage}`, 512, 300, COLORS.gold, 36);
  if (!result.victory) addFloater(anim, `TOLL +1 · TOLL ${app.duel.toll}`, 512, 342, COLORS.cyan, 26);
  sfx('ring');
  if (result.victory) finishToResult(app, app.duel);
}

export function handleTollPay(app) {
  if (app.screen !== 'duel' || !app.duel || app.duel.phase !== 'player' || !app.duel.tollDue) return;
  const result = payToll(app.duel);
  if (!result.ok) {
    addFloater(app.animations, `SHORT ${result.shortfall || 0}`, 512, 300, COLORS.coral, 28);
    return;
  }
  addFloater(app.animations, `PAID ${result.toll}`, 512, 300, COLORS.gold, 32);
  addFloater(app.animations, result.splitText, 512, 338, COLORS.cyan, 22);
  sfx('ward');
}

export function handleTollRefuse(app) {
  if (app.screen !== 'duel' || !app.duel || app.duel.phase !== 'player' || !app.duel.tollDue) return;
  const result = refuseToll(app.duel);
  if (!result.ok) return;
  addFloater(app.animations, `REFUSED · Sable +${result.wardGain} ward`, 512, 300, COLORS.coral, 28);
  addFloater(app.animations, `NEXT hits ${result.newThen}`, 512, 338, COLORS.gold, 24);
  sfx('chain');
}

export function handleTollSplit(app, delta) {
  if (app.screen !== 'duel' || !app.duel || !app.duel.tollDue) return;
  if (!canPayToll(app.duel)) return;
  if (app.duel.player.ward <= 0 || app.duel.player.mend <= 0) return;
  const next = adjustTollSplit(app.duel, delta);
  if (next) sfx('select');
}

function handleEndResult(app, result) {
  if (!result || !result.ok) return;
  const anim = app.animations;
  for (const event of result.events || []) {
    if (event.type === 'rival-then') {
      if (event.damage > 0) addFloater(anim, `-${event.damage}`, 120, 590, COLORS.coral, 28);
      if (event.absorbed > 0) addFloater(anim, `WARD -${event.absorbed}`, 120, 558, COLORS.cyan, 22);
    } else if (event.type === 'rival-ring') {
      addFloater(anim, `RIVAL RING -${event.damage}`, 150, 590, COLORS.coral, 28);
    } else if (event.type === 'rival-overburn') {
      addFloater(anim, 'RIVAL OVERBURN -6', 512, 300, COLORS.lime, 28);
    }
  }
  sfx('end');
  if (result.outcome === 'victory' || result.outcome === 'defeat') {
    finishToResult(app, app.duel);
  } else {
    triggerDeal(anim, app.duel.hand);
    sfx('deal');
    anim.bellPulse = 1;
  }
}

export function onPrimary(app) {
  if (app.screen !== 'duel' || !app.duel || app.duel.phase !== 'player') return;
  const duel = app.duel;
  const action = getPrimaryAction(duel);
  if (action.kind === 'play') {
    const result = playCard(duel, action.uid);
    handlePlayResult(app, result, action.uid);
  } else if (action.kind === 'flip') {
    const result = flipHandCard(duel, action.uid);
    if (result.ok) {
      triggerFlip(app.animations, result.card.uid, result.from);
      sfx('flip');
    }
  } else if (action.kind === 'ring') {
    const result = ringBell(duel);
    handleRingResult(app, result);
  } else if (action.kind === 'end') {
    const result = endPlayerTurn(duel);
    handleEndResult(app, result);
  } else if (action.kind === 'toll') {
    handleTollPay(app);
  }
}

export function selectHandCard(app, uid) {
  if (app.screen !== 'duel' || !app.duel || app.duel.phase !== 'player') return;
  selectCard(app.duel, uid);
  sfx('select');
}

export function deselectCard(app) {
  if (app.duel) app.duel.selectedUid = null;
}

export function useChip(app, index) {
  if (app.screen !== 'duel' || !app.duel || app.duel.phase !== 'player') return;
  const relic = ACTIVE_RELICS[index];
  if (!relic) return;
  const result = useRelic(app.duel, relic.id);
  if (!result.ok) return;
  if (result.action === 'flip') {
    triggerFlip(app.animations, result.card.uid, result.from);
    sfx('flip');
  } else if (result.action === 'ward') {
    addFloater(app.animations, `+${result.amount} WARD`, 512, 300, COLORS.cyan, 28);
    sfx('ward');
  } else if (result.action === 'mend') {
    addFloater(app.animations, `+${result.amount} MEND`, 512, 300, COLORS.lime, 28);
    sfx('mend');
  } else if (result.action === 'ring') {
    handleRingResult(app, result);
  }
}

export function onResultAction(app) {
  if (!app.result) return;
  const state = app.result.state;
  if (state.phase === 'victory') {
    app.draft = app.pendingDraft;
    app.screen = 'draft';
    app.result = null;
    app.hover = null;
    resetAnimations(app.animations);
    sfx('select');
  } else {
    startDuel(app, state.rivalIndex, app.duelSeed);
  }
}

export function onDraftPick(app, index) {
  if (!app.draft || !app.duel) return;
  const card = app.draft.options[index];
  if (!card) return;
  const duel = app.duel;
  const newly = app.pendingContracts && app.pendingContracts.length >= 0
    ? app.pendingContracts
    : evaluateContracts(duel, app.campaign.completedContracts);
  advanceDraft(app.campaign, card.id);
  recordVictory(app.campaign, duel, newly);
  sfx('win');
  app.screen = 'title';
  app.duel = null;
  app.draft = null;
  app.result = null;
  app.pendingDraft = null;
  app.pendingContracts = [];
  app.hover = null;
  resetAnimations(app.animations);
}

export function updateApp(app, dt) {
  app.time += dt;
  updateAnimations(app.animations, dt);
}

export function renderApp(ctx, app) {
  if (app.screen === 'title') {
    drawTitleScreen(ctx, app.campaign, { time: app.time, hover: app.hover });
  } else if (app.screen === 'duel' && app.duel) {
    drawDuelScreen(ctx, app.duel, { time: app.time, hover: app.hover, animations: app.animations });
  } else if (app.screen === 'draft' && app.draft) {
    drawDraftScreen(ctx, app.draft, { time: app.time, hover: app.hover });
  } else if (app.screen === 'result' && app.result) {
    drawSingleResult(ctx, app.result.state, {
      time: app.time,
      rewardCard: app.result.rewardCard,
      contracts: app.result.contracts,
      keyCards: app.result.keyCards,
      threatLine: app.result.threatLine,
      flourish: app.animations.resultFlourish,
    });
  }
}

function rivalCellRects() {
  const L = titleLayout();
  const gridX = L.ladder.x + 18;
  const gridY = L.ladder.y + 48;
  const cellW = 239;
  const cellH = 39;
  return RIVALS.map((_, index) => ({
    x: gridX + (index % 2) * (cellW + 6),
    y: gridY + Math.floor(index / 2) * (cellH + 3),
    w: cellW,
    h: cellH,
    index,
  }));
}

export function handlePointerMove(app, x, y) {
  if (app.screen === 'title') {
    const cells = rivalCellRects();
    const cell = cells.find((rect) => inRect(x, y, rect) && rect.index === app.campaign.rivalIndex);
    app.hover = cell ? { type: 'rival', index: cell.index } : null;
    return;
  }
  if (app.screen === 'duel' && app.duel) {
    if (app.duel.tollDue) {
      const M = tollModalLayout();
      if (inRect(x, y, M.pay)) app.hover = { type: 'tollPay' };
      else if (inRect(x, y, M.refuse)) app.hover = { type: 'tollRefuse' };
      else if (inRect(x, y, M.splitLeft)) app.hover = { type: 'tollSplitLeft' };
      else if (inRect(x, y, M.splitRight)) app.hover = { type: 'tollSplitRight' };
      else app.hover = null;
      return;
    }
    const L = duelLayout();
    if (inRect(x, y, L.actionButton)) {
      app.hover = { type: 'action' };
      return;
    }
    for (let i = 0; i < L.chips.length; i += 1) {
      if (inRect(x, y, L.chips[i])) {
        app.hover = { type: 'chip', index: i };
        return;
      }
    }
    const rects = handFanRects(app.duel.hand.length);
    for (let i = rects.length - 1; i >= 0; i -= 1) {
      if (pointInRotatedRect(x, y, rects[i])) {
        app.hover = { type: 'card', uid: app.duel.hand[i].uid, index: i };
        return;
      }
    }
    app.hover = null;
    return;
  }
  if (app.screen === 'draft' && app.draft) {
    const L = draftLayout();
    const card = L.cards.find((rect) => inRect(x, y, rect));
    app.hover = card ? { type: 'draft', index: card.index } : null;
    return;
  }
  if (app.screen === 'result') {
    app.hover = inRect(x, y, { x: 372, y: 588, w: 280, h: 44 }) ? { type: 'result' } : null;
    return;
  }
  app.hover = null;
}

export function handleClick(app, x, y) {
  unlockAudio();
  if (app.screen === 'title') {
    const cells = rivalCellRects();
    const cell = cells.find((rect) => inRect(x, y, rect) && rect.index === app.campaign.rivalIndex);
    if (cell) startDuel(app, app.campaign.rivalIndex);
    return;
  }
  if (app.screen === 'duel' && app.duel) {
    if (app.duel.tollDue) {
      const M = tollModalLayout();
      if (inRect(x, y, M.pay)) { handleTollPay(app); return; }
      if (inRect(x, y, M.refuse)) { handleTollRefuse(app); return; }
      if (inRect(x, y, M.splitLeft)) { handleTollSplit(app, -1); return; }
      if (inRect(x, y, M.splitRight)) { handleTollSplit(app, 1); return; }
      return;
    }
    const L = duelLayout();
    if (inRect(x, y, L.actionButton)) {
      onPrimary(app);
      return;
    }
    for (let i = 0; i < L.chips.length; i += 1) {
      if (inRect(x, y, L.chips[i])) {
        useChip(app, i);
        return;
      }
    }
    const rects = handFanRects(app.duel.hand.length);
    for (let i = rects.length - 1; i >= 0; i -= 1) {
      if (pointInRotatedRect(x, y, rects[i])) {
        selectHandCard(app, app.duel.hand[i].uid);
        return;
      }
    }
    deselectCard(app);
    return;
  }
  if (app.screen === 'draft' && app.draft) {
    const L = draftLayout();
    const card = L.cards.find((rect) => inRect(x, y, rect));
    if (card) onDraftPick(app, card.index);
    return;
  }
  if (app.screen === 'result') {
    if (inRect(x, y, { x: 372, y: 588, w: 280, h: 44 })) onResultAction(app);
  }
}

export function handleKey(app, key) {
  unlockAudio();
  if (app.screen === 'title') {
    if (key === 'Enter' || key === ' ') startDuel(app, app.campaign.rivalIndex);
    return;
  }
  if (app.screen === 'draft') {
    if (key >= '1' && key <= '3') onDraftPick(app, Number(key) - 1);
    return;
  }
  if (app.screen === 'result') {
    if (key === 'Enter' || key === ' ') onResultAction(app);
    return;
  }
  if (app.screen === 'duel' && app.duel && app.duel.phase === 'player') {
    if (app.duel.tollDue) {
      if (key === 'p' || key === 'P' || key === 'Enter') handleTollPay(app);
      else if (key === 'r' || key === 'R') handleTollRefuse(app);
      else if (key === 'ArrowLeft') handleTollSplit(app, -1);
      else if (key === 'ArrowRight') handleTollSplit(app, 1);
      else if (key === 'Escape') deselectCard(app);
      return;
    }
    if (key === ' ') {
      const result = endPlayerTurn(app.duel);
      handleEndResult(app, result);
    } else if (key === 'Enter') {
      onPrimary(app);
    } else if (key === 'f' || key === 'F') {
      useChip(app, 0);
    } else if (key === 'w' || key === 'W') {
      useChip(app, 1);
    } else if (key === 'm' || key === 'M') {
      useChip(app, 2);
    } else if (key === 'r' || key === 'R') {
      useChip(app, 3);
    } else if (key === 'Escape') {
      deselectCard(app);
    } else if (key >= '1' && key <= '8') {
      const index = Number(key) - 1;
      const card = app.duel.hand[index];
      if (card) selectHandCard(app, card.uid);
    }
  }
}
