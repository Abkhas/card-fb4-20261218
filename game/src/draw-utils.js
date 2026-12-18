// Canvas drawing helpers: rounded panels, text fitting, glow, icons and small ornaments.
import { COLORS, FONT } from './config.js';

export function roundRectPath(ctx, x, y, w, h, r = 10) {
  const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function fillRoundRect(ctx, x, y, w, h, r, fill, stroke = null, lineWidth = 1) {
  roundRectPath(ctx, x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

export function strokeRoundRect(ctx, x, y, w, h, r, stroke, lineWidth = 1) {
  roundRectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

export function drawGlow(ctx, x, y, radius, color, alpha = 0.4) {
  const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawText(ctx, text, x, y, options = {}) {
  const {
    font = `bold 24px ${FONT.ui}`,
    fill = COLORS.ink,
    align = 'left',
    baseline = 'alphabetic',
    stroke = null,
    strokeWidth = 4,
    shadow = null,
    shadowBlur = 8,
    shadowY = 3,
    alpha = 1,
  } = options;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if (shadow) {
    ctx.shadowColor = shadow;
    ctx.shadowBlur = shadowBlur;
    ctx.shadowOffsetY = shadowY;
  }
  if (stroke) {
    ctx.lineJoin = 'round';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = strokeWidth;
    ctx.strokeText(String(text), x, y);
  }
  ctx.fillStyle = fill;
  ctx.fillText(String(text), x, y);
  ctx.restore();
}

export function measureText(ctx, text, font) {
  ctx.save();
  ctx.font = font;
  const width = ctx.measureText(String(text)).width;
  ctx.restore();
  return width;
}

export function fitText(ctx, text, maxWidth, font, minSize = 12) {
  const match = /(\d+(?:\.\d+)?)px/.exec(font);
  if (!match) return font;
  let size = Number(match[1]);
  let candidate = font;
  while (size > minSize && measureText(ctx, text, candidate) > maxWidth) {
    size -= 1;
    candidate = font.replace(/\d+(?:\.\d+)?px/, `${size}px`);
  }
  return candidate;
}

export function wrapText(ctx, text, maxWidth, font) {
  ctx.save();
  ctx.font = font;
  const words = String(text).split(/\s+/);
  const lines = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth || !current) {
      current = test;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  ctx.restore();
  return lines;
}

export function drawPanel(ctx, x, y, w, h, options = {}) {
  const {
    r = 14,
    fill = COLORS.panel,
    stroke = COLORS.panelEdge,
    lineWidth = 1.5,
    shadow = true,
  } = options;
  ctx.save();
  if (shadow) {
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
  }
  fillRoundRect(ctx, x, y, w, h, r, fill, stroke, lineWidth);
  ctx.restore();
}

export function drawPill(ctx, x, y, w, h, fill, stroke = null, lineWidth = 1.5) {
  fillRoundRect(ctx, x, y, w, h, h / 2, fill, stroke, lineWidth);
}

export function drawDiamond(ctx, x, y, r, fill, stroke = null, lineWidth = 1) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r, y);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

export function drawStar(ctx, x, y, outer, inner, points, fill) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = -Math.PI / 2 + (i * Math.PI) / points;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

export function drawIcon(ctx, name, x, y, size, color = COLORS.ink) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.6, size * 0.12);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const r = size / 2;
  if (name === 'heart') {
    ctx.beginPath();
    ctx.moveTo(0, r * 0.85);
    ctx.bezierCurveTo(-r * 1.25, -r * 0.15, -r * 0.55, -r * 1.05, 0, -r * 0.35);
    ctx.bezierCurveTo(r * 0.55, -r * 1.05, r * 1.25, -r * 0.15, 0, r * 0.85);
    ctx.fill();
  } else if (name === 'deck') {
    for (let i = 0; i < 3; i += 1) {
      ctx.strokeRect(-r * 0.65 + i * r * 0.22, -r * 0.8 + i * r * 0.16, r * 1.1, r * 1.45);
    }
  } else if (name === 'discard') {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.75, 0.2, Math.PI * 1.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(r * 0.2, -r * 0.9);
    ctx.lineTo(r * 0.85, -r * 0.55);
    ctx.lineTo(r * 0.15, -r * 0.2);
    ctx.stroke();
  } else if (name === 'energy') {
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.72, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.72, 0);
    ctx.closePath();
    ctx.fill();
  } else if (name === 'coin') {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  } else if (name === 'key') {
    ctx.beginPath();
    ctx.arc(-r * 0.35, 0, r * 0.42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(r * 0.05, 0);
    ctx.lineTo(r * 0.9, 0);
    ctx.moveTo(r * 0.55, 0);
    ctx.lineTo(r * 0.55, r * 0.42);
    ctx.moveTo(r * 0.82, 0);
    ctx.lineTo(r * 0.82, r * 0.36);
    ctx.stroke();
  } else if (name === 'clasp') {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.68, 0.2, Math.PI * 1.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.15, -r * 0.75);
    ctx.lineTo(r * 0.35, -r * 0.75);
    ctx.stroke();
  } else if (name === 'salve') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, -r * 0.75);
    ctx.lineTo(r * 0.55, -r * 0.75);
    ctx.lineTo(r * 0.75, r * 0.75);
    ctx.lineTo(-r * 0.75, r * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(-r * 0.45, -r * 0.35, r * 0.9, r * 0.35);
  } else if (name === 'clapper') {
    ctx.beginPath();
    ctx.arc(0, -r * 0.2, r * 0.55, Math.PI, 0);
    ctx.lineTo(r * 0.65, r * 0.35);
    ctx.lineTo(-r * 0.65, r * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, r * 0.55, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  } else if (name === 'check') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.75, 0);
    ctx.lineTo(-r * 0.15, r * 0.6);
    ctx.lineTo(r * 0.8, -r * 0.65);
    ctx.stroke();
  } else if (name === 'lock') {
    ctx.fillRect(-r * 0.6, -r * 0.1, r * 1.2, r * 0.95);
    ctx.beginPath();
    ctx.arc(0, -r * 0.15, r * 0.45, Math.PI, 0);
    ctx.stroke();
  } else if (name === 'skull') {
    ctx.beginPath();
    ctx.arc(0, -r * 0.2, r * 0.68, Math.PI, 0);
    ctx.lineTo(r * 0.5, r * 0.45);
    ctx.lineTo(r * 0.22, r * 0.45);
    ctx.lineTo(r * 0.22, r * 0.78);
    ctx.lineTo(-r * 0.22, r * 0.78);
    ctx.lineTo(-r * 0.22, r * 0.45);
    ctx.lineTo(-r * 0.5, r * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.arc(-r * 0.25, -r * 0.15, r * 0.15, 0, Math.PI * 2);
    ctx.arc(r * 0.25, -r * 0.15, r * 0.15, 0, Math.PI * 2);
    ctx.fill();
  } else if (name === 'bell') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.65, r * 0.35);
    ctx.quadraticCurveTo(-r * 0.55, -r * 0.65, 0, -r * 0.8);
    ctx.quadraticCurveTo(r * 0.55, -r * 0.65, r * 0.65, r * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, r * 0.55, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (name === 'crown') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.8, r * 0.55);
    ctx.lineTo(-r * 0.8, -r * 0.35);
    ctx.lineTo(-r * 0.3, r * 0.05);
    ctx.lineTo(0, -r * 0.75);
    ctx.lineTo(r * 0.3, r * 0.05);
    ctx.lineTo(r * 0.8, -r * 0.35);
    ctx.lineTo(r * 0.8, r * 0.55);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawGearRing(ctx, cx, cy, r, teeth, color, alpha = 0.25, lineWidth = 2) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < teeth; i += 1) {
    const angle = (i / teeth) * Math.PI * 2;
    const x1 = cx + Math.cos(angle) * r;
    const y1 = cy + Math.sin(angle) * r;
    const x2 = cx + Math.cos(angle) * (r + 10);
    const y2 = cy + Math.sin(angle) * (r + 10);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.restore();
}
