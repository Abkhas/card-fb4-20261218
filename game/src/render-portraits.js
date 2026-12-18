// Procedural rival portraits: each rival gets a distinct hat, face, coat and accessory.
import { drawGearRing, fillRoundRect, roundRectPath } from './draw-utils.js';

function ellipse(ctx, x, y, rx, ry, fill, stroke = null, lineWidth = 1) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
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

function drawHat(ctx, p) {
  const hat = p.hatColor;
  const accent = p.accent;
  if (p.hat === 'wide') {
    ellipse(ctx, 50, 31, 43, 8, hat, '#0b0712', 1.2);
    fillRoundRect(ctx, 33, 9, 34, 24, 8, hat, '#0b0712', 1.2);
    ctx.fillStyle = accent;
    ctx.fillRect(34, 24, 32, 4);
    ctx.beginPath();
    ctx.arc(66, 24, 4, 0, Math.PI * 2);
    ctx.fill();
    if (p.extra === 'feather') {
      ctx.save();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(68, 22);
      ctx.quadraticCurveTo(82, 10, 88, 2);
      ctx.stroke();
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.moveTo(72 + i * 3, 18 - i * 3);
        ctx.lineTo(78 + i * 3, 20 - i * 3);
        ctx.stroke();
      }
      ctx.restore();
    }
  } else if (p.hat === 'cap') {
    ellipse(ctx, 50, 25, 31, 11, hat, '#0b0712', 1.2);
    ctx.beginPath();
    ctx.moveTo(46, 30);
    ctx.quadraticCurveTo(72, 30, 84, 36);
    ctx.quadraticCurveTo(68, 37, 46, 34);
    ctx.closePath();
    ctx.fillStyle = '#1b120b';
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(36, 26, 28, 3);
  } else if (p.hat === 'bonnet') {
    ellipse(ctx, 50, 34, 38, 33, hat, '#0b0712', 1.2);
    ellipse(ctx, 50, 45, 25, 27, p.skin);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(28, 62);
    ctx.quadraticCurveTo(50, 76, 72, 62);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(28, 62, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.hat === 'mitre') {
    ctx.beginPath();
    ctx.moveTo(34, 34);
    ctx.lineTo(50, 2);
    ctx.lineTo(66, 34);
    ctx.closePath();
    ctx.fillStyle = hat;
    ctx.fill();
    ctx.strokeStyle = '#0b0712';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.fillRect(34, 29, 32, 5);
    ctx.beginPath();
    ctx.moveTo(50, 8);
    ctx.lineTo(50, 29);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (p.hat === 'tall') {
    fillRoundRect(ctx, 36, 3, 28, 29, 5, hat, '#0b0712', 1.2);
    ellipse(ctx, 50, 33, 36, 6, hat, '#0b0712', 1.2);
    ctx.fillStyle = accent;
    ctx.fillRect(36, 24, 28, 4);
  } else if (p.hat === 'hood') {
    ctx.beginPath();
    ctx.moveTo(22, 78);
    ctx.quadraticCurveTo(16, 28, 50, 3);
    ctx.quadraticCurveTo(84, 28, 78, 78);
    ctx.lineTo(68, 66);
    ctx.quadraticCurveTo(76, 30, 50, 14);
    ctx.quadraticCurveTo(24, 30, 32, 66);
    ctx.closePath();
    ctx.fillStyle = hat;
    ctx.fill();
    ctx.strokeStyle = '#0b0712';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else if (p.hat === 'captain') {
    fillRoundRect(ctx, 31, 10, 38, 22, 6, hat, '#0b0712', 1.2);
    ellipse(ctx, 50, 32, 38, 7, hat, '#0b0712', 1.2);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(50, 14);
    ctx.lineTo(56, 22);
    ctx.lineTo(50, 28);
    ctx.lineTo(44, 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0b0712';
    ctx.fillRect(34, 27, 32, 3);
  } else if (p.hat === 'tophat') {
    fillRoundRect(ctx, 34, 0, 32, 31, 4, hat, '#0b0712', 1.2);
    ellipse(ctx, 50, 32, 37, 6, hat, '#0b0712', 1.2);
    ctx.fillStyle = accent;
    ctx.fillRect(34, 23, 32, 5);
  } else if (p.hat === 'veil') {
    ellipse(ctx, 50, 29, 42, 8, hat, '#0b0712', 1.2);
    fillRoundRect(ctx, 34, 8, 32, 23, 7, hat, '#0b0712', 1.2);
    ctx.fillStyle = accent;
    ctx.fillRect(35, 23, 30, 3);
    ctx.save();
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = '#0b0712';
    ctx.beginPath();
    ctx.moveTo(28, 29);
    ctx.quadraticCurveTo(50, 24, 72, 29);
    ctx.lineTo(74, 56);
    ctx.quadraticCurveTo(50, 64, 26, 56);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 7; i += 1) ctx.fillRect(32 + i * 6, 34 + (i % 2) * 5, 2, 2);
  } else if (p.hat === 'crown') {
    ctx.fillStyle = hat;
    ctx.beginPath();
    ctx.moveTo(28, 30);
    ctx.lineTo(30, 12);
    ctx.lineTo(38, 22);
    ctx.lineTo(44, 6);
    ctx.lineTo(50, 20);
    ctx.lineTo(56, 6);
    ctx.lineTo(62, 22);
    ctx.lineTo(70, 12);
    ctx.lineTo(72, 30);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0b0712';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(50, 24, 4, 0, Math.PI * 2);
    ctx.fill();
    drawGearRing(ctx, 50, 22, 14, 10, accent, 0.55, 1.6);
  } else if (p.hat === 'bell') {
    ctx.beginPath();
    ctx.moveTo(26, 34);
    ctx.quadraticCurveTo(28, 8, 50, 2);
    ctx.quadraticCurveTo(72, 8, 74, 34);
    ctx.closePath();
    ctx.fillStyle = hat;
    ctx.fill();
    ctx.strokeStyle = '#0b0712';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ellipse(ctx, 50, 34, 27, 5, hat, '#0b0712', 1.2);
    ctx.fillStyle = accent;
    ctx.fillRect(34, 28, 32, 4);
    ctx.beginPath();
    ctx.arc(50, 40, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(30, 34);
    ctx.quadraticCurveTo(28, 12, 48, 8);
    ctx.quadraticCurveTo(70, 10, 72, 34);
    ctx.quadraticCurveTo(60, 24, 48, 26);
    ctx.quadraticCurveTo(38, 26, 30, 34);
    ctx.closePath();
    ctx.fillStyle = p.hair;
    ctx.fill();
  }
}

function drawEyes(ctx, p) {
  const eye = p.eye;
  const masked = p.accessory === 'mask';
  const goggles = p.accessory === 'goggles' || p.accessory === 'lens';
  for (const side of [-1, 1]) {
    const ex = 50 + side * 9;
    const ey = 46;
    if (masked) {
      ctx.fillStyle = '#1b1230';
      ctx.beginPath();
      ctx.ellipse(ex, ey, 10, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ellipse(ctx, ex, ey, 5.2, 3.6, '#fff8ea');
    ellipse(ctx, ex, ey, 2.6, 2.8, eye);
    ellipse(ctx, ex, ey, 1.2, 1.4, '#120c0a');
    ellipse(ctx, ex - 1.2, ey - 1.2, 0.8, 0.8, '#ffffff');
    ctx.strokeStyle = '#2a1a16';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(ex - 6, ey - 5);
    ctx.quadraticCurveTo(ex, ey - 8, ex + 6, ey - 5);
    ctx.stroke();
    if (goggles) {
      ellipse(ctx, ex, ey, 8.4, 7.4, null, p.accent, 2.2);
    }
  }
  if (p.accessory === 'spectacles') {
    for (const side of [-1, 1]) ellipse(ctx, 50 + side * 9, 46, 8, 7, null, '#e8d9a8', 1.5);
    ctx.strokeStyle = '#e8d9a8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(49, 46);
    ctx.lineTo(51, 46);
    ctx.stroke();
  }
  if (p.accessory === 'monocle' || p.accessory === 'cracked') {
    ellipse(ctx, 59, 46, 9.5, 9.5, 'rgba(180,230,255,0.12)', p.accent, 2.2);
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(66, 53);
    ctx.quadraticCurveTo(72, 64, 68, 74);
    ctx.stroke();
    if (p.accessory === 'cracked') {
      ctx.beginPath();
      ctx.moveTo(55, 39);
      ctx.lineTo(60, 45);
      ctx.lineTo(56, 49);
      ctx.lineTo(61, 53);
      ctx.stroke();
    }
  }
  if (p.accessory === 'lens') {
    ellipse(ctx, 41, 46, 11, 10, 'rgba(80,220,255,0.16)', p.accent, 2.4);
  }
  if (p.accessory === 'goggles' && p.hat === 'none') {
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(32, 38);
    ctx.lineTo(68, 38);
    ctx.stroke();
  }
}

export function drawRivalPortrait(ctx, rival, x, y, size, { dim = false, frame = true } = {}) {
  const p = rival.portrait;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 100, size / 100);
  roundRectPath(ctx, 0, 0, 100, 100, 18);
  ctx.clip();
  const bg = ctx.createLinearGradient(0, 0, 100, 100);
  bg.addColorStop(0, '#1b2750');
  bg.addColorStop(1, '#080d1e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 100, 100);
  const glow = ctx.createRadialGradient(50, 38, 2, 50, 38, 58);
  glow.addColorStop(0, p.accent);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 100, 100);
  ctx.globalAlpha = 1;
  if (p.extra === 'gear') drawGearRing(ctx, 50, 42, 34, 12, p.accent, 0.4, 2);
  if (p.extra === 'moth') {
    ctx.fillStyle = p.accent;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.ellipse(17, 78, 18, 22, -0.5, 0, Math.PI * 2);
    ctx.ellipse(83, 78, 18, 22, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Coat and shoulders.
  ctx.beginPath();
  ctx.moveTo(4, 100);
  ctx.quadraticCurveTo(10, 76, 32, 68);
  ctx.lineTo(50, 76);
  ctx.lineTo(68, 68);
  ctx.quadraticCurveTo(90, 76, 96, 100);
  ctx.closePath();
  ctx.fillStyle = p.coat;
  ctx.fill();
  ctx.strokeStyle = '#090612';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = p.coat2;
  ctx.beginPath();
  ctx.moveTo(32, 68);
  ctx.lineTo(50, 76);
  ctx.lineTo(42, 100);
  ctx.lineTo(22, 100);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(68, 68);
  ctx.lineTo(50, 76);
  ctx.lineTo(58, 100);
  ctx.lineTo(78, 100);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = p.accent;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(50, 76);
  ctx.lineTo(50, 100);
  ctx.stroke();
  // Neck.
  fillRoundRect(ctx, 43, 60, 14, 16, 5, p.skin);
  ellipse(ctx, 50, 68, 7, 5, 'rgba(0,0,0,0.18)');
  // Hair behind head.
  if (p.hat !== 'hood' && p.hat !== 'bonnet' && p.hat !== 'veil') {
    ellipse(ctx, 50, 43, 25, 27, p.hair);
  }
  // Ears and head.
  ellipse(ctx, 29, 48, 4, 6, p.skin);
  ellipse(ctx, 71, 48, 4, 6, p.skin);
  ellipse(ctx, 50, 46, 20, 24, p.skin);
  ellipse(ctx, 50, 47, 20, 24, null, 'rgba(40,20,20,0.45)', 1.2);
  // Cheek shading.
  ctx.fillStyle = 'rgba(0,0,0,0.10)';
  ctx.beginPath();
  ctx.ellipse(62, 54, 8, 12, 0.2, 0, Math.PI * 2);
  ctx.fill();
  drawHat(ctx, p);
  drawEyes(ctx, p);
  // Nose.
  ctx.strokeStyle = 'rgba(70,35,28,0.75)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(50, 49);
  ctx.quadraticCurveTo(47, 55, 51, 56);
  ctx.stroke();
  // Mouth.
  ctx.strokeStyle = p.lips;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(43, 63);
  ctx.quadraticCurveTo(50, 67, 57, 63);
  ctx.stroke();
  if (p.extra === 'finger') {
    fillRoundRect(ctx, 48, 58, 5, 17, 2.5, p.skin, 'rgba(60,30,25,0.5)', 1);
    ellipse(ctx, 50.5, 60, 1.8, 2.2, '#f7e6dc');
  }
  if (p.extra === 'beard') {
    ctx.beginPath();
    ctx.moveTo(31, 54);
    ctx.quadraticCurveTo(32, 78, 50, 88);
    ctx.quadraticCurveTo(68, 78, 69, 54);
    ctx.quadraticCurveTo(62, 68, 50, 68);
    ctx.quadraticCurveTo(38, 68, 31, 54);
    ctx.closePath();
    ctx.fillStyle = p.hair;
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,30,25,0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.strokeStyle = p.lips;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(44, 64);
    ctx.quadraticCurveTo(50, 67, 56, 64);
    ctx.stroke();
  }
  // Accessories and extras.
  if (p.accessory === 'compass') {
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(74, 55, 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(74, 51);
    ctx.lineTo(74, 59);
    ctx.moveTo(70, 55);
    ctx.lineTo(78, 55);
    ctx.stroke();
  }
  if (p.accessory === 'gavel') {
    ctx.save();
    ctx.translate(80, 82);
    ctx.rotate(-0.5);
    ctx.fillStyle = p.accent;
    ctx.fillRect(-9, -3, 18, 6);
    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(-1, 3, 3, 14);
    ctx.restore();
  }
  if (p.extra === 'quill') {
    ctx.strokeStyle = '#f4ecd8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(72, 38);
    ctx.quadraticCurveTo(86, 24, 90, 8);
    ctx.stroke();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#c9bfa8';
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(76 + i * 3, 32 - i * 4);
      ctx.lineTo(82 + i * 2, 34 - i * 4);
      ctx.stroke();
    }
  }
  if (p.extra === 'ink') {
    ctx.fillStyle = 'rgba(20,30,50,0.65)';
    ctx.beginPath();
    ctx.ellipse(64, 58, 5, 3, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(78, 86, 7, 4, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  if (p.extra === 'vial') {
    fillRoundRect(ctx, 72, 78, 9, 16, 3, '#d8f6ff', p.accent, 1.4);
    ctx.fillStyle = p.accent;
    ctx.fillRect(73, 86, 7, 7);
  }
  if (p.extra === 'keys') {
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(78, 82, 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(78, 87);
    ctx.lineTo(74, 98);
    ctx.moveTo(82, 87);
    ctx.lineTo(86, 98);
    ctx.stroke();
  }
  if (p.extra === 'scarf') {
    fillRoundRect(ctx, 34, 66, 32, 9, 4, p.accent, '#0b0712', 1);
    ctx.fillStyle = p.accent;
    ctx.beginPath();
    ctx.moveTo(62, 70);
    ctx.lineTo(74, 92);
    ctx.lineTo(66, 94);
    ctx.lineTo(58, 74);
    ctx.closePath();
    ctx.fill();
  }
  if (p.extra === 'cravat') {
    ctx.fillStyle = '#f2e8d8';
    ctx.beginPath();
    ctx.moveTo(44, 68);
    ctx.lineTo(56, 68);
    ctx.lineTo(52, 86);
    ctx.lineTo(50, 78);
    ctx.lineTo(48, 86);
    ctx.closePath();
    ctx.fill();
  }
  if (p.extra === 'collar') {
    ctx.fillStyle = p.coat2;
    ctx.beginPath();
    ctx.moveTo(30, 68);
    ctx.lineTo(42, 60);
    ctx.lineTo(42, 80);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(70, 68);
    ctx.lineTo(58, 60);
    ctx.lineTo(58, 80);
    ctx.closePath();
    ctx.fill();
  }
  if (dim) {
    ctx.fillStyle = 'rgba(5,8,18,0.55)';
    ctx.fillRect(0, 0, 100, 100);
  }
  ctx.restore();
  if (frame) {
    fillRoundRect(ctx, x, y, size, size, (size * 18) / 100, null, '#ffe08a', Math.max(2, size * 0.045));
    fillRoundRect(ctx, x + 2, y + 2, size - 4, size - 4, (size * 16) / 100, null, 'rgba(0,0,0,0.45)', Math.max(1, size * 0.02));
  }
}
