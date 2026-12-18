// Shared Bell clock helpers: toll, overburn threshold, ring window and labels.
import { RULES } from './config.js';

export function isRingWindow(bell) {
  return bell >= RULES.ringMin && bell <= RULES.ringMax;
}

export function bellAfterToll(bell) {
  return bell - 1;
}

export function tollOverburns(bell) {
  return bell - 1 <= 0;
}

export function bellDangerAtEnd(bell) {
  // Ending a turn with Bell 4 or lower lets the rival toll/ring immediately.
  return bell <= RULES.ringMax + 1;
}

export function bellStatus(bell) {
  if (bell <= 1) return { label: 'OVERBURN RISK', tone: 'danger' };
  if (isRingWindow(bell)) return { label: 'RING 1–3', tone: 'ring' };
  if (bell === RULES.ringMax + 1) return { label: 'RIVAL RING RISK', tone: 'warn' };
  return { label: 'TOLL DOWN', tone: 'calm' };
}

export function bellTicks() {
  return Array.from({ length: RULES.bellStart }, (_, index) => index + 1);
}
