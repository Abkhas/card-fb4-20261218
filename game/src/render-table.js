// Duel table renderer: rival plate, intent banner, Bell clock, chips, chain row, hand fan and action button.
import { COLORS, FONT, LAYOUT, RULES, VIEW_H, VIEW_W } from './config.js';
import { ACTIVE_RELICS } from './relics.js';
import { suitOf, drawSuitGlyph } from './suits.js';
import { liveEnd, deadEnd } from './cards.js';
import { getPrimaryAction } from './duel.js';
import { isRingWindow } from './clock.js';
import { previewNextPlay } from './chain-rules.js';
import { handFanRects, chainRowRects, duelLayout, tollModalLayout } from './layout.js';
import { canPayToll, tollShortfall, defaultTollSplit } from './toll.js';
import { drawRivalPortrait } from './render-portraits.js';
import { drawCard, drawCardBack } from './render-cards.js';
import {
  drawText, drawPanel, fillRoundRect, strokeRoundRect, drawGlow, drawIcon,
  drawDiamond, drawGearRing, wrapText, fitText, measureText, roundRectPath,
} from './draw-utils.js';

export function drawBackdrop(ctx, time = 0) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#060b1a');
  grad.addColorStop(0.45, '#0d1735');
  grad.addColorStop(1, '#070c1c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawGlow(ctx, 512, 150, 300, '#ffcf6a', 0.13);
  drawGlow(ctx, 120, 280, 260, '#38d6f5', 0.07);
  drawGlow(ctx, 900, 420, 280, '#b18cff', 0.07);
  drawGearRing(ctx, 36, 590, 150, 20, '#ffe08a', 0.07, 2);
  drawGearRing(ctx, 992, 64, 120, 16, '#ffe08a', 0.06, 2);
  // Table inlay arcs.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,224,138,0.10)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(512, 330, 390, 190, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(56,214,245,0.08)';
  ctx.beginPath();
  ctx.ellipse(512, 330, 330, 150, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // Dust motes.
  for (let i = 0; i < 26; i += 1) {
    const x = (i * 173 + 41) % VIEW_W;
    const y = (i * 97 + 29) % VIEW_H;
    const twinkle = 0.15 + 0.12 * Math.sin(time * 0.001 + i);
    ctx.fillStyle = `rgba(255,224,138,${twinkle})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.2 + (i % 3) * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Vignette.
  const vignette = ctx.createRadialGradient(512, 320, 220, 512, 320, 700);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawRivalPlate(ctx, state, L) {
  const rival = state.rival;
  drawRivalPortrait(ctx, rival, L.portrait.x, L.portrait.y, L.portrait.size);
  drawText(ctx, rival.name.toUpperCase(), L.rivalName.x, L.rivalName.y, {
    font: `900 24px ${FONT.ui}`,
    fill: '#fff4d6',
    stroke: 'rgba(4,7,18,0.9)',
    strokeWidth: 4,
    shadow: 'rgba(0,0,0,0.5)',
  });
  const bar = L.rivalHpBar;
  fillRoundRect(ctx, bar.x, bar.y, bar.w, bar.h, bar.h / 2, '#241a2b', 'rgba(255,255,255,0.18)', 1.5);
  const ratio = Math.max(0, Math.min(1, rival.hp / rival.maxHp));
  if (ratio > 0) {
    const fillW = Math.max(bar.h, bar.w * ratio);
    const grad = ctx.createLinearGradient(bar.x, bar.y, bar.x + bar.w, bar.y);
    grad.addColorStop(0, '#ff4f5e');
    grad.addColorStop(0.6, '#ff8a5c');
    grad.addColorStop(1, '#ffd166');
    fillRoundRect(ctx, bar.x, bar.y, fillW, bar.h, bar.h / 2, grad);
    fillRoundRect(ctx, bar.x + 3, bar.y + 2, Math.max(0, fillW - 6), 3, 2, 'rgba(255,255,255,0.28)');
  }
  drawText(ctx, `${rival.hp}/${rival.maxHp}`, L.rivalHpText.x, L.rivalHpText.y, {
    font: `900 22px ${FONT.ui}`,
    fill: '#fff4d6',
    align: 'right',
    stroke: 'rgba(4,7,18,0.9)',
    strokeWidth: 4,
  });
  if (rival.ward > 0) {
    drawIcon(ctx, 'clasp', 300, 30, 18, COLORS.cyan);
    drawText(ctx, rival.ward, 312, 37, { font: `900 20px ${FONT.ui}`, fill: COLORS.cyan, stroke: 'rgba(4,7,18,0.9)', strokeWidth: 4 });
  }
}

function drawIntentBanner(ctx, state, L) {
  const b = L.intentBanner;
  const intent = state.intent;
  const pulse = state.baitPending ? 1 : 0.72;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 5;
  const grad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
  grad.addColorStop(0, 'rgba(58, 20, 34, 0.96)');
  grad.addColorStop(1, 'rgba(20, 12, 32, 0.96)');
  fillRoundRect(ctx, b.x, b.y, b.w, b.h, 14, grad, state.baitPending ? '#ff8a5c' : 'rgba(255,224,138,0.4)', 2.5);
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.28 * pulse;
  ctx.strokeStyle = '#ff8a5c';
  ctx.lineWidth = 2;
  fillRoundRect(ctx, b.x + 4, b.y + 4, b.w - 8, b.h - 8, 11, null, '#ff8a5c', 1.5);
  ctx.restore();
  const font = `900 28px ${FONT.ui}`;
  const maxW = b.w - 24;
  let lines = wrapText(ctx, intent.line1, maxW, font);
  lines.push(intent.line2);
  if (lines.length > 3) {
    const smaller = `900 26px ${FONT.ui}`;
    lines = wrapText(ctx, intent.line1, maxW, smaller);
    lines.push(intent.line2);
  }
  const useFont = font;
  const lineH = 27;
  const startY = b.y + 29;
  lines.slice(0, 3).forEach((line, index) => {
    const isThen = line.startsWith('THEN');
    drawText(ctx, line, b.x + 14, startY + index * lineH, {
      font: useFont,
      fill: isThen ? COLORS.gold : '#ffe6cf',
      stroke: 'rgba(8,6,16,0.95)',
      strokeWidth: 5,
      shadow: 'rgba(0,0,0,0.6)',
      shadowBlur: 4,
    });
  });
}

function drawScoreAndBell(ctx, state, L, time) {
  const scoreText = `SCORE ${state.score} · ROUND ${state.turn}`;
  drawText(ctx, scoreText, L.score.x, L.score.y, {
    font: `900 22px ${FONT.ui}`,
    fill: '#fff4d6',
    align: 'center',
    stroke: 'rgba(4,7,18,0.9)',
    strokeWidth: 5,
    shadow: 'rgba(0,0,0,0.55)',
  });
  const bell = L.bell;
  const inWindow = isRingWindow(state.bell);
  const danger = state.bell <= 1;
  const pulse = 0.5 + 0.5 * Math.sin(time * 0.004);
  drawGlow(ctx, bell.x, bell.y, bell.r + 46, inWindow ? '#ffd76a' : '#7a8cff', inWindow ? 0.34 + pulse * 0.1 : 0.18);
  // Outer brass ring.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 6;
  const ringGrad = ctx.createLinearGradient(bell.x - bell.r, bell.y - bell.r, bell.x + bell.r, bell.y + bell.r);
  ringGrad.addColorStop(0, '#fff0b8');
  ringGrad.addColorStop(0.35, '#e0a93f');
  ringGrad.addColorStop(0.7, '#8f5a1e');
  ringGrad.addColorStop(1, '#f3cf7a');
  ctx.beginPath();
  ctx.arc(bell.x, bell.y, bell.r + 5, 0, Math.PI * 2);
  ctx.fillStyle = ringGrad;
  ctx.fill();
  ctx.restore();
  // Tick marks.
  for (let i = 0; i < 24; i += 1) {
    const angle = (i / 24) * Math.PI * 2 - Math.PI / 2;
    const major = i % 6 === 0;
    const r1 = bell.r - (major ? 10 : 5);
    const r2 = bell.r + 2;
    ctx.strokeStyle = major ? '#3a2410' : 'rgba(58,36,16,0.65)';
    ctx.lineWidth = major ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(bell.x + Math.cos(angle) * r1, bell.y + Math.sin(angle) * r1);
    ctx.lineTo(bell.x + Math.cos(angle) * r2, bell.y + Math.sin(angle) * r2);
    ctx.stroke();
  }
  // Inner dial.
  const inner = ctx.createRadialGradient(bell.x - 18, bell.y - 24, 4, bell.x, bell.y, bell.r);
  inner.addColorStop(0, danger ? '#3a1420' : inWindow ? '#2b2440' : '#1a2850');
  inner.addColorStop(1, '#080d1e');
  ctx.beginPath();
  ctx.arc(bell.x, bell.y, bell.r - 8, 0, Math.PI * 2);
  ctx.fillStyle = inner;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,224,138,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Bell label.
  drawText(ctx, 'BELL', bell.x, bell.y - 38, {
    font: `900 20px ${FONT.ui}`,
    fill: COLORS.gold,
    align: 'center',
    stroke: 'rgba(4,7,18,0.9)',
    strokeWidth: 4,
  });
  // Giant numeral.
  const numGrad = ctx.createLinearGradient(0, bell.y - 30, 0, bell.y + 42);
  numGrad.addColorStop(0, '#fff8e0');
  numGrad.addColorStop(0.55, '#ffe08a');
  numGrad.addColorStop(1, '#ffb347');
  drawText(ctx, state.bell, bell.x, bell.y + 8, {
    font: `900 86px ${FONT.display}`,
    fill: numGrad,
    align: 'center',
    baseline: 'middle',
    stroke: 'rgba(12,8,20,0.95)',
    strokeWidth: 9,
    shadow: 'rgba(0,0,0,0.65)',
    shadowBlur: 10,
    shadowY: 5,
  });
  drawText(ctx, 'RING 1–3', bell.x, bell.y + 62, {
    font: `900 20px ${FONT.ui}`,
    fill: inWindow ? '#fff1b8' : '#cbbf9c',
    align: 'center',
    stroke: 'rgba(4,7,18,0.9)',
    strokeWidth: 4,
  });
  // Clapper knob.
  ctx.beginPath();
  ctx.arc(bell.x, bell.y + bell.r + 6, 9, 0, Math.PI * 2);
  ctx.fillStyle = '#e0a93f';
  ctx.fill();
  ctx.strokeStyle = '#3a2410';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Ring arcs when in window.
  if (inWindow) {
    ctx.save();
    ctx.globalAlpha = 0.35 + pulse * 0.25;
    ctx.strokeStyle = '#ffe08a';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      const rr = bell.r + 16 + i * 10 + pulse * 4;
      ctx.beginPath();
      ctx.arc(bell.x, bell.y, rr, -0.65, 0.65);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(bell.x, bell.y, rr, Math.PI - 0.65, Math.PI + 0.65);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawOpponentHand(ctx, state, L) {
  const o = L.opponentHand;
  const count = Math.max(0, Math.min(6, state.rival.handCount));
  const n = Math.max(1, count);
  const step = 30;
  const total = o.cardW + (n - 1) * step;
  const startX = o.cx - total / 2;
  for (let i = 0; i < n; i += 1) {
    const angle = ((i - (n - 1) / 2) * 9 * Math.PI) / 180;
    const y = o.cy - o.cardH / 2 + Math.abs(i - (n - 1) / 2) * 5;
    drawCardBack(ctx, startX + i * step, y, o.cardW, o.cardH, angle);
  }
  // Count badge.
  ctx.beginPath();
  ctx.arc(o.countX, o.countY, 19, 0, Math.PI * 2);
  ctx.fillStyle = '#0a1024';
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  drawText(ctx, count, o.countX, o.countY + 1, {
    font: `900 24px ${FONT.ui}`,
    fill: COLORS.gold,
    align: 'center',
    baseline: 'middle',
  });
}

function drawChipsRow(ctx, state, L, ui) {
  const relics = ACTIVE_RELICS;
  L.chips.forEach((rect, index) => {
    const relic = relics[index];
    if (!relic) return;
    const used = Boolean(state.toolsUsed[relic.action]);
    const affordable = state.energy >= relic.price;
    const ringBlocked = relic.action === 'ring' && !isRingWindow(state.bell);
    const flipBlocked = relic.action === 'flip' && !state.selectedUid;
    const tollBlocked = state.tollDue;
    const enabled = !used && affordable && !ringBlocked && !flipBlocked && !tollBlocked;
    const hovered = ui.hover && ui.hover.type === 'chip' && ui.hover.index === index;
    ctx.save();
    ctx.globalAlpha = enabled ? 1 : 0.48;
    const grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
    grad.addColorStop(0, enabled ? '#25325f' : '#161d38');
    grad.addColorStop(1, enabled ? '#111a3a' : '#0c1228');
    fillRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12, grad, enabled ? (hovered ? '#fff1b8' : 'rgba(255,224,138,0.65)') : 'rgba(255,255,255,0.16)', hovered ? 2.5 : 1.8);
    const iconColor = relic.action === 'ward' ? COLORS.cyan : relic.action === 'mend' ? COLORS.coral : relic.action === 'ring' ? COLORS.gold : COLORS.lime;
    drawIcon(ctx, relic.icon, rect.x + 15, rect.y + rect.h / 2, 16, iconColor);
    drawText(ctx, relic.verb, rect.x + 28, rect.y + 19, {
      font: `900 20px ${FONT.ui}`,
      fill: '#fff4d6',
      stroke: 'rgba(4,7,18,0.8)',
      strokeWidth: 3,
    });
    drawDiamond(ctx, rect.x + 34, rect.y + 39, 5, enabled ? COLORS.gold : '#b7ab8c');
    drawText(ctx, relic.price, rect.x + 44, rect.y + 46, {
      font: `900 24px ${FONT.ui}`,
      fill: enabled ? COLORS.gold : '#b7ab8c',
      stroke: 'rgba(4,7,18,0.9)',
      strokeWidth: 3,
    });
    ctx.restore();
  });
}

function drawChainRow(ctx, state, L, ui) {
  const rects = chainRowRects(Math.max(1, state.chain.length));
  state.chain.forEach((card, index) => {
    const rect = rects[index];
    if (!rect) return;
    const snap = ui.animations && ui.animations.chainSnap && ui.animations.chainSnap.uid === card.uid ? ui.animations.chainSnap : null;
    if (snap) {
      const p = Math.max(0, Math.min(1, snap.t));
      const ease = 1 - Math.pow(1 - p, 3);
      const startX = snap.fromX ?? 512;
      const startY = snap.fromY ?? 520;
      const x = startX + (rect.x - startX) * ease;
      const y = startY + (rect.y - startY) * ease;
      const scale = 0.86 + 0.14 * ease;
      drawCard(ctx, card, x, y, rect.w, rect.h, { scale, glow: true });
    } else {
      drawCard(ctx, card, rect.x, rect.y, rect.w, rect.h, { glow: index === state.chain.length - 1 });
    }
  });
  // Arithmetic line.
  let line = state.lastArithmetic;
  if (state.selectedUid) {
    const selected = state.hand.find((card) => card.uid === state.selectedUid);
    if (selected) {
      line = previewNextPlay(state, selected).preview.arithmetic;
    }
  }
  if (!line) line = 'CHAIN +3 · TWIN +4';
  const font = fitText(ctx, line, 760, `900 34px ${FONT.ui}`, 30);
  const textW = measureText(ctx, line, font);
  const pillW = Math.min(900, textW + 36);
  fillRoundRect(ctx, 512 - pillW / 2, 398, pillW, 36, 12, 'rgba(6,10,24,0.72)', 'rgba(255,224,138,0.22)', 1.2);
  drawText(ctx, line, 512, 424, {
    font,
    fill: '#fff4d6',
    align: 'center',
    stroke: 'rgba(4,7,18,0.95)',
    strokeWidth: 6,
    shadow: 'rgba(0,0,0,0.55)',
    shadowBlur: 4,
  });
}

function drawHandFan(ctx, state, L, ui) {
  const rects = handFanRects(state.hand.length);
  const selectedIndex = state.hand.findIndex((card) => card.uid === state.selectedUid);
  const order = state.hand.map((_, i) => i).filter((i) => i !== selectedIndex);
  if (selectedIndex >= 0) order.push(selectedIndex);
  for (const index of order) {
    const card = state.hand[index];
    const rect = rects[index];
    if (!card || !rect) continue;
    const selected = card.uid === state.selectedUid;
    const hovered = ui.hover && ui.hover.type === 'card' && ui.hover.uid === card.uid;
    const flip = ui.animations && ui.animations.flips && ui.animations.flips[card.uid];
    const deal = ui.animations && ui.animations.deal && ui.animations.deal[card.uid];
    let x = rect.x;
    let y = rect.y;
    let alpha = 1;
    if (deal) {
      const p = Math.max(0, Math.min(1, deal.t));
      const ease = 1 - Math.pow(1 - p, 3);
      x = 820 + (rect.x - 820) * ease;
      y = 560 + (rect.y - 560) * ease;
      alpha = 0.2 + 0.8 * ease;
    }
    drawCard(ctx, card, x, y, rect.w, rect.h, {
      rotation: rect.rotation,
      scale: selected ? 1.04 : hovered ? 1.02 : 1,
      selected,
      lift: selected ? 14 : 0,
      alpha,
      flipProgress: flip ? flip.t : null,
      flipFromLive: flip ? flip.from : null,
    });
  }
}

function drawBaseline(ctx, state, L) {
  const base = L;
  drawIcon(ctx, 'heart', 18, 622, 19, COLORS.coral);
  const bar = base.hpBar;
  fillRoundRect(ctx, bar.x, bar.y, bar.w, bar.h, bar.h / 2, '#231a2b', 'rgba(255,255,255,0.18)', 1.5);
  const ratio = Math.max(0, Math.min(1, state.player.hp / state.player.maxHp));
  if (ratio > 0) {
    const fillW = Math.max(bar.h, bar.w * ratio);
    const grad = ctx.createLinearGradient(bar.x, bar.y, bar.x + bar.w, bar.y);
    grad.addColorStop(0, '#57d97a');
    grad.addColorStop(0.6, '#9be85a');
    grad.addColorStop(1, '#ffe08a');
    fillRoundRect(ctx, bar.x, bar.y, fillW, bar.h, bar.h / 2, grad);
    fillRoundRect(ctx, bar.x + 3, bar.y + 2, Math.max(0, fillW - 6), 3, 2, 'rgba(255,255,255,0.3)');
  }
  drawText(ctx, `${state.player.hp}/${state.player.maxHp}`, base.hpText.x, base.hpText.y, {
    font: `900 22px ${FONT.ui}`,
    fill: '#fff4d6',
    stroke: 'rgba(4,7,18,0.9)',
    strokeWidth: 4,
  });
  for (let i = 0; i < state.maxEnergy; i += 1) {
    const cx = base.energy.x + i * base.energy.gap;
    const filled = i < state.energy;
    drawDiamond(ctx, cx, base.energy.y, base.energy.r, filled ? COLORS.gold : 'rgba(255,255,255,0.08)', filled ? '#fff1b8' : 'rgba(255,224,138,0.35)', 1.5);
    if (filled) {
      ctx.save();
      ctx.globalAlpha = 0.35;
      drawDiamond(ctx, cx, base.energy.y, base.energy.r * 0.45, '#ffffff');
      ctx.restore();
    }
  }
  drawIcon(ctx, 'deck', base.deck.x, base.deck.y, 20, COLORS.inkDim);
  drawText(ctx, state.deck.length, base.deck.x + 16, base.deck.y + 8, { font: `900 22px ${FONT.ui}`, fill: '#fff4d6', stroke: 'rgba(4,7,18,0.9)', strokeWidth: 4 });
  drawIcon(ctx, 'discard', base.discard.x, base.discard.y, 20, COLORS.inkDim);
  drawText(ctx, state.discard.length, base.discard.x + 16, base.discard.y + 8, { font: `900 22px ${FONT.ui}`, fill: '#fff4d6', stroke: 'rgba(4,7,18,0.9)', strokeWidth: 4 });
  // Pool chips: Ward, Mend and the outstanding Toll.
  drawIcon(ctx, 'clasp', 300, 622, 18, COLORS.cyan);
  drawText(ctx, `WARD ${state.player.ward}`, 314, 630, { font: `900 20px ${FONT.ui}`, fill: COLORS.cyan, stroke: 'rgba(4,7,18,0.9)', strokeWidth: 4 });
  drawIcon(ctx, 'salve', 424, 622, 18, COLORS.coral);
  drawText(ctx, `MEND ${state.player.mend}`, 438, 630, { font: `900 20px ${FONT.ui}`, fill: COLORS.coral, stroke: 'rgba(4,7,18,0.9)', strokeWidth: 4 });
  drawIcon(ctx, 'bell', 548, 622, 18, state.tollDue ? '#ff9a6a' : COLORS.gold);
  drawText(ctx, `TOLL ${state.toll}`, 562, 630, { font: `900 20px ${FONT.ui}`, fill: state.tollDue ? '#ffb38a' : COLORS.gold, stroke: 'rgba(4,7,18,0.9)', strokeWidth: 4 });
}

function drawTollModal(ctx, state, ui) {
  const M = tollModalLayout();
  const p = M.panel;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  const grad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
  grad.addColorStop(0, 'rgba(46, 24, 44, 0.98)');
  grad.addColorStop(1, 'rgba(12, 12, 30, 0.98)');
  fillRoundRect(ctx, p.x, p.y, p.w, p.h, 18, grad, '#ffb36a', 3);
  ctx.restore();
  drawText(ctx, `TOLL DUE — PAY ${state.toll} OR REFUSE`, 512, p.y + 32, {
    font: `900 24px ${FONT.ui}`,
    fill: COLORS.gold,
    align: 'center',
    stroke: 'rgba(4,7,18,0.95)',
    strokeWidth: 5,
  });
  const pools = state.player.ward + state.player.mend;
  const shortfall = tollShortfall(state);
  const sub = shortfall > 0
    ? `WARD ${state.player.ward} + MEND ${state.player.mend} = ${pools} · SHORT ${shortfall}`
    : `WARD ${state.player.ward} + MEND ${state.player.mend} = ${pools} · TOLL ${state.toll}`;
  drawText(ctx, sub, 512, p.y + 58, {
    font: `900 20px ${FONT.ui}`,
    fill: shortfall > 0 ? COLORS.coral : '#fff1d2',
    align: 'center',
    stroke: 'rgba(4,7,18,0.9)',
    strokeWidth: 4,
  });
  const canPay = canPayToll(state);
  const split = state.tollSplit || defaultTollSplit(state);
  const payHover = ui.hover && ui.hover.type === 'tollPay';
  const refuseHover = ui.hover && ui.hover.type === 'tollRefuse';
  // PAY button.
  const payGrad = ctx.createLinearGradient(M.pay.x, M.pay.y, M.pay.x, M.pay.y + M.pay.h);
  if (canPay) {
    payGrad.addColorStop(0, '#fff0a8');
    payGrad.addColorStop(0.5, '#ffc84a');
    payGrad.addColorStop(1, '#e08a1e');
  } else {
    payGrad.addColorStop(0, '#33374f');
    payGrad.addColorStop(1, '#1c2038');
  }
  fillRoundRect(ctx, M.pay.x, M.pay.y, M.pay.w, M.pay.h, 14, payGrad, canPay ? '#fff6cf' : 'rgba(255,255,255,0.2)', payHover && canPay ? 3.5 : 2.4);
  const payText = canPay ? '#1a1020' : '#cfc8d8';
  drawText(ctx, `PAY TOLL ${state.toll}`, M.pay.x + M.pay.w / 2, M.pay.y + 26, {
    font: `900 24px ${FONT.ui}`, fill: payText, align: 'center', baseline: 'middle',
  });
  drawText(ctx, canPay ? `WARD ${split.wardPay} + MEND ${split.mendPay}` : `SHORT ${shortfall} — NEED ${shortfall} MORE`, M.pay.x + M.pay.w / 2, M.pay.y + 48, {
    font: `900 18px ${FONT.ui}`, fill: canPay ? 'rgba(26,16,32,0.85)' : '#ffb3a8', align: 'center', baseline: 'middle',
  });
  // REFUSE button.
  const refGrad = ctx.createLinearGradient(M.refuse.x, M.refuse.y, M.refuse.x, M.refuse.y + M.refuse.h);
  refGrad.addColorStop(0, '#6a2a3a');
  refGrad.addColorStop(1, '#3a1628');
  fillRoundRect(ctx, M.refuse.x, M.refuse.y, M.refuse.w, M.refuse.h, 14, refGrad, refuseHover ? '#ffd0b8' : '#ff8a6a', refuseHover ? 3.5 : 2.4);
  drawText(ctx, 'REFUSE', M.refuse.x + M.refuse.w / 2, M.refuse.y + 26, {
    font: `900 24px ${FONT.ui}`, fill: '#fff4d6', align: 'center', baseline: 'middle',
  });
  drawText(ctx, `Sable +${RULES.tollRefuseWard} ward · NEXT ${state.intent.then + RULES.tollRefuseNext}`, M.refuse.x + M.refuse.w / 2, M.refuse.y + 48, {
    font: `900 18px ${FONT.ui}`, fill: COLORS.gold, align: 'center', baseline: 'middle',
  });
  // Split controls: only when both pools are positive and the Toll is payable; otherwise auto-pay.
  const bothPools = canPay && state.player.ward > 0 && state.player.mend > 0;
  if (bothPools) {
    const leftHover = ui.hover && ui.hover.type === 'tollSplitLeft';
    const rightHover = ui.hover && ui.hover.type === 'tollSplitRight';
    fillRoundRect(ctx, M.splitLeft.x, M.splitLeft.y, M.splitLeft.w, M.splitLeft.h, 10, 'rgba(22,30,62,0.96)', leftHover ? '#fff1b8' : 'rgba(255,224,138,0.5)', leftHover ? 3 : 2);
    drawText(ctx, '◀', M.splitLeft.x + M.splitLeft.w / 2, M.splitLeft.y + 21, { font: `900 24px ${FONT.ui}`, fill: '#fff4d6', align: 'center', baseline: 'middle' });
    fillRoundRect(ctx, M.splitRight.x, M.splitRight.y, M.splitRight.w, M.splitRight.h, 10, 'rgba(22,30,62,0.96)', rightHover ? '#fff1b8' : 'rgba(255,224,138,0.5)', rightHover ? 3 : 2);
    drawText(ctx, '▶', M.splitRight.x + M.splitRight.w / 2, M.splitRight.y + 21, { font: `900 24px ${FONT.ui}`, fill: '#fff4d6', align: 'center', baseline: 'middle' });
    drawText(ctx, `SPLIT: WARD ${split.wardPay} + MEND ${split.mendPay}`, 512, 410, {
      font: `900 20px ${FONT.ui}`, fill: COLORS.cyan, align: 'center', stroke: 'rgba(4,7,18,0.9)', strokeWidth: 4,
    });
  } else if (canPay) {
    drawText(ctx, `AUTO-PAY: WARD ${split.wardPay} + MEND ${split.mendPay}`, 512, 410, {
      font: `900 20px ${FONT.ui}`, fill: COLORS.cyan, align: 'center', stroke: 'rgba(4,7,18,0.9)', strokeWidth: 4,
    });
  } else {
    drawText(ctx, `PAY DISABLED — SHORT ${shortfall}`, 512, 410, {
      font: `900 20px ${FONT.ui}`, fill: COLORS.coral, align: 'center', stroke: 'rgba(4,7,18,0.9)', strokeWidth: 4,
    });
  }
}

function drawActionButton(ctx, state, L, ui) {
  const action = getPrimaryAction(state);
  const b = L.actionButton;
  const hovered = ui.hover && ui.hover.type === 'action';
  const isEnd = action.kind === 'end';
  const isRing = action.kind === 'ring';
  const isOverburn = action.overburn;
  ctx.save();
  ctx.shadowColor = isEnd ? 'rgba(0,0,0,0.5)' : 'rgba(255,190,70,0.45)';
  ctx.shadowBlur = hovered ? 24 : 16;
  ctx.shadowOffsetY = 6;
  let grad;
  if (isEnd) {
    grad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
    grad.addColorStop(0, '#2b3152');
    grad.addColorStop(1, '#171c36');
  } else if (isOverburn) {
    grad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
    grad.addColorStop(0, '#ff8a6a');
    grad.addColorStop(1, '#d43b3b');
  } else {
    grad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
    grad.addColorStop(0, '#fff0a8');
    grad.addColorStop(0.5, '#ffc84a');
    grad.addColorStop(1, '#e08a1e');
  }
  fillRoundRect(ctx, b.x, b.y, b.w, b.h, 16, grad, isEnd ? 'rgba(255,224,138,0.55)' : '#fff6cf', hovered ? 3.5 : 2.5);
  ctx.restore();
  if (!isEnd) {
    fillRoundRect(ctx, b.x + 5, b.y + 5, b.w - 10, 12, 8, 'rgba(255,255,255,0.22)');
  }
  const textColor = isEnd ? '#fff4d6' : '#1a1020';
  const line1Font = fitText(ctx, action.line1, b.w - 24, `900 28px ${FONT.ui}`, 20);
  const line2Font = fitText(ctx, action.line2, b.w - 24, `900 21px ${FONT.ui}`, 18);
  drawText(ctx, action.line1, b.x + b.w / 2, b.y + 29, {
    font: line1Font,
    fill: textColor,
    align: 'center',
    baseline: 'middle',
    shadow: isEnd ? 'rgba(0,0,0,0.5)' : null,
  });
  drawText(ctx, action.line2, b.x + b.w / 2, b.y + 51, {
    font: line2Font,
    fill: isEnd ? '#ffd76a' : 'rgba(26,16,32,0.82)',
    align: 'center',
    baseline: 'middle',
  });
  if (isRing) {
    const pulse = 0.5 + 0.5 * Math.sin((ui.time || 0) * 0.006);
    ctx.save();
    ctx.globalAlpha = 0.35 + pulse * 0.3;
    strokeRoundRect(ctx, b.x - 4, b.y - 4, b.w + 8, b.h + 8, 19, '#fff1b8', 2.5);
    ctx.restore();
  }
}

function drawFloaters(ctx, ui) {
  if (!ui.animations || !ui.animations.floaters) return;
  for (const f of ui.animations.floaters) {
    const p = Math.max(0, Math.min(1, f.t));
    ctx.save();
    ctx.globalAlpha = 1 - p * 0.85;
    drawText(ctx, f.text, f.x, f.y - p * 42, {
      font: `900 ${f.size || 30}px ${FONT.ui}`,
      fill: f.color || COLORS.gold,
      align: 'center',
      stroke: 'rgba(4,7,18,0.95)',
      strokeWidth: 6,
      shadow: 'rgba(0,0,0,0.6)',
      shadowBlur: 6,
    });
    ctx.restore();
  }
}

export function drawDuelScreen(ctx, state, ui = {}) {
  const L = duelLayout();
  const time = ui.time || 0;
  drawBackdrop(ctx, time);
  drawRivalPlate(ctx, state, L);
  drawScoreAndBell(ctx, state, L, time);
  drawIntentBanner(ctx, state, L);
  drawOpponentHand(ctx, state, L);
  drawChipsRow(ctx, state, L, ui);
  drawChainRow(ctx, state, L, ui);
  drawHandFan(ctx, state, L, ui);
  drawBaseline(ctx, state, L);
  if (state.tollDue) drawTollModal(ctx, state, ui);
  else drawActionButton(ctx, state, L, ui);
  drawFloaters(ctx, ui);
  if (ui.animations && ui.animations.overburnFlash > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.5, ui.animations.overburnFlash * 0.5);
    ctx.fillStyle = '#ff3b3b';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.restore();
  }
}
