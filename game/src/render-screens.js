// Title/campaign, reward draft and victory/defeat result screens.
import { COLORS, FONT, VIEW_H, VIEW_W } from './config.js';
import { RIVALS } from './rivals.js';
import { RELICS } from './relics.js';
import { CONTRACTS, contractsForRival } from './contracts.js';
import { drawBackdrop } from './render-table.js';
import { drawRivalPortrait } from './render-portraits.js';
import { drawCard, drawCardBack } from './render-cards.js';
import { titleLayout, draftLayout, resultLayout } from './layout.js';
import {
  drawText, drawPanel, fillRoundRect, strokeRoundRect, drawGlow, drawIcon,
  drawDiamond, drawStar, drawGearRing, fitText, wrapText, measureText,
} from './draw-utils.js';

function drawTitleLogo(ctx, x, y) {
  const grad = ctx.createLinearGradient(0, y - 78, 0, y + 10);
  grad.addColorStop(0, '#fff6d8');
  grad.addColorStop(0.45, '#ffd76a');
  grad.addColorStop(1, '#d98a1f');
  drawText(ctx, 'BELLBOUND', x, y, {
    font: `900 94px ${FONT.display}`,
    fill: grad,
    stroke: 'rgba(8,6,18,0.96)',
    strokeWidth: 11,
    shadow: 'rgba(0,0,0,0.65)',
    shadowBlur: 16,
    shadowY: 7,
  });
  drawText(ctx, 'A DUEL OF TWO-ENDED HOURS', x + 4, y + 36, {
    font: `900 22px ${FONT.ui}`,
    fill: '#ffe8b8',
    stroke: 'rgba(8,6,18,0.9)',
    strokeWidth: 4,
  });
  // Bell mark to the left of the title.
  drawGlow(ctx, 34, y - 42, 52, '#ffd76a', 0.35);
  drawIcon(ctx, 'bell', 34, y - 42, 44, COLORS.gold);
  ctx.strokeStyle = 'rgba(255,224,138,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y + 52);
  ctx.lineTo(x + 560, y + 52);
  ctx.stroke();
}

function drawScaleCounts(ctx, counts, x, y) {
  const cells = [
    { n: counts.cards, label: 'CARDS' },
    { n: counts.rivals, label: 'RIVALS' },
    { n: counts.contracts, label: 'CONTRACTS' },
    { n: counts.relics, label: 'RELICS' },
  ];
  cells.forEach((cell, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const cx = x + col * 140;
    const cy = y + row * 72;
    drawText(ctx, cell.n, cx, cy, {
      font: `900 48px ${FONT.display}`,
      fill: COLORS.gold,
      stroke: 'rgba(8,6,18,0.95)',
      strokeWidth: 6,
      shadow: 'rgba(0,0,0,0.5)',
      shadowBlur: 6,
    });
    drawText(ctx, cell.label, cx + 2, cy + 22, {
      font: `900 20px ${FONT.ui}`,
      fill: '#fff4d6',
      stroke: 'rgba(8,6,18,0.9)',
      strokeWidth: 3,
    });
  });
}

