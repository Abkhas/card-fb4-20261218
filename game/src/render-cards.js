// Two-ended Hour card renderer: live end upright with gold frame, dead end inverted below.
import { COLORS, FONT } from './config.js';
import { suitOf, drawSuitGlyph } from './suits.js';
import { liveEnd, deadEnd } from './cards.js';
import { drawIcon, drawText, fillRoundRect, roundRectPath, strokeRoundRect, fitText } from './draw-utils.js';

function drawCardEnd(ctx, end, x, y, w, h, { dim = false, showName = false, name = '', valueScale = 1 } = {}) {
  const suit = suitOf(end.suit);
  const bandH = Math.max(26, Math.round(h * 0.28));
  ctx.save();
  if (dim) ctx.globalAlpha = 0.76;
  const grad = ctx.createLinearGradient(x, y, x + w, y + bandH);
  grad.addColorStop(0, suit.dark);
  grad.addColorStop(0.55, suit.color);
  grad.addColorStop(1, suit.dark);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, bandH);
  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1;
  for (let i = -bandH; i < w + bandH; i += 12) {
    ctx.beginPath();
    ctx.moveTo(x + i, y + bandH);
    ctx.lineTo(x + i + bandH, y);
    ctx.stroke();
  }
  ctx.restore();
  const glyphSize = bandH * 0.72;
  drawSuitGlyph(ctx, end.suit, x + bandH * 0.52, y + bandH / 2, glyphSize, '#ffffff');
  const badgeR = bandH * 0.4;
  const badgeX = x + bandH * 1.3;
  const badgeY = y + bandH / 2;
  ctx.beginPath();
  ctx.arc(badgeX, badgeY, badgeR, 0, Math.PI * 2);
  ctx.fillStyle = '#080d1e';
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = Math.max(1.8, bandH * 0.07);
  ctx.stroke();
  const costFont = `900 ${Math.max(20, Math.round(bandH * 0.76))}px ${FONT.ui}`;
  drawText(ctx, end.cost, badgeX, badgeY + 1, {
    font: costFont,
    fill: COLORS.gold,
    align: 'center',
    baseline: 'middle',
  });
  const mainY = y + bandH;
  const mainH = h - bandH;
  const nameScale = showName ? (h >= 100 ? 0.88 : 0.72) : 1;
  const valueSize = Math.round(Math.min(w * 0.42, mainH * 0.78, 78) * valueScale * nameScale);
  const valueY = showName ? mainY + mainH * 0.37 : mainY + mainH * 0.52;
  // Soft suit-coloured halo behind the value.
  const halo = ctx.createRadialGradient(x + w / 2, valueY, 2, x + w / 2, valueY, w * 0.55);
  halo.addColorStop(0, suit.color);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = halo;
  ctx.fillRect(x, mainY, w, mainH);
  ctx.restore();
  drawText(ctx, end.value, x + w / 2, valueY + 2, {
    font: `900 ${valueSize}px ${FONT.display}`,
    fill: '#fff8e8',
    align: 'center',
    baseline: 'middle',
    stroke: 'rgba(5,8,20,0.92)',
    strokeWidth: Math.max(4, valueSize * 0.12),
    shadow: 'rgba(0,0,0,0.55)',
    shadowBlur: 6,
    shadowY: 3,
  });
  if (showName) {
    const namePx = h >= 100 ? 21 : 15;
    const nameFont = fitText(ctx, name, w - 14, `bold ${namePx}px ${FONT.ui}`, 12);
    drawText(ctx, name, x + w / 2, y + h - 9, {
      font: nameFont,
      fill: '#fff4d6',
      align: 'center',
      baseline: 'alphabetic',
      stroke: 'rgba(5,8,20,0.85)',
      strokeWidth: 3,
    });
  }
  ctx.restore();
}

