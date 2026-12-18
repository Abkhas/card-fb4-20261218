// Cover renderer: a live Sable's Toll duel staged as a five-block 1024x640 cover.
import { COLORS, FONT, RULES } from './config.js';
import { ACTIVE_RELICS } from './relics.js';
import { drawRivalPortrait } from './render-portraits.js';
import { drawCard } from './render-cards.js';
import { drawBackdrop } from './render-table.js';
import { tollShortfall, defaultTollSplit } from './toll.js';
import { isRingWindow } from './clock.js';
import {
  drawText, fillRoundRect, drawGlow, drawIcon, drawDiamond, fitText,
} from './draw-utils.js';

const TOP = { x: 8, y: 6, w: 1008, h: 92 };
const BELL = { x: 512, y: 204, r: 104 };
const TOLL_PANEL = { x: 650, y: 104, w: 362, h: 342 };
const BOTTOM = { x: 8, y: 448, w: 1008, h: 186 };

function drawTopBar(ctx, state) {
  const rival = state.rival;
  fillRoundRect(ctx, TOP.x, TOP.y, TOP.w, TOP.h, 16, 'rgba(8, 12, 30, 0.92)', 'rgba(255, 224, 138, 0.42)', 2);
  drawRivalPortrait(ctx, rival, 16, 14, 72);
  drawText(ctx, rival.name.toUpperCase(), 98, 30, {
    font: `900 22px ${FONT.ui}`,
    fill: '#fff4d6',
    stroke: 'rgba(4,7,18,0.9)',
    strokeWidth: 4,
  });
  // Life bar under the name.
  const bar = { x: 98, y: 40, w: 120, h: 10 };
  fillRoundRect(ctx, bar.x, bar.y, bar.w, bar.h, bar.h / 2, '#241a2b', 'rgba(255,255,255,0.18)', 1.5);
  const ratio = Math.max(0, Math.min(1, rival.hp / rival.maxHp));
  if (ratio > 0) {
    const fillW = Math.max(bar.h, bar.w * ratio);
    const grad = ctx.createLinearGradient(bar.x, bar.y, bar.x + bar.w, bar.y);
    grad.addColorStop(0, '#ff4f5e');
    grad.addColorStop(0.6, '#ff8a5c');
    grad.addColorStop(1, '#ffd166');
    fillRoundRect(ctx, bar.x, bar.y, fillW, bar.h, bar.h / 2, grad);
  }
  // Large life/ward chip.
  const chip = { x: 216, y: 32, w: 284, h: 50 };
  fillRoundRect(ctx, chip.x, chip.y, chip.w, chip.h, 14, 'rgba(30, 22, 48, 0.96)', 'rgba(255, 224, 138, 0.55)', 2);
  drawIcon(ctx, 'heart', chip.x + 16, chip.y + 25, 20, COLORS.coral);
  drawText(ctx, `${rival.hp}/${rival.maxHp}`, chip.x + 32, chip.y + 34, {
    font: `900 24px ${FONT.ui}`,
    fill: '#fff4d6',
    stroke: 'rgba(4,7,18,0.9)',
    strokeWidth: 4,
  });
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 224, 138, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(chip.x + 132, chip.y + 10);
  ctx.lineTo(chip.x + 132, chip.y + 40);
  ctx.stroke();
  ctx.restore();
  drawIcon(ctx, 'clasp', chip.x + 150, chip.y + 25, 20, COLORS.cyan);
  drawText(ctx, `WARD ${rival.ward}`, chip.x + 166, chip.y + 34, {
    font: `900 24px ${FONT.ui}`,
    fill: COLORS.cyan,
    stroke: 'rgba(4,7,18,0.9)',
    strokeWidth: 4,
  });
  // SABLE NEXT banner (>=28px, exact numbers).
  const b = { x: 508, y: 8, w: 500, h: 88 };
  const grad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
  grad.addColorStop(0, 'rgba(64, 22, 38, 0.97)');
  grad.addColorStop(1, 'rgba(22, 12, 34, 0.97)');
  fillRoundRect(ctx, b.x, b.y, b.w, b.h, 14, grad, '#ff9a6a', 2.5);
  const intent = state.intent;
  const baitParts = String(intent.baitText || '').split(', ');
  const line1 = `SABLE NEXT: ${baitParts[0]}${baitParts.length > 1 ? ',' : ''}`;
  const line2 = `${baitParts.length > 1 ? `${baitParts.slice(1).join(', ')} — ` : ''}THEN hits ${intent.then}`;
  drawText(ctx, line1, b.x + 16, b.y + 36, {
    font: `900 28px ${FONT.ui}`,
    fill: '#ffe6cf',
    stroke: 'rgba(8,6,16,0.95)',
    strokeWidth: 5,
    shadow: 'rgba(0,0,0,0.6)',
    shadowBlur: 4,
  });
  drawText(ctx, line2, b.x + 16, b.y + 74, {
    font: `900 28px ${FONT.ui}`,
    fill: COLORS.gold,
    stroke: 'rgba(8,6,16,0.95)',
    strokeWidth: 5,
    shadow: 'rgba(0,0,0,0.6)',
    shadowBlur: 4,
  });
}

