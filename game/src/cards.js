// 144 original two-ended Hour cards, plus deck construction and end helpers.
import { SUITS, suitOf } from './suits.js';
import { RULES } from './config.js';
import { shuffle } from './random.js';

const PREFIXES = [
  'Ashen', 'Brass', 'Cinder', 'Dusk', 'Ember', 'Frost',
  'Gilded', 'Hollow', 'Iron', 'Midnight', 'Oath', 'Thorn',
];
const SUFFIXES = [
  'Verdict', 'Clause', 'Oath', 'Toll', 'Whisper', 'Ledger',
  'Mask', 'Key', 'Bell', 'Spark', 'Veil', 'Crown',
];

function costFor(value, index) {
  if (value <= 5) return 1;
  if (value <= 7) return index % 3 === 0 ? 1 : 2;
  return index % 4 === 0 ? 2 : 3;
}

function makeEnd(suit, value, cost) {
  return { suit: suit.id, value, cost, kind: suit.kind };
}

function buildCard(index) {
  const daySuit = SUITS[index % SUITS.length];
  let duskSuit = SUITS[(index + 2 + Math.floor(index / 5)) % SUITS.length];
  if (duskSuit.id === daySuit.id) duskSuit = SUITS[(index + 3) % SUITS.length];
  const dayValue = 2 + ((index * 7 + 3) % 8);
  const duskValue = 2 + ((index * 5 + 6) % 8);
  return {
    id: `hour-${String(index + 1).padStart(3, '0')}`,
    index,
    name: `${PREFIXES[index % PREFIXES.length]} ${SUFFIXES[Math.floor(index / PREFIXES.length) % SUFFIXES.length]}`,
    day: makeEnd(daySuit, dayValue, costFor(dayValue, index)),
    dusk: makeEnd(duskSuit, duskValue, costFor(duskValue, index + 7)),
  };
}

export const CARDS = Array.from({ length: 144 }, (_, index) => buildCard(index));
export const CARD_BY_ID = Object.fromEntries(CARDS.map((card) => [card.id, card]));

function chooseStarterIds() {
  const picks = [];
  for (const suit of SUITS) {
    const pool = CARDS.filter((card) => card.day.suit === suit.id && card.day.cost === 1 && card.day.value >= 3 && card.day.value <= 6);
    for (const card of pool.slice(0, 4)) picks.push(card.id);
  }
  for (const suit of SUITS) {
    if (picks.length >= RULES.starterDeckSize) break;
    const pool = CARDS.filter((card) => card.day.suit === suit.id && card.day.cost === 1 && !picks.includes(card.id));
    if (pool[0]) picks.push(pool[0].id);
  }
  for (const card of CARDS) {
    if (picks.length >= RULES.starterDeckSize) break;
    if (card.day.cost === 1 && !picks.includes(card.id)) picks.push(card.id);
  }
  return picks.slice(0, RULES.starterDeckSize);
}

export const STARTER_DECK_IDS = chooseStarterIds();

export function instantiateCard(cardOrId, live = 'day', uid = null) {
  const def = typeof cardOrId === 'string' ? CARD_BY_ID[cardOrId] : cardOrId;
  return {
    id: def.id,
    index: def.index,
    name: def.name,
    day: { ...def.day },
    dusk: { ...def.dusk },
    live,
    uid: uid ?? `${def.id}-${live}-${Math.floor(Math.random() * 1e9)}`,
  };
}

export function buildDeckFromIds(ids) {
  return ids.map((id, index) => instantiateCard(id, 'day', `${id}-deck-${index}`));
}

export function shuffleDeck(cards, rng) {
  return shuffle(cards, rng);
}

export function liveEnd(card) {
  return card.live === 'dusk' ? card.dusk : card.day;
}

export function deadEnd(card) {
  return card.live === 'dusk' ? card.day : card.dusk;
}

export function flipCard(card) {
  return { ...card, live: card.live === 'dusk' ? 'day' : 'dusk' };
}

export function cardSuitColor(card, which = 'live') {
  const end = which === 'live' ? liveEnd(card) : deadEnd(card);
  return suitOf(end.suit).color;
}

export function endLabel(end) {
  const suit = suitOf(end.suit);
  return `${suit.name} ${end.value} (${end.cost})`;
}

export function cardSummary(card) {
  const live = liveEnd(card);
  const dead = deadEnd(card);
  return `${card.name}: ${endLabel(live)} / ${endLabel(dead)}`;
}

export function validateCardData() {
  const names = new Set(CARDS.map((card) => card.name));
  const ids = new Set(CARDS.map((card) => card.id));
  const starter = new Set(STARTER_DECK_IDS);
  return {
    cards: CARDS.length,
    uniqueNames: names.size,
    uniqueIds: ids.size,
    starter: STARTER_DECK_IDS.length,
    starterUnique: starter.size,
    suits: SUITS.length,
  };
}