export function drawTitleScreen(ctx, campaign, ui = {}) {
  const L = titleLayout();
  drawBackdrop(ctx, ui.time || 0);
  // Large faint bell emblem behind the title.
  drawGlow(ctx, 300, 110, 260, '#ffcf6a', 0.14);
  drawGearRing(ctx, 512, 320, 360, 36, '#ffe08a', 0.05, 2);
  drawTitleLogo(ctx, L.title.x, L.title.y);
  drawScaleCounts(ctx, { cards: 144, rivals: RIVALS.length, contracts: CONTRACTS.length, relics: RELICS.length }, 736, 78);
  // Campaign ladder.
  const lad = L.ladder;
  drawPanel(ctx, lad.x, lad.y, lad.w, lad.h, { r: 18, fill: 'rgba(7,12,30,0.82)', stroke: 'rgba(255,224,138,0.34)' });
  drawText(ctx, 'THE TWELVE TOLLS', lad.x + 20, lad.y + 32, {
    font: `900 24px ${FONT.ui}`,
    fill: COLORS.gold,
    stroke: 'rgba(4,7,18,0.9)',
    strokeWidth: 4,
  });
  drawText(ctx, `${campaign.wins} / ${RIVALS.length} CLEARED`, lad.x + lad.w - 20, lad.y + 32, {
    font: `900 20px ${FONT.ui}`,
    fill: '#fff4d6',
    align: 'right',
  });
  const gridX = lad.x + 18;
  const gridY = lad.y + 48;
  const cellW = 239;
  const cellH = 39;
  const gapX = 6;
  const gapY = 3;
  RIVALS.forEach((rival, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const x = gridX + col * (cellW + gapX);
    const y = gridY + row * (cellH + gapY);
    const cleared = index < campaign.wins;
    const current = index === campaign.rivalIndex;
    const locked = index > campaign.rivalIndex;
    const fill = current ? 'rgba(80, 34, 48, 0.92)' : cleared ? 'rgba(28, 54, 58, 0.78)' : 'rgba(14, 20, 44, 0.72)';
    const stroke = current ? '#ff9a6a' : cleared ? 'rgba(155,232,90,0.5)' : 'rgba(255,255,255,0.12)';
    fillRoundRect(ctx, x, y, cellW, cellH, 9, fill, stroke, current ? 2.2 : 1.2);
    drawRivalPortrait(ctx, rival, x + 4, y + 4, 31, { dim: locked, frame: false });
    const nameFont = fitText(ctx, rival.name.toUpperCase(), cellW - 68, `900 16px ${FONT.ui}`, 11);
    drawText(ctx, rival.name.toUpperCase(), x + 40, y + 25, {
      font: nameFont,
      fill: locked ? '#8f8a9c' : '#fff4d6',
      stroke: 'rgba(4,7,18,0.85)',
      strokeWidth: 3,
    });
    if (cleared) drawIcon(ctx, 'check', x + cellW - 16, y + 19, 14, COLORS.lime);
    else if (locked) drawIcon(ctx, 'lock', x + cellW - 16, y + 19, 13, '#77738a');
    else drawStar(ctx, x + cellW - 16, y + 19, 8, 3.6, 5, COLORS.gold);
  });
  // How to play + priced verbs.
  const how = L.howto;
  drawPanel(ctx, how.x, how.y, how.w, how.h, { r: 18, fill: 'rgba(7,12,30,0.82)', stroke: 'rgba(255,224,138,0.34)' });
  drawText(ctx, 'HOW TO PLAY', how.x + 20, how.y + 32, {
    font: `900 24px ${FONT.ui}`,
    fill: COLORS.gold,
    stroke: 'rgba(4,7,18,0.9)',
    strokeWidth: 4,
  });
  const howText = 'Flip Hours, chain suits +3, twin +4. Bell 1–3: RING steals the chain total, resets Bell 6, Toll +1. TOLL DUE: PAY from Ward+Mend or REFUSE — Sable +6 Ward, NEXT +2.';
  const lines = wrapText(ctx, howText, how.w - 40, `bold 18px ${FONT.ui}`);
  lines.slice(0, 5).forEach((line, index) => {
    drawText(ctx, line, how.x + 20, how.y + 58 + index * 20, {
      font: `bold 18px ${FONT.ui}`,
      fill: '#fff1d2',
    });
  });
  const verbs = [
    ['RING 1', 'Bell 1–3: steal total, Bell → 6, Toll +1', COLORS.gold],
    ['TOLL DUE', 'blocks actions until PAY or REFUSE', '#ff9a6a'],
    ['PAY', 'spend Ward+Mend equal to Toll; Toll → 0', COLORS.cyan],
    ['REFUSE', 'Sable +6 Ward, NEXT +2; debt stays', COLORS.coral],
    ['WARD / MEND', '1 energy: +2 pool each', COLORS.lime],
  ];
  const verbY = how.y + 176;
  verbs.forEach(([verb, consequence, color], index) => {
    const y = verbY + index * 24;
    drawDiamond(ctx, how.x + 26, y - 6, 6, color);
    drawText(ctx, verb, how.x + 40, y, {
      font: `900 17px ${FONT.ui}`,
      fill: color,
      stroke: 'rgba(4,7,18,0.85)',
      strokeWidth: 3,
    });
    const vw = measureText(ctx, verb, `900 17px ${FONT.ui}`);
    const consequenceFont = fitText(ctx, `— ${consequence}`, how.w - 58 - vw, `bold 16px ${FONT.ui}`, 13);
    drawText(ctx, `— ${consequence}`, how.x + 44 + vw, y, {
      font: consequenceFont,
      fill: '#f4ead4',
    });
  });
  // Footer call to action.
  const current = campaign.rivalIndex < RIVALS.length ? RIVALS[campaign.rivalIndex] : null;
  const footerText = current ? `CLICK ${current.name.toUpperCase()} TO DUEL  ·  BOT 12/12` : 'CAMPAIGN CLEARED  ·  BOT 12/12';
  const pillW = Math.min(720, measureText(ctx, footerText, `900 22px ${FONT.ui}`) + 56);
  fillRoundRect(ctx, 512 - pillW / 2, 584, pillW, 44, 22, 'rgba(255,207,106,0.14)', 'rgba(255,224,138,0.55)', 2);
  drawText(ctx, footerText, 512, 606, {
    font: `900 22px ${FONT.ui}`,
    fill: COLORS.gold,
    align: 'center',
    baseline: 'middle',
    stroke: 'rgba(4,7,18,0.9)',
    strokeWidth: 4,
  });
}

