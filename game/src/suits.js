// The five Hour suits: each has one colour, one white glyph and one combat rider.
export const SUITS = [
  {
    id: 'cinder',
    name: 'Cinder',
    color: '#ff5a4e',
    dark: '#7a1f1c',
    light: '#ffc0b8',
    kind: 'strike',
    glyph: 'flame',
    rider: 'Strike',
  },
  {
    id: 'frost',
    name: 'Frost',
    color: '#2fd0f2',
    dark: '#0f5c78',
    light: '#bdf4ff',
    kind: 'ward',
    glyph: 'snow',
    rider: 'Ward',
  },
  {
    id: 'thorn',
    name: 'Thorn',
    color: '#8ee04f',
    dark: '#2f6b1f',
    light: '#dcffb8',
    kind: 'pierce',
    glyph: 'thorn',
    rider: 'Pierce',
  },
  {
    id: 'gale',
    name: 'Gale',
    color: '#a77bff',
    dark: '#4a2a8a',
    light: '#e6d8ff',
    kind: 'tempo',
    glyph: 'swirl',
    rider: 'Draw 1 on chain',
  },
  {
    id: 'gilt',
    name: 'Gilt',
    color: '#ff9f1c',
    dark: '#7a430a',
    light: '#ffe2ad',
    kind: 'tithe',
    glyph: 'sun',
    rider: '+1 energy on chain',
  },
];

export const SUIT_BY_ID = Object.fromEntries(SUITS.map((suit) => [suit.id, suit]));

export function suitOf(id) {
  return SUIT_BY_ID[id] || SUITS[0];
}

export function drawSuitGlyph(ctx, suitId, x, y, size, color = '#ffffff') {
  const suit = suitOf(suitId);
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, size * 0.11);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const r = size * 0.5;
  if (suit.glyph === 'flame') {
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.bezierCurveTo(r * 0.75, -r * 0.25, r * 0.7, r * 0.45, 0, r);
    ctx.bezierCurveTo(-r * 0.7, r * 0.45, -r * 0.75, -r * 0.25, 0, -r);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.25);
    ctx.bezierCurveTo(r * 0.3, r * 0.1, r * 0.22, r * 0.55, 0, r * 0.72);
    ctx.bezierCurveTo(-r * 0.22, r * 0.55, -r * 0.3, r * 0.1, 0, -r * 0.25);
    ctx.fill();
  } else if (suit.glyph === 'snow') {
    for (let i = 0; i < 3; i += 1) {
      ctx.save();
      ctx.rotate((Math.PI / 3) * i);
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(0, r);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.72);
      ctx.lineTo(-r * 0.24, -r * 0.46);
      ctx.moveTo(0, -r * 0.72);
      ctx.lineTo(r * 0.24, -r * 0.46);
      ctx.moveTo(0, r * 0.72);
      ctx.lineTo(-r * 0.24, r * 0.46);
      ctx.moveTo(0, r * 0.72);
      ctx.lineTo(r * 0.24, r * 0.46);
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (suit.glyph === 'thorn') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.85, r * 0.8);
    ctx.quadraticCurveTo(-r * 0.1, r * 0.2, r * 0.8, -r * 0.85);
    ctx.quadraticCurveTo(r * 0.25, r * 0.15, -r * 0.85, r * 0.8);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-r * 0.3, r * 0.25);
    ctx.lineTo(r * 0.1, r * 0.55);
    ctx.moveTo(r * 0.05, -r * 0.1);
    ctx.lineTo(-r * 0.35, -r * 0.35);
    ctx.stroke();
  } else if (suit.glyph === 'swirl') {
    ctx.beginPath();
    for (let i = 0; i <= 34; i += 1) {
      const t = i / 34;
      const angle = t * Math.PI * 3.1;
      const rad = r * (0.14 + t * 0.82);
      const px = Math.cos(angle) * rad;
      const py = Math.sin(angle) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.72, -r * 0.52, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 8; i += 1) {
      ctx.save();
      ctx.rotate((Math.PI / 4) * i);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.62);
      ctx.lineTo(0, -r);
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
}
