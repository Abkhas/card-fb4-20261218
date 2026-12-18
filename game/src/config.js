// Shared constants for BELLBOUND: canvas size, rule numbers, palette and layout.
export const VIEW_W = 1024;
export const VIEW_H = 640;

export const RULES = {
  maxEnergy: 4,
  openingHand: 6,
  drawPerTurn: 2,
  maxHand: 8,
  bellStart: 10,
  bellReset: 6,
  ringMin: 1,
  ringMax: 3,
  ringCost: 1,
  ringDamage: 9,
  ringPiercesWard: true,
  ringDraw: 2,
  overburnDamage: 6,
  chainBonus: 3,
  twinBonus: 4,
  flipCost: 1,
  wardCost: 1,
  wardAmount: 2,
  mendCost: 1,
  mendAmount: 2,
  tollRefuseWard: 6,
  tollRefuseNext: 2,
  playerMaxHp: 30,
  starterDeckSize: 24,
};

export const COLORS = {
  bg0: '#060b1a',
  bg1: '#0c1530',
  bg2: '#14224a',
  table: '#0d1733',
  tableEdge: '#2a3a6b',
  ink: '#f7f0df',
  inkDim: '#c8bfa8',
  gold: '#ffe08a',
  goldDeep: '#d99a2b',
  frame: '#ffd76a',
  coral: '#ff6b5e',
  cyan: '#38d6f5',
  lime: '#9be85a',
  violet: '#b18cff',
  amber: '#ffad33',
  danger: '#ff5a5a',
  good: '#8ee04f',
  panel: 'rgba(8, 14, 34, 0.86)',
  panelEdge: 'rgba(255, 224, 138, 0.38)',
  shadow: 'rgba(0, 0, 0, 0.55)',
};

export const LAYOUT = {
  topBand: 92,
  upperMid: 250,
  centre: 430,
  lower: 640,
  handCardW: 120,
  handCardH: 168,
  handOverlap: 34,
  chainCardW: 118,
  chainCardH: 164,
  chainGap: 14,
  draftCardW: 208,
  draftCardH: 286,
  rivalPortrait: 68,
  bellX: 512,
  bellY: 150,
  bellR: 72,
};

export const FONT = {
  display: 'Georgia, "Times New Roman", serif',
  ui: '"Trebuchet MS", "Segoe UI", Arial, sans-serif',
  mono: '"Courier New", Courier, monospace',
};
