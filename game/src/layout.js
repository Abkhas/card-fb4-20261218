// Shared hit-box and placement geometry for the duel, title, draft and result screens.
import { LAYOUT, VIEW_W, VIEW_H } from './config.js';

export function handFanRects(count) {
  const n = Math.max(1, count);
  const step = LAYOUT.handCardW - LAYOUT.handOverlap;
  const total = LAYOUT.handCardW + (n - 1) * step;
  let startX = (VIEW_W - total) / 2;
  // Keep the whole hand clear of the bottom-right action button when the hand grows.
  if (startX + total > 748) startX = Math.max(12, 748 - total);
  const rotations = n === 1 ? [0] : Array.from({ length: n }, (_, i) => -4 + (8 * i) / (n - 1));
  const lifts = n === 1 ? [0] : Array.from({ length: n }, (_, i) => 6 * Math.abs((i - (n - 1) / 2) / ((n - 1) / 2)));
  return Array.from({ length: n }, (_, i) => ({
    x: startX + i * step,
    y: 438 + lifts[i],
    w: LAYOUT.handCardW,
    h: LAYOUT.handCardH,
    rotation: (rotations[i] * Math.PI) / 180,
    index: i,
  }));
}

export function chainRowRects(count) {
  const n = Math.max(1, count);
  const total = n * LAYOUT.chainCardW + (n - 1) * LAYOUT.chainGap;
  const startX = (VIEW_W - total) / 2;
  return Array.from({ length: n }, (_, i) => ({
    x: startX + i * (LAYOUT.chainCardW + LAYOUT.chainGap),
    y: 232,
    w: LAYOUT.chainCardW,
    h: LAYOUT.chainCardH,
    index: i,
  }));
}

export function chipRects() {
  const w = 100;
  const h = 52;
  const gap = 4;
  const startX = 592;
  const y = 108;
  return [0, 1, 2, 3].map((i) => ({ x: startX + i * (w + gap), y, w, h, index: i }));
}

export function duelLayout() {
  return {
    rivalPlate: { x: 14, y: 8, w: 326, h: 78 },
    portrait: { x: 16, y: 8, size: 72 },
    rivalName: { x: 96, y: 34 },
    rivalHpBar: { x: 96, y: 48, w: 150, h: 11 },
    rivalHpText: { x: 332, y: 62 },
    score: { x: 500, y: 28 },
    bell: { x: LAYOUT.bellX, y: LAYOUT.bellY, r: LAYOUT.bellR },
    intentBanner: { x: 628, y: 4, w: 382, h: 86 },
    opponentHand: { cx: 176, cy: 168, cardW: 78, cardH: 106, spread: 48, countX: 286, countY: 216 },
    chips: chipRects(),
    chain: { y: 232 },
    arithmetic: { x: 512, y: 424 },
    hand: { y: 438 },
    hpBar: { x: 36, y: 616, w: 112, h: 12 },
    hpText: { x: 156, y: 633 },
    energy: { x: 226, y: 622, r: 6, gap: 15 },
    deck: { x: 768, y: 622 },
    discard: { x: 856, y: 622 },
    actionButton: { x: 760, y: 528, w: 248, h: 66 },
    baselineY: 634,
  };
}

export function tollModalLayout() {
  return {
    panel: { x: 262, y: 210, w: 500, h: 224 },
    pay: { x: 282, y: 280, w: 220, h: 64 },
    refuse: { x: 522, y: 280, w: 220, h: 64 },
    splitLeft: { x: 282, y: 384, w: 44, h: 40 },
    splitRight: { x: 698, y: 384, w: 44, h: 40 },
    splitText: { x: 512, y: 410 },
  };
}

export function titleLayout() {
  return {
    title: { x: 54, y: 118 },
    subtitle: { x: 58, y: 154 },
    counts: { x: 970, y: 82, w: 280 },
    ladder: { x: 54, y: 214, w: 520, h: 300 },
    howto: { x: 606, y: 214, w: 364, h: 300 },
    footer: { x: 512, y: 612 },
  };
}

export function draftLayout() {
  const w = 196;
  const h = 270;
  const gap = 38;
  const total = 3 * w + 2 * gap;
  const startX = (VIEW_W - total) / 2;
  return {
    heading: { x: 512, y: 54 },
    sub: { x: 512, y: 88 },
    cards: [0, 1, 2].map((i) => ({ x: startX + i * (w + gap), y: 104, w, h, index: i })),
    combo: { x: 512, y: 388, w: 724, h: 42 },
    next: { x: 512, y: 438, w: 724, h: 52 },
    contracts: { x: 512, y: 498, w: 724, h: 104 },
    footer: { x: 512, y: 624 },
  };
}

export function resultLayout() {
  return {
    left: { x: 0, y: 0, w: 512, h: VIEW_H },
    right: { x: 512, y: 0, w: 512, h: VIEW_H },
    headingY: 106,
    gradeY: 236,
    scoreY: 330,
    detailY: 408,
    keepY: 556,
  };
}

export function inRect(px, py, rect) {
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}

export function pointInRotatedRect(px, py, rect) {
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  const angle = -(rect.rotation || 0);
  const dx = px - cx;
  const dy = py - cy;
  const rx = dx * Math.cos(angle) - dy * Math.sin(angle) + cx;
  const ry = dx * Math.sin(angle) + dy * Math.cos(angle) + cy;
  return rx >= rect.x && rx <= rect.x + rect.w && ry >= rect.y && ry <= rect.y + rect.h;
}