export function drawCard(ctx, card, x, y, w, h, options = {}) {
  const {
    rotation = 0,
    scale = 1,
    selected = false,
    showName = false,
    glow = false,
    dim = false,
    alpha = 1,
    flipProgress = null,
    flipFromLive = null,
    lift = 0,
  } = options;
  const radius = Math.max(9, Math.round(w * 0.09));
  const cx = x + w / 2;
  const cy = y + h / 2;
  let displayLive = card.live;
  let scaleX = 1;
  if (flipProgress !== null && flipFromLive !== null) {
    const p = Math.max(0, Math.min(1, flipProgress));
    scaleX = Math.max(0.06, Math.abs(Math.cos(Math.PI * p)));
    displayLive = p < 0.5 ? flipFromLive : (flipFromLive === 'day' ? 'dusk' : 'day');
  }
  const displayCard = { ...card, live: displayLive };
  const live = liveEnd(displayCard);
  const dead = deadEnd(displayCard);
  const halfH = h / 2;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy - lift);
  ctx.rotate(rotation);
  ctx.scale(scale * scaleX, scale);
  ctx.translate(-cx, -cy);
  // Drop shadow.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = selected || glow ? 22 : 12;
  ctx.shadowOffsetY = 6;
  fillRoundRect(ctx, x, y, w, h, radius, '#0b1228', '#1c2b55', 2);
  ctx.restore();
  // Clip the two ends to the rounded card shape.
  ctx.save();
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.clip();
  ctx.fillStyle = '#0b1228';
  ctx.fillRect(x, y, w, h);
  // Live end upright.
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, halfH);
  ctx.clip();
  drawCardEnd(ctx, live, x, y, w, halfH, { dim, showName, name: card.name });
  ctx.restore();
  // Dead end printed upside down below.
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y + halfH, w, h - halfH);
  ctx.clip();
  ctx.translate(x + w, y + h);
  ctx.rotate(Math.PI);
  drawCardEnd(ctx, dead, 0, 0, w, halfH, { dim: true, showName: false, name: card.name });
  ctx.restore();
  // Divider between the two ends.
  ctx.fillStyle = 'rgba(4,7,18,0.9)';
  ctx.fillRect(x, y + halfH - 2, w, 4);
  ctx.fillStyle = 'rgba(255,224,138,0.55)';
  ctx.fillRect(x, y + halfH - 1, w, 1);
  ctx.restore();
  // Gold frame marks the live end.
  ctx.save();
  if (selected || glow) {
    ctx.shadowColor = COLORS.gold;
    ctx.shadowBlur = selected ? 20 : 12;
  }
  strokeRoundRect(ctx, x + 2.5, y + 2.5, w - 5, halfH - 3, radius - 2, COLORS.frame, selected ? 4 : 3);
  ctx.restore();
  // Small gold diamond at the top of the live frame.
  ctx.save();
  ctx.translate(x + w / 2, y + 1);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = COLORS.frame;
  ctx.fillRect(-4, -4, 8, 8);
  ctx.restore();
  // Selected lift indicator.
  if (selected) {
    ctx.save();
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 3;
    ctx.shadowColor = COLORS.gold;
    ctx.shadowBlur = 16;
    roundRectPath(ctx, x - 2, y - 2 - lift, w + 4, h + 4, radius + 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

export function drawCardBack(ctx, x, y, w, h, rotation = 0, options = {}) {
  const { dim = false, alpha = 1 } = options;
  const radius = Math.max(7, Math.round(w * 0.09));
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.translate(-cx, -cy);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 5;
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, '#1c2b5c');
  grad.addColorStop(0.55, '#0d1737');
  grad.addColorStop(1, '#070c1d');
  fillRoundRect(ctx, x, y, w, h, radius, grad, COLORS.frame, 2);
  ctx.restore();
  ctx.save();
  roundRectPath(ctx, x + 4, y + 4, w - 8, h - 8, radius - 3);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,224,138,0.16)';
  ctx.lineWidth = 1;
  for (let i = -h; i < w + h; i += 10) {
    ctx.beginPath();
    ctx.moveTo(x + i, y);
    ctx.lineTo(x + i + h, y + h);
    ctx.stroke();
  }
  const cx2 = x + w / 2;
  const cy2 = y + h / 2;
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  ctx.arc(cx2, cy2, w * 0.33, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  drawIcon(ctx, 'bell', cx2, cy2 - h * 0.04, w * 0.44, COLORS.gold);
  ctx.strokeStyle = 'rgba(255,224,138,0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx2, cy2, w * 0.34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  if (dim) {
    ctx.fillStyle = 'rgba(4,7,18,0.45)';
    fillRoundRect(ctx, x, y, w, h, radius, 'rgba(4,7,18,0.45)');
  }
  ctx.restore();
}

export function drawMiniCard(ctx, card, x, y, w, h, options = {}) {
  drawCard(ctx, card, x, y, w, h, { ...options, showName: false });
}