export function drawDraftScreen(ctx, draft, ui = {}) {
  const L = draftLayout();
  drawBackdrop(ctx, ui.time || 0);
  drawGlow(ctx, 512, 230, 340, '#ffcf6a', 0.12);
  drawText(ctx, 'REWARD DRAFT', L.heading.x, L.heading.y, {
    font: `900 48px ${FONT.display}`,
    fill: COLORS.gold,
    align: 'center',
    stroke: 'rgba(8,6,18,0.96)',
    strokeWidth: 8,
    shadow: 'rgba(0,0,0,0.6)',
    shadowBlur: 10,
  });
  const sub = draft.defeatedName ? `CHOOSE 1 OF 3  ·  ${draft.defeatedName.toUpperCase()} BROKEN` : 'CHOOSE 1 OF 3  ·  ADD IT TO YOUR DECK';
  drawText(ctx, sub, L.sub.x, L.sub.y, {
    font: `900 20px ${FONT.ui}`,
    fill: '#fff1d2',
    align: 'center',
    stroke: 'rgba(4,7,18,0.9)',
    strokeWidth: 4,
  });
  draft.options.forEach((card, index) => {
    const rect = L.cards[index];
    const hovered = ui.hover && ui.hover.type === 'draft' && ui.hover.index === index;
    drawCard(ctx, card, rect.x, rect.y, rect.w, rect.h, {
      showName: true,
      selected: hovered,
      lift: hovered ? 8 : 0,
      glow: hovered,
      rotation: index === 1 ? 0 : index === 0 ? -0.012 : 0.012,
    });
  });
  // Combo rule strip.
  const combo = draft.combo || { line: '6 + 6 + 4 + CHAIN +6 + TWIN +4 = 26', label: 'TWIN MELD + CHAIN' };
  drawPanel(ctx, 150, L.combo.y, L.combo.w, L.combo.h, { r: 12, fill: 'rgba(7,12,30,0.86)', stroke: 'rgba(155,232,90,0.45)', lineWidth: 1.8 });
  drawText(ctx, combo.label, 170, L.combo.y + 27, {
    font: `900 18px ${FONT.ui}`,
    fill: COLORS.lime,
    stroke: 'rgba(4,7,18,0.9)',
    strokeWidth: 3,
  });
  const comboFont = fitText(ctx, combo.line, 480, `900 24px ${FONT.ui}`, 20);
  drawText(ctx, combo.line, 850, L.combo.y + 29, {
    font: comboFont,
    fill: '#fff4d6',
    align: 'right',
    stroke: 'rgba(4,7,18,0.95)',
    strokeWidth: 5,
  });
  // Next rival strip.
  const next = draft.nextRival;
  if (next) {
    drawPanel(ctx, 150, L.next.y, L.next.w, L.next.h, { r: 12, fill: 'rgba(36,16,34,0.88)', stroke: 'rgba(255,138,92,0.5)', lineWidth: 1.8 });
    drawRivalPortrait(ctx, next, 160, L.next.y + 6, 40);
    drawText(ctx, `NEXT: ${next.name.toUpperCase()}`, 212, L.next.y + 22, {
      font: `900 20px ${FONT.ui}`,
      fill: '#ffe6cf',
      stroke: 'rgba(4,7,18,0.9)',
      strokeWidth: 4,
    });
    const intentLine = draft.nextIntent ? draft.nextIntent.shortText : '';
    const intentFont = fitText(ctx, intentLine, 640, `900 18px ${FONT.ui}`, 14);
    drawText(ctx, intentLine, 212, L.next.y + 43, {
      font: intentFont,
      fill: COLORS.gold,
      stroke: 'rgba(4,7,18,0.9)',
      strokeWidth: 4,
    });
  }
  // Contracts panel: the next rival's three contracts and the campaign total.
  const contracts = draft.contracts
    || (next ? contractsForRival(RIVALS.indexOf(next)) : []);
  const cleared = draft.contractsCleared ?? 0;
  const total = draft.contractsTotal ?? CONTRACTS.length;
  const cp = L.contracts;
  drawPanel(ctx, 150, cp.y, cp.w, cp.h, { r: 12, fill: 'rgba(7,12,30,0.88)', stroke: 'rgba(56,214,245,0.45)', lineWidth: 1.8 });
  const nextName = next ? next.name.toUpperCase() : 'NEXT RIVAL';
  drawText(ctx, `NEXT CONTRACTS — ${nextName}  ·  ${cleared}/${total} CLEARED`, 170, cp.y + 24, {
    font: `900 19px ${FONT.ui}`,
    fill: COLORS.cyan,
    stroke: 'rgba(4,7,18,0.9)',
    strokeWidth: 3,
  });
  contracts.slice(0, 3).forEach((contract, index) => {
    const y = cp.y + 48 + index * 20;
    drawDiamond(ctx, 178, y - 6, 5, COLORS.lime);
    drawText(ctx, contract.title, 192, y, {
      font: `900 17px ${FONT.ui}`,
      fill: '#fff4d6',
      stroke: 'rgba(4,7,18,0.9)',
      strokeWidth: 3,
    });
    const titleW = measureText(ctx, contract.title, `900 17px ${FONT.ui}`);
    drawText(ctx, `— ${contract.desc}`, 192 + titleW + 8, y, {
      font: `bold 16px ${FONT.ui}`,
      fill: '#f4ead4',
    });
  });
  drawText(ctx, 'CLICK A CARD TO TAKE IT  ·  BOT 12/12', L.footer.x, L.footer.y, {
    font: `900 20px ${FONT.ui}`,
    fill: '#fff1d2',
    align: 'center',
    stroke: 'rgba(4,7,18,0.9)',
    strokeWidth: 4,
  });
}

