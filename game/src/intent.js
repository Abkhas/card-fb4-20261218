// Rival NEXT/THEN intent: exact bait numbers, banner lines and the bait value rule.
export function describeBait(bait) {
  if (!bait) return 'no bait';
  if (bait.type === 'halve') return `first blow halved, +${bait.ward} ward`;
  return `first blow −${bait.cut}, +${bait.ward} ward`;
}

export function applyBaitToValue(bait, value) {
  if (!bait) return value;
  if (bait.type === 'halve') return Math.floor(value / 2);
  if (bait.type === 'cut') return Math.max(0, value - bait.cut);
  return value;
}

export function intentFor(rival, turn, thenBonus = 0) {
  const bait = rival.baits[(turn - 1) % rival.baits.length];
  const baseThen = rival.then[(turn - 1) % rival.then.length];
  const then = baseThen + thenBonus;
  const baitText = describeBait(bait);
  const line1 = `${rival.callout} NEXT: ${baitText}`;
  const line2 = `THEN: hits ${then}`;
  return {
    turn,
    bait,
    baseThen,
    then,
    thenBonus,
    baitText,
    line1,
    line2,
    text: `${line1} — ${line2}`,
    shortText: `${rival.callout} NEXT: ${baitText} — THEN: hits ${then}`,
  };
}

export function validateIntentData(RIVALS) {
  let ok = true;
  for (const rival of RIVALS) {
    if (!Array.isArray(rival.baits) || rival.baits.length === 0) ok = false;
    if (!Array.isArray(rival.then) || rival.then.length === 0) ok = false;
    for (const bait of rival.baits) {
      if (bait.type !== 'halve' && bait.type !== 'cut') ok = false;
      if (typeof bait.ward !== 'number') ok = false;
      if (bait.type === 'cut' && typeof bait.cut !== 'number') ok = false;
    }
  }
  return { ok };
}
