// Reward draft: three real Hour cards offered after a win, plus the bot's value read.
import { CARDS, instantiateCard, liveEnd, deadEnd } from './cards.js';
import { createRng } from './random.js';

export function generateDraftOptions({ rivalIndex = 0, seed = 1, count = 3 } = {}) {
  const rng = createRng((Number(seed) >>> 0) + rivalIndex * 3571 + 99);
  const options = [];
  const used = new Set();
  let cursor = (rivalIndex * 17 + 5 + Math.floor(rng() * 37)) % CARDS.length;
  let guard = 0;
  while (options.length < count && guard < 400) {
    guard += 1;
    const def = CARDS[cursor % CARDS.length];
    if (!used.has(def.id)) {
      const card = instantiateCard(def, 'day', `draft-${rivalIndex}-${options.length}-${def.id}`);
      const strong = card.day.value >= 5 || card.dusk.value >= 5 || card.day.cost === 1 || card.dusk.cost === 1;
      if (strong || guard > 120) {
        used.add(def.id);
        options.push(card);
      }
    }
    cursor += 7 + Math.floor(rng() * 5);
  }
  return options;
}

export function draftValue(card) {
  const a = liveEnd(card);
  const b = deadEnd(card);
  const best = Math.max(a.value - a.cost * 1.1, b.value - b.cost * 1.1);
  const cheap = Math.min(a.cost, b.cost) === 1 ? 1.5 : 0;
  const suitBonus = a.suit === 'frost' || b.suit === 'frost' ? 0.6 : 0;
  return best + cheap + suitBonus;
}

export function chooseDraftPick(options) {
  let best = options[0] || null;
  let bestValue = -Infinity;
  for (const card of options) {
    const value = draftValue(card);
    if (value > bestValue) {
      bestValue = value;
      best = card;
    }
  }
  return best;
}

export function validateDraftData() {
  const options = generateDraftOptions({ rivalIndex: 1, seed: 7 });
  return {
    options: options.length,
    unique: new Set(options.map((card) => card.id)).size,
    names: options.map((card) => card.name),
  };
}