function drawGradeStamp(ctx, cx, cy, radius, grade, color, flourish = 1) {
  const scale = 0.7 + 0.3 * Math.min(1, flourish);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  drawGlow(ctx, 0, 0, radius * 1.5, color, 0.35);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  const grad = ctx.createRadialGradient(-radius * 0.3, -radius * 0.35, 2, 0, 0, radius);
  grad.addColorStop(0, 'rgba(44, 40, 70, 0.98)');
  grad.addColorStop(1, 'rgba(10, 12, 30, 0.98)');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, radius - 8, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();
  drawText(ctx, grade, 0, 4, {
    font: `900 ${Math.round(radius * 1.28)}px ${FONT.display}`,
    fill: color,
    align: 'center',
    baseline: 'middle',
    stroke: 'rgba(6,8,20,0.95)',
    strokeWidth: 7,
    shadow: 'rgba(0,0,0,0.55)',
    shadowBlur: 6,
  });
  drawText(ctx, 'GRADE', 0, radius * 0.58, {
    font: `900 14px ${FONT.ui}`,
    fill: '#fff1d2',
    align: 'center',
  });
  ctx.restore();
}

function drawConfetti(ctx, cx, cy, color, progress = 1) {
  if (progress >= 1) return;
  const count = 26;
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + i * 0.31;
    const dist = 40 + progress * (120 + (i % 5) * 18);
    const x = cx + Math.cos(angle) * dist;
    const y = cy + Math.sin(angle) * dist * 0.55 + progress * 30;
    ctx.save();
    ctx.globalAlpha = 1 - progress;
    ctx.translate(x, y);
    ctx.rotate(angle + progress * 5);
    ctx.fillStyle = i % 3 === 0 ? '#fff1b8' : i % 3 === 1 ? color : '#ff8a5c';
    ctx.fillRect(-4, -2, 8, 4);
    ctx.restore();
  }
}

