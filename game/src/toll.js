// Sable's Toll: outstanding debt, PAY/REFUSE resolution and the Ward+Mend split.
import { RULES } from './config.js';
import { intentFor } from './intent.js';

export function tollShortfall(state) {
  const pools = state.player.ward + state.player.mend;
  return Math.max(0, state.toll - pools);
}

export function canPayToll(state) {
  return Boolean(state.tollDue) && state.toll > 0 && tollShortfall(state) === 0;
}

export function tollSplitBounds(state) {
  const toll = state.toll;
  const ward = state.player.ward;
  const mend = state.player.mend;
  return {
    minWard: Math.max(0, toll - mend),
    maxWard: Math.min(toll, ward),
  };
}

export function defaultTollSplit(state) {
  const toll = state.toll;
  const ward = state.player.ward;
  const mend = state.player.mend;
  const { minWard, maxWard } = tollSplitBounds(state);
  if (maxWard < minWard) return { wardPay: 0, mendPay: 0 };
  let wardPay;
  if (ward > 0 && mend > 0) {
    wardPay = Math.ceil(toll / 2);
  } else if (ward > 0) {
    wardPay = Math.min(toll, ward);
  } else {
    wardPay = 0;
  }
  wardPay = Math.max(minWard, Math.min(maxWard, wardPay));
  return { wardPay, mendPay: toll - wardPay };
}

export function normalizeTollSplit(state, split) {
  const toll = state.toll;
  const { minWard, maxWard } = tollSplitBounds(state);
  if (maxWard < minWard) return { wardPay: 0, mendPay: 0 };
  let wardPay = split && Number.isFinite(split.wardPay)
    ? Math.round(split.wardPay)
    : defaultTollSplit(state).wardPay;
  wardPay = Math.max(minWard, Math.min(maxWard, wardPay));
  return { wardPay, mendPay: toll - wardPay };
}

export function adjustTollSplit(state, delta) {
  if (!state.tollDue) return null;
  const current = normalizeTollSplit(state, state.tollSplit);
  const next = normalizeTollSplit(state, { wardPay: current.wardPay + delta });
  state.tollSplit = next;
  return next;
}

export function payToll(state, split = null) {
  if (state.phase !== 'player') return { ok: false, error: 'not player turn' };
  if (!state.tollDue || state.toll <= 0) return { ok: false, error: 'no toll due' };
  if (!canPayToll(state)) {
    return {
      ok: false,
      error: 'not enough ward and mend',
      toll: state.toll,
      shortfall: tollShortfall(state),
    };
  }
  const toll = state.toll;
  const paid = normalizeTollSplit(state, split || state.tollSplit);
  state.player.ward -= paid.wardPay;
  state.player.mend -= paid.mendPay;
  state.toll = 0;
  state.tollDue = false;
  state.tollSplit = null;
  state.tollPaid += 1;
  state.stats.tollsPaid += 1;
  state.stats.tollPaidTotal += toll;
  state.lastToll = {
    action: 'pay',
    toll,
    wardPay: paid.wardPay,
    mendPay: paid.mendPay,
    splitText: `WARD ${paid.wardPay} + MEND ${paid.mendPay}`,
  };
  return {
    ok: true,
    action: 'payToll',
    toll,
    wardPay: paid.wardPay,
    mendPay: paid.mendPay,
    splitText: state.lastToll.splitText,
  };
}

export function refuseToll(state) {
  if (state.phase !== 'player') return { ok: false, error: 'not player turn' };
  if (!state.tollDue || state.toll <= 0) return { ok: false, error: 'no toll due' };
  const toll = state.toll;
  state.rival.ward += RULES.tollRefuseWard;
  state.tollNextBonus += RULES.tollRefuseNext;
  state.tollRefusals += 1;
  state.stats.tollsRefused += 1;
  state.stats.tollRefusedTotal += toll;
  state.intent = intentFor(state.rivalDef, state.turn, state.tollNextBonus);
  state.tollDue = false;
  state.tollSplit = null;
  state.lastToll = {
    action: 'refuse',
    toll,
    wardGain: RULES.tollRefuseWard,
    nextGain: RULES.tollRefuseNext,
    newThen: state.intent.then,
  };
  return {
    ok: true,
    action: 'refuseToll',
    toll,
    wardGain: RULES.tollRefuseWard,
    nextGain: RULES.tollRefuseNext,
    newThen: state.intent.then,
    rivalWard: state.rival.ward,
  };
}

export function validateTollData() {
  return {
    refuseWard: RULES.tollRefuseWard,
    refuseNext: RULES.tollRefuseNext,
    payPools: ['ward', 'mend'],
  };
}