function drawBellMedallion(ctx, state, time = 0) {
  const { x: cx, y: cy, r } = BELL;
  const due = state.tollDue;
  const pulse = 0.5 + 0.5 * Math.sin(time * 0.004 + 1.2);
  drawGlow(ctx, cx, cy, r + 56, due ? '#ffb347' : '#ffd76a', due ? 0.34 + pulse * 0.12 : 0.2);
  // Outer brass ring.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 7;
  const ringGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  ringGrad.addColorStop(0, '#fff0b8');
  ringGrad.addColorStop(0.35, '#e0a93f');
  ringGrad.addColorStop(0.7, '#8f5a1e');
  ringGrad.addColorStop(1, '#f3cf7a');
  ctx.beginPath();
  ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
  ctx.fillStyle = ringGrad;
  ctx.fill();
  ctx.restore();
  // Tick marks.
  for (let i = 0; i < 24; i += 1) {
    const angle = (i / 24) * Math.PI * 2 - Math.PI / 2;
    const major = i % 6 === 0;
    const r1 = r - (major ? 12 : 6);
    const r2 = r + 2;
    ctx.strokeStyle = major ? '#3a2410' : 'rgba(58,36,16,0.65)';
    ctx.lineWidth = major ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
    ctx.lineTo(cx + Math.cos(angle) * r2, cy + Math.sin(angle) * r2);
    ctx.stroke();
  }
  // Inner dial.
  const inner = ctx.createRadialGradient(cx - 20, cy - 28, 4, cx, cy, r);
  inner.addColorStop(0, due ? '#3a1c24' : '#2b2440');
  inner.addColorStop(1, '#080d1e');
  ctx.beginPath();
  ctx.arc(cx, cy, r - 8, 0, Math.PI * 2);
  ctx.fillStyle = inner;
  ctx.fill();
  ctx.strokeStyle = due ? 'rgba(255, 170, 90, 0.75)' : 'rgba(255,224,138,0.5)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Bell mark at the top of the medallion.
  drawIcon(ctx, 'bell', cx, cy - 74, 26, COLORS.gold);
  // TOLL label.
  drawText(ctx, 'TOLL', cx, cy - 40, {
    font: `900 26px ${FONT.ui}`,
    fill: COLORS.gold,
    align: 'center',
    stroke: 'rgba(4,7,18,0.9)',
    strokeWidth: 5,
  });
  // Giant Toll numeral (>=72px).
  const numGrad = ctx.createLinearGradient(0, cy - 20, 0, cy + 64);
  numGrad.addColorStop(0, '#fff8e0');
  numGrad.addColorStop(0.55, '#ffe08a');
  numGrad.addColorStop(1, '#ffb347');
  drawText(ctx, state.toll, cx, cy + 22, {
    font: `900 112px ${FONT.display}`,
    fill: numGrad,
    align: 'center',
    baseline: 'middle',
    stroke: 'rgba(12,8,20,0.95)',
    strokeWidth: 11,
    shadow: 'rgba(0,0,0,0.65)',
    shadowBlur: 12,
    shadowY: 6,
  });
  // TOLL DUE label (>=24px).
  drawText(ctx, due ? 'TOLL DUE' : 'TOLL PAID', cx, cy + 86, {
    font: `900 24px ${FONT.ui}`,
    fill: due ? '#ffd76a' : COLORS.lime,
    align: 'center',
    stroke: 'rgba(4,7,18,0.95)',
    strokeWidth: 5,
  });
  // Clapper knob.
  ctx.beginPath();
  ctx.arc(cx, cy + r + 6, 9, 0, Math.PI * 2);
  ctx.fillStyle = '#e0a93f';
  ctx.fill();
  ctx.strokeStyle = '#3a2410';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Bell value pill below the medallion.
  const pill = { x: cx - 104, y: cy + r + 14, w: 208, h: 30 };
  fillRoundRect(ctx, pill.x, pill.y, pill.w, pill.h, 15, 'rgba(8, 12, 30, 0.92)', 'rgba(255, 224, 138, 0.4)', 1.8);
  const inWindow = isRingWindow(state.bell);
  drawText(ctx, `BELL ${state.bell} · RING 1–3`, cx, pill.y + 22, {
    font: `900 22px ${FONT.ui}`,
    fill: inWindow ? '#fff1b8' : '#cbbf9c',
    align: 'center',
    stroke: 'rgba(4,7,18,0.9)',
    strokeWidth: 4,
  });
}