function drawResultPanel(ctx, state, x, y, w, h, options = {}) {
  const { kind, rewardCard = null, keyCards = [], contracts = [], flourish = 1, full = false, onButton = null } = options;
  const isVictory = kind === 'victory';
  const s = 1;
  const cx = x + w / 2;
  const top = y;
  ctx.save();
  // Panel background.
  const bg = ctx.createLinearGradient(x, y, x + w, y + h);
  if (isVictory) {
    bg.addColorStop(0, '#0e1a38');
    bg.addColorStop(0.55, '#1c2148');
    bg.addColorStop(1, '#0a1024');
  } else {
    bg.addColorStop(0, '#1c1028');
    bg.addColorStop(0.55, '#2a1228');
    bg.addColorStop(1, '#0a0c1c');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  drawGlow(ctx, cx, top + 110 * s, 240 * s, isVictory ? '#ffd76a' : '#ff5a6a', 0.22);
  drawGearRing(ctx, cx, top + 110 * s, 150 * s, 22, isVictory ? '#ffe08a' : '#ff8a8a', 0.08, 2);
  // Heading.
  const heading = isVictory ? 'VICTORY' : 'DEFEAT';
  const headingColor = isVictory ? COLORS.gold : '#ff8a8a';
  drawText(ctx, heading, cx, top + 104 * s, {
    font: `900 ${Math.round(74 * s)}px ${FONT.display}`,
    fill: headingColor,
    align: 'center',
    stroke: 'rgba(6,8,20,0.96)',
    strokeWidth: 9 * s,
    shadow: 'rgba(0,0,0,0.65)',
    shadowBlur: 12,
    shadowY: 5,
  });
  drawConfetti(ctx, cx, top + 92 * s, headingColor, isVictory ? flourish : 1);
  const rival = state.rival;
  const sub = isVictory ? `${rival.name.toUpperCase()} BROKEN` : `${rival.name.toUpperCase()} WINS`;
  drawText(ctx, sub, cx, top + 142 * s, {
    font: `900 ${Math.round(21 * s)}px ${FONT.ui}`,
    fill: '#fff1d2',
    align: 'center',
    stroke: 'rgba(4,7,18,0.9)',
    strokeWidth: 4,
  });
  // Grade stamp.
  const gradeColor = isVictory ? COLORS.gold : '#ff8a8a';
  drawGradeStamp(ctx, cx, top + 238 * s, 58 * s, state.grade || (isVictory ? 'A' : 'C'), gradeColor, flourish);
  // Score line.
  const scoreLabel = isVictory ? `SCORE ${state.finalScore.toLocaleString('en-US')}` : `KEPT 20%  ·  ${state.finalScore.toLocaleString('en-US')}`;
  drawText(ctx, scoreLabel, cx, top + 342 * s, {
    font: `900 ${Math.round(34 * s)}px ${FONT.ui}`,
    fill: isVictory ? '#fff4d6' : '#ffd6d6',
    align: 'center',
    stroke: 'rgba(4,7,18,0.95)',
    strokeWidth: 6,
    shadow: 'rgba(0,0,0,0.55)',
    shadowBlur: 5,
  });
  if (isVictory) {
    drawText(ctx, `REWARD +${state.reward}`, cx, top + 376 * s, {
      font: `900 ${Math.round(21 * s)}px ${FONT.ui}`,
      fill: COLORS.gold,
      align: 'center',
      stroke: 'rgba(4,7,18,0.9)',
      strokeWidth: 4,
    });
    drawText(ctx, 'REWARD DRAFT', cx, top + 408 * s, {
      font: `900 ${Math.round(21 * s)}px ${FONT.ui}`,
      fill: '#fff1d2',
      align: 'center',
    });
    if (rewardCard) {
      const cw = 86;
      const ch = 120;
      drawCard(ctx, rewardCard, cx - cw / 2, top + 420, cw, ch, { showName: false, glow: true });
      drawText(ctx, `REWARD: ${rewardCard.name.toUpperCase()}`, cx, top + 560, {
        font: `900 18px ${FONT.ui}`,
        fill: COLORS.gold,
        align: 'center',
        stroke: 'rgba(4,7,18,0.9)',
        strokeWidth: 3,
      });
      drawText(ctx, 'ADD TO DECK', cx, top + 584, {
        font: `900 18px ${FONT.ui}`,
        fill: COLORS.lime,
        align: 'center',
      });
    } else {
      drawText(ctx, 'CLAIM TO CHOOSE 1 OF 3', cx, top + 560, {
        font: `900 18px ${FONT.ui}`,
        fill: COLORS.lime,
        align: 'center',
      });
    }
    if (contracts.length > 0) {
      const line = `${contracts.length} CONTRACT${contracts.length > 1 ? 'S' : ''} CLEARED`;
      drawText(ctx, line, cx, top + 608, {
        font: `900 17px ${FONT.ui}`,
        fill: '#fff1d2',
        align: 'center',
      });
    }
  } else {
    drawText(ctx, 'KEY CARDS THAT BEAT YOU', cx, top + 384 * s, {
      font: `900 ${Math.round(21 * s)}px ${FONT.ui}`,
      fill: '#ffb3b3',
      align: 'center',
      stroke: 'rgba(4,7,18,0.9)',
      strokeWidth: 4,
    });
    const cardsToShow = keyCards.slice(0, 3);
    const cw = 76;
    const ch = 106;
    const gap = 12;
    const total = cardsToShow.length * cw + Math.max(0, cardsToShow.length - 1) * gap;
    const startX = cx - total / 2;
    cardsToShow.forEach((card, index) => {
      drawCard(ctx, card, startX + index * (cw + gap), top + 400, cw, ch, { showName: false, dim: false });
    });
    const names = cardsToShow.map((card) => card.name.toUpperCase()).join(' · ');
    if (names) {
      const namesFont = fitText(ctx, names, 440, `900 15px ${FONT.ui}`, 12);
      drawText(ctx, names, cx, top + 524, {
        font: namesFont,
        fill: '#ffd6d6',
        align: 'center',
        stroke: 'rgba(4,7,18,0.9)',
        strokeWidth: 3,
      });
    }
    const threat = options.threatLine || 'THEN 14 · RING 9 · OVERBURN 6';
    drawText(ctx, threat, cx, top + 552, {
      font: `900 21px ${FONT.ui}`,
      fill: '#ffd6d6',
      align: 'center',
      stroke: 'rgba(4,7,18,0.9)',
      strokeWidth: 4,
    });
    drawText(ctx, 'YOU KEEP: 1 CONTRACT PROGRESS · 20% SCORE', cx, top + 580, {
      font: `900 17px ${FONT.ui}`,
      fill: '#fff1d2',
      align: 'center',
    });
    drawText(ctx, 'THE BELL REMEMBERS. TRY AGAIN.', cx, top + 606, {
      font: `900 17px ${FONT.ui}`,
      fill: '#ffb3b3',
      align: 'center',
    });
  }
  // Frame.
  strokeRoundRect(ctx, x + 4, y + 4, w - 8, h - 8, 0, isVictory ? 'rgba(255,224,138,0.55)' : 'rgba(255,120,120,0.45)', 3);
  ctx.restore();
}

export function drawResultSplit(ctx, victoryState, defeatState, options = {}) {
  const L = resultLayout();
  drawResultPanel(ctx, victoryState, L.left.x, L.left.y, L.left.w, L.left.h, {
    kind: 'victory',
    rewardCard: options.rewardCard,
    contracts: options.contracts || [],
    flourish: 1,
  });
  drawResultPanel(ctx, defeatState, L.right.x, L.right.y, L.right.w, L.right.h, {
    kind: 'defeat',
    keyCards: options.keyCards || [],
    threatLine: options.threatLine,
    flourish: 1,
  });
  // Centre divider.
  ctx.save();
  ctx.fillStyle = 'rgba(6,8,20,0.9)';
  ctx.fillRect(508, 0, 8, VIEW_H);
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, 'rgba(255,224,138,0.1)');
  grad.addColorStop(0.5, 'rgba(255,224,138,0.8)');
  grad.addColorStop(1, 'rgba(255,224,138,0.1)');
  ctx.fillStyle = grad;
  ctx.fillRect(511, 0, 2, VIEW_H);
  ctx.restore();
}

export function drawSingleResult(ctx, state, options = {}) {
  drawBackdrop(ctx, options.time || 0);
  drawResultPanel(ctx, state, 256, -28, 512, VIEW_H, {
    kind: state.phase === 'victory' ? 'victory' : 'defeat',
    rewardCard: options.rewardCard,
    contracts: options.contracts || [],
    keyCards: options.keyCards || [],
    threatLine: options.threatLine,
    flourish: options.flourish ?? 1,
  });
  const label = state.phase === 'victory' ? 'CLAIM REWARD' : 'RETRY DUEL';
  const b = { x: 372, y: 588, w: 280, h: 44 };
  fillRoundRect(ctx, b.x, b.y, b.w, b.h, 22, state.phase === 'victory' ? COLORS.gold : '#ff7a7a', '#fff6cf', 2.5);
  drawText(ctx, label, 512, 611, {
    font: `900 21px ${FONT.ui}`,
    fill: '#1a1020',
    align: 'center',
    baseline: 'middle',
  });
}
