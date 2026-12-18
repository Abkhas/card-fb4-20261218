// 24 relics: four always-ready priced tools and twenty passive campaign rewards.
export const ACTIVE_RELICS = [
  {
    id: 'brass_key',
    name: 'Brass Key',
    verb: 'FLIP',
    price: 1,
    action: 'flip',
    icon: 'key',
    desc: 'Wake the other end of the selected Hour.',
  },
  {
    id: 'iron_clasp',
    name: 'Iron Clasp',
    verb: 'WARD',
    price: 1,
    action: 'ward',
    amount: 2,
    icon: 'clasp',
    desc: 'Add 2 Ward to your pool before the rival strikes.',
  },
  {
    id: 'red_salve',
    name: 'Red Salve',
    verb: 'MEND',
    price: 1,
    action: 'mend',
    amount: 2,
    icon: 'salve',
    desc: 'Add 2 Mend to your pool; it heals at the start of your turn.',
  },
  {
    id: 'clapper',
    name: 'Clapper',
    verb: 'RING',
    price: 1,
    action: 'ring',
    icon: 'clapper',
    desc: 'At Bell 1–3: steal the chain total, draw 2, reset Bell to 6. Toll +1.',
  },
];

export const PASSIVE_RELICS = [
  { id: 'iron_heart', name: 'Iron Heart', price: 0, unlock: 'rival:1', mod: { maxHp: 2 }, desc: '+2 max HP.' },
  { id: 'bell_ear', name: 'Bell Ear', price: 0, unlock: 'rival:2', mod: { ringDamage: 1 }, desc: '+1 Ring damage.' },
  { id: 'salve_tin', name: 'Salve Tin', price: 0, unlock: 'rival:3', mod: { mend: 1 }, desc: '+1 Mend heal.' },
  { id: 'clasp_plate', name: 'Clasp Plate', price: 0, unlock: 'rival:4', mod: { ward: 1 }, desc: '+1 Ward tool.' },
  { id: 'deep_pocket', name: 'Deep Pocket', price: 0, unlock: 'rival:5', mod: { maxEnergy: 1 }, desc: '+1 max energy each turn.' },
  { id: 'steady_hand', name: 'Steady Hand', price: 0, unlock: 'rival:6', mod: { startingWard: 2 }, desc: 'Start each duel with 2 Ward.' },
  { id: 'lucky_coin', name: 'Lucky Coin', price: 0, unlock: 'rival:7', mod: { startScore: 10 }, desc: '+10 starting score.' },
  { id: 'thick_coat', name: 'Thick Coat', price: 0, unlock: 'rival:8', mod: { maxHp: 3 }, desc: '+3 max HP.' },
  { id: 'bell_ring', name: 'Bell Ring', price: 0, unlock: 'rival:9', mod: { ringHeal: 2 }, desc: 'Ring also heals 2 HP.' },
  { id: 'second_wind', name: 'Second Wind', price: 0, unlock: 'rival:10', mod: { maxHp: 2 }, desc: '+2 max HP.' },
  { id: 'grand_heart', name: 'Grand Heart', price: 0, unlock: 'rival:11', mod: { maxHp: 4 }, desc: '+4 max HP.' },
  { id: 'toll_breaker', name: 'Toll Breaker', price: 0, unlock: 'rival:12', mod: { ringDamage: 2 }, desc: '+2 Ring damage.' },
  { id: 'contract_coin', name: 'Contract Coin', price: 0, unlock: 'contracts:4', mod: { startScore: 5 }, desc: '+5 starting score.' },
  { id: 'contract_heart', name: 'Contract Heart', price: 0, unlock: 'contracts:8', mod: { maxHp: 1 }, desc: '+1 max HP.' },
  { id: 'contract_ward', name: 'Contract Ward', price: 0, unlock: 'contracts:12', mod: { ward: 1 }, desc: '+1 Ward tool.' },
  { id: 'contract_mend', name: 'Contract Mend', price: 0, unlock: 'contracts:16', mod: { mend: 1 }, desc: '+1 Mend heal.' },
  { id: 'contract_ring', name: 'Contract Ring', price: 0, unlock: 'contracts:20', mod: { ringDamage: 1 }, desc: '+1 Ring damage.' },
  { id: 'contract_draw', name: 'Contract Draw', price: 0, unlock: 'contracts:24', mod: { ringDraw: 1 }, desc: '+1 card drawn on Ring.' },
  { id: 'contract_guard', name: 'Contract Guard', price: 0, unlock: 'contracts:28', mod: { startingWard: 1 }, desc: 'Start each duel with 1 Ward.' },
  { id: 'contract_heart2', name: 'Contract Heart II', price: 0, unlock: 'contracts:32', mod: { maxHp: 2 }, desc: '+2 max HP.' },
];

export const RELICS = [...ACTIVE_RELICS, ...PASSIVE_RELICS];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map((relic) => [relic.id, relic]));

export function emptyMods() {
  return {
    maxHp: 0,
    maxEnergy: 0,
    ringDamage: 0,
    ward: 0,
    mend: 0,
    ringDraw: 0,
    ringHeal: 0,
    startingWard: 0,
    startScore: 0,
  };
}

export function sumRelicMods(unlockedIds) {
  const mods = emptyMods();
  for (const id of unlockedIds) {
    const relic = RELIC_BY_ID[id];
    if (!relic || !relic.mod) continue;
    for (const [key, value] of Object.entries(relic.mod)) mods[key] = (mods[key] || 0) + value;
  }
  return mods;
}

export function activeRelicById(id) {
  return ACTIVE_RELICS.find((relic) => relic.id === id) || null;
}

export function validateRelicData() {
  return {
    total: RELICS.length,
    active: ACTIVE_RELICS.length,
    passive: PASSIVE_RELICS.length,
    uniqueIds: new Set(RELICS.map((relic) => relic.id)).size,
  };
}