function drawChainBand(ctx, state) {
  const cards = state.chain.slice(0, 3);
  const w = 118;
  const h = 164;
  const gap = 14;
  const total = cards.length * w + Math.max(0, cards.length - 1) * gap;
  const startX = 24 + Math.max(0, (300 - total) / 2);
  cards.forEach((card, index) => {
    drawCard(ctx, card, startX + index * (w + gap), 140, w, h, { glow: index === cards.length - 1 });
  });
  const line = state.lastArithmetic || 'CHAIN +3 · TWIN +4';
  const band = { x: 24, y: 360, w: 612, h: 48 };
  fillRoundRect(ctx, band.x, band.y, band.w, band.h, 14, 'rgba(6, 10, 24, 0.82)', 'rgba(255, 224, 138, 0.3)', 1.6);
  const font = fitText(ctx, line, band.w - 28, `900 34px ${FONT.ui}`, 32);
  drawText(ctx, line, band.x + band.w / 2, band.y + 34, {
    font,
    fill: '#fff4d6',
    align: 'center',
    stroke: 'rgba(4,7,18,0.95)',
    strokeWidth: 6,
    shadow: 'rgba(0,0,0,0.55)',
    shadowBlur: 4,
  });
}

function drawOptionNumber(ctx, x, y, n, color) {
  ctx.beginPath();
  ctx.arc(x, y, 16, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(8, 12, 30, 0.95)';
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  drawText(ctx, n, x, y + 1, {
    font: `900 22px ${FONT.ui}`,
    fill: color,
    align: 'center',
    baseline: 'middle',
  });
}

function drawTollPanel(ctx, state) {
  const panel = TOLL_PANEL;
  fillRoundRect(ctx, panel.x, panel.y, panel.w, panel.h, 16, 'rgba(8, 12, 30, 0.94)', 'rgba(255, 224, 138, 0.42)', 2);
  const title = state.tollRefusals > 0 ? `TOLL DUE · ${state.tollRefusals} REFUSED` : 'TOLL DUE — CHOOSE';
  drawText(ctx, title, panel.x + 16, panel.y + 30, {
    font: `900 24px ${FONT.ui}`,
    fill: COLORS.gold,
    stroke: 'rgba(4,7,18,0.9)',
    strokeWidth: 4,
  });
  const steal = state.chainTotal + (state.mods.ringDamage || 0);
  const toll = state.toll;
  const split = state.tollSplit || defaultTollSplit(state);
  const shortfall = tollShortfall(state);
  const nextThen = state.intent.then + RULES.tollRefuseNext;
  const options = [
    {
      n: 1, y: 148, h: 82, active: false, color: COLORS.cyan,
      lines: [
        { text: `RING — steal ${steal}`, font: `900 26px ${FONT.ui}`, fill: '#fff4d6' },
        { text: 'Toll +1', font: `900 24px ${FONT.ui}`, fill: COLORS.gold },
      ],
    },
    {
      n: 2, y: 238, h: 96, active: true, color: COLORS.gold,
      lines: [
        { text: `PAY TOLL ${toll}`, font: `900 28px ${FONT.ui}`, fill: '#fff4d6' },
        shortfall > 0
          ? { text: `SHORT ${shortfall} — PAY DISABLED`, font: `900 24px ${FONT.ui}`, fill: COLORS.coral }
          : { text: `WARD ${split.wardPay} + MEND ${split.mendPay}`, font: `900 24px ${FONT.ui}`, fill: COLORS.cyan },
      ],
    },
    {
      n: 3, y: 342, h: 96, active: true, color: '#ff9a6a',
      lines: [
        { text: 'REFUSE', font: `900 26px ${FONT.ui}`, fill: '#fff4d6' },
        { text: `Sable +${RULES.tollRefuseWard} ward`, font: `900 24px ${FONT.ui}`, fill: COLORS.cyan },
        { text: `NEXT hits ${nextThen}`, font: `900 24px ${FONT.ui}`, fill: COLORS.gold },
      ],
    },
  ];
  for (const opt of options) {
    const box = { x: panel.x + 10, y: opt.y, w: panel.w - 20, h: opt.h };
    const fill = opt.active ? 'rgba(32, 24, 54, 0.96)' : 'rgba(14, 20, 42, 0.82)';
    fillRoundRect(ctx, box.x, box.y, box.w, box.h, 13, fill, opt.active ? opt.color : 'rgba(255,255,255,0.18)', opt.active ? 2.4 : 1.4);
    drawOptionNumber(ctx, box.x + 26, box.y + 30, opt.n, opt.color);
    opt.lines.forEach((line, index) => {
      drawText(ctx, line.text, box.x + 52, box.y + 36 + index * 26, {
        font: line.font,
        fill: line.fill,
        stroke: 'rgba(4,7,18,0.9)',
        strokeWidth: 4,
      });
    });
  }
}

function drawBottomBar(ctx, state) {
  fillRoundRect(ctx, BOTTOM.x, BOTTOM.y, BOTTOM.w, BOTTOM.h, 16, 'rgba(6, 10, 24, 0.78)', 'rgba(255, 224, 138, 0.22)', 1.4);
  // Hand: 8 compact two-ended cards; all card text is >=20px.
  const hand = state.hand.slice(0, 8);
  hand.forEach((card, index) => {
    drawCard(ctx, card, 16 + index * 88, 474, 82, 116, {});
  });
  // Life / score / energy line.
  drawIcon(ctx, 'heart', 20, 616, 18, COLORS.coral);
  drawText(ctx, `LIFE ${state.player.hp}/${state.player.maxHp}`, 36, 624, {
    font: `900 20px ${FONT.ui}`,
    fill: '#fff4d6',
    stroke: 'rgba(4,7,18,0.9)',
    strokeWidth: 4,
  });
  const bar = { x: 150, y: 614, w: 100, h: 10 };
  fillRoundRect(ctx, bar.x, bar.y, bar.w, bar.h, bar.h / 2, '#231a2b', 'rgba(255,255,255,0.18)', 1.5);
  const ratio = Math.max(0, Math.min(1, state.player.hp / state.player.maxHp));
  if (ratio > 0) {
    const fillW = Math.max(bar.h, bar.w * ratio);
    const grad = ctx.createLinearGradient(bar.x, bar.y, bar.x + bar.w, bar.y);
    grad.addColorStop(0, '#57d97a');
    grad.addColorStop(0.6, '#9be85a');
    grad.addColorStop(1, '#ffe08a');
    fillRoundRect(ctx, bar.x, bar.y, fillW, bar.h, bar.h / 2, grad);
  }
  drawText(ctx, `SCORE ${state.score} · ROUND ${state.turn}`, 270, 624, {
    font: `900 20px ${FONT.ui}`,
    fill: '#fff4d6',
    stroke: 'rgba(4,7,18,0.9)',
    strokeWidth: 4,
  });
  drawText(ctx, `ENERGY ${state.energy}/${state.maxEnergy}`, 486, 624, {
    font: `900 20px ${FONT.ui}`,
    fill: '#fff4d6',
    stroke: 'rgba(4,7,18,0.9)',
    strokeWidth: 4,
  });
  for (let i = 0; i < state.maxEnergy; i += 1) {
    const cx = 608 + i * 18;
    const filled = i < state.energy;
    drawDiamond(ctx, cx, 618, 7, filled ? COLORS.gold : 'rgba(255,255,255,0.08)', filled ? '#fff1b8' : 'rgba(255,224,138,0.35)', 1.5);
  }
  // Right tool + pool panel.
  const panel = { x: 724, y: 454, w: 288, h: 176 };
  fillRoundRect(ctx, panel.x, panel.y, panel.w, panel.h, 14, 'rgba(12, 18, 40, 0.92)', 'rgba(255, 224, 138, 0.28)', 1.6);
  const chips = [
    { x: 734, y: 462, relic: ACTIVE_RELICS[0], color: COLORS.lime },
    { x: 874, y: 462, relic: ACTIVE_RELICS[1], color: COLORS.cyan },
    { x: 734, y: 510, relic: ACTIVE_RELICS[2], color: COLORS.coral },
    { x: 874, y: 510, relic: ACTIVE_RELICS[3], color: COLORS.gold },
  ];
  for (const chip of chips) {
    fillRoundRect(ctx, chip.x, chip.y, 132, 42, 11, 'rgba(22, 30, 62, 0.96)', 'rgba(255, 224, 138, 0.45)', 1.6);
    drawIcon(ctx, chip.relic.icon, chip.x + 16, chip.y + 21, 16, chip.color);
    drawText(ctx, chip.relic.verb, chip.x + 30, chip.y + 28, {
      font: `900 20px ${FONT.ui}`,
      fill: '#fff4d6',
      stroke: 'rgba(4,7,18,0.85)',
      strokeWidth: 3,
    });
    drawDiamond(ctx, chip.x + 100, chip.y + 21, 5, chip.color);
    drawText(ctx, chip.relic.price, chip.x + 109, chip.y + 28, {
      font: `900 20px ${FONT.ui}`,
      fill: chip.color,
      stroke: 'rgba(4,7,18,0.9)',
      strokeWidth: 3,
    });
  }
  // Ward / Mend pool chips.
  const pools = [
    { x: 734, label: `WARD ${state.player.ward}`, color: COLORS.cyan, icon: 'clasp' },
    { x: 874, label: `MEND ${state.player.mend}`, color: COLORS.coral, icon: 'salve' },
  ];
  for (const pool of pools) {
    fillRoundRect(ctx, pool.x, 562, 132, 38, 11, 'rgba(30, 22, 48, 0.96)', pool.color, 2);
    drawIcon(ctx, pool.icon, pool.x + 18, 581, 18, pool.color);
    drawText(ctx, pool.label, pool.x + 34, 589, {
      font: `900 22px ${FONT.ui}`,
      fill: pool.color,
      stroke: 'rgba(4,7,18,0.9)',
      strokeWidth: 4,
    });
  }
  drawText(ctx, 'WARD + MEND PAY THE TOLL', 868, 620, {
    font: `900 20px ${FONT.ui}`,
    fill: '#fff1d2',
    align: 'center',
    stroke: 'rgba(4,7,18,0.9)',
    strokeWidth: 4,
  });
}

export function drawCoverScreen(ctx, state, ui = {}) {
  drawBackdrop(ctx, ui.time || 0);
  drawTopBar(ctx, state);
  drawBellMedallion(ctx, state, ui.time || 0);
  drawChainBand(ctx, state);
  drawTollPanel(ctx, state);
  drawBottomBar(ctx, state);
}
