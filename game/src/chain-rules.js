// Chain and TWIN meld arithmetic, bait adjustment, damage and Ward application.
import { RULES } from './config.js';
import { liveEnd } from './cards.js';
import { applyBaitToValue } from './intent.js';

export function chainSuit(chain) {
  if (!chain || chain.length === 0) return null;
  return liveEnd(chain[0]).suit;
}

export function chainKind(chain) {
  if (!chain || chain.length === 0) return null;
  return liveEnd(chain[0]).kind;
}

export function chainPreview(chain, { bait = null, adjustFirst = false } = {}) {
  const values = chain.map((card) => liveEnd(card).value);
  const kind = chainKind(chain) || 'strike';
  const isWard = kind === 'ward';
  const links = Math.max(0, chain.length - 1);
  const chainBonus = links * RULES.chainBonus;
  let twins = 0;
  const twinPairs = [];
  for (let i = 1; i < values.length; i += 1) {
    if (values[i] === values[i - 1]) {
      twins += 1;
      twinPairs.push(i);
    }
  }
  const twinBonus = twins * RULES.twinBonus;
  const rawTotal = values.reduce((sum, value) => sum + value, 0) + chainBonus + twinBonus;
  const baitApplied = Boolean(adjustFirst && bait && !isWard && chain.length > 0);
  const adjusted = values.slice();
  if (baitApplied) adjusted[0] = applyBaitToValue(bait, values[0]);
  const total = adjusted.reduce((sum, value) => sum + value, 0) + chainBonus + twinBonus;
  const parts = adjusted.map((value, index) => {
    if (index === 0 && baitApplied && adjusted[0] !== values[0]) return `${values[0]}→${value}`;
    return String(value);
  });
  if (links > 0) parts.push(`CHAIN +${chainBonus}`);
  if (twins > 0) parts.push(`TWIN +${twinBonus}`);
  const arithmetic = `${parts.join(' + ')} = ${total}${isWard ? ' WARD' : ''}`;
  return {
    values,
    adjusted,
    kind,
    isWard,
    links,
    chainBonus,
    twins,
    twinPairs,
    twinBonus,
    rawTotal,
    total,
    baitApplied,
    damage: isWard ? 0 : total,
    ward: isWard ? total : 0,
    arithmetic,
  };
}

export function previewNextPlay(state, card) {
  const current = state.chain || [];
  const live = liveEnd(card);
  const suit = live.suit;
  const lastSuit = current.length > 0 ? liveEnd(current[current.length - 1]).suit : null;
  const continuesChain = lastSuit === suit;
  const nextChain = continuesChain ? [...current, card] : [card];
  let bait = null;
  let adjustFirst = false;
  if (continuesChain) {
    bait = state.chainBait || null;
    adjustFirst = Boolean(bait);
  } else if (state.baitPending && state.intent && state.intent.bait && live.kind !== 'ward') {
    bait = state.intent.bait;
    adjustFirst = true;
  }
  const preview = chainPreview(nextChain, { bait, adjustFirst });
  const previousTotal = continuesChain ? (state.chainTotal || 0) : 0;
  return {
    nextChain,
    preview,
    continuesChain,
    previousTotal,
    delta: preview.total - previousTotal,
    baitWillTrigger: !continuesChain && Boolean(bait) && live.kind !== 'ward',
  };
}

export function applyDamage(target, amount, { pierce = false } = {}) {
  let remaining = Math.max(0, amount);
  let absorbed = 0;
  if (!pierce && target.ward > 0) {
    absorbed = Math.min(target.ward, remaining);
    target.ward -= absorbed;
    remaining -= absorbed;
  }
  target.hp = Math.max(0, target.hp - remaining);
  return { hpLoss: remaining, absorbed };
}

export function describeRider(kind) {
  if (kind === 'strike') return 'strike';
  if (kind === 'ward') return 'ward';
  if (kind === 'pierce') return 'pierce ward';
  if (kind === 'tempo') return 'draw 1 on chain';
  if (kind === 'tithe') return '+1 energy on chain';
  return kind;
}
