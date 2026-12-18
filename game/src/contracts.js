// 36 contracts: three per rival, checked against the real duel record after a win.
import { RIVALS } from './rivals.js';

const EXTRAS = [
  { key: 'ring', title: 'Answer the Bell', desc: 'Ring the Bell at least once and win.', test: (d) => d.winner === 'player' && d.stats.rings >= 1 },
  { key: 'chain3', title: 'Threefold Toll', desc: 'Win with a chain of 3 or more Hours.', test: (d) => d.winner === 'player' && d.stats.bestChain >= 3 },
  { key: 'twin', title: 'Twin Hours', desc: 'Win after a TWIN meld (+4).', test: (d) => d.winner === 'player' && d.stats.twins >= 1 },
  { key: 'noOverburn', title: 'Cold Hand', desc: 'Win without overburning.', test: (d) => d.winner === 'player' && d.stats.overburns === 0 },
  { key: 'flip', title: 'Other Side', desc: 'Flip a card and win.', test: (d) => d.winner === 'player' && d.stats.flips >= 1 },
  { key: 'ward', title: 'Iron Hour', desc: 'Absorb 6+ damage with Ward and win.', test: (d) => d.winner === 'player' && d.stats.wardAbsorbed >= 6 },
  { key: 'fast', title: 'Before Midnight', desc: 'Win in 4 turns or fewer.', test: (d) => d.winner === 'player' && d.turn <= 4 },
  { key: 'lowRing', title: 'Low Bell', desc: 'Ring the Bell at 2 or lower and win.', test: (d) => d.winner === 'player' && d.stats.lowestRing <= 2 },
];

function makeContract(rival, index, slot, template) {
  return {
    id: `contract-${String(index * 3 + slot + 1).padStart(2, '0')}`,
    rivalIndex: index,
    rivalName: rival.name,
    slot,
    key: template.key,
    title: template.title,
    desc: template.desc,
    test: template.test,
  };
}

export const CONTRACTS = RIVALS.flatMap((rival, index) => {
  const win = { key: 'win', title: `Break ${rival.name}`, desc: `Defeat ${rival.name} in a duel.`, test: (d) => d.winner === 'player' };
  const first = EXTRAS[index % EXTRAS.length];
  const second = EXTRAS[(index + 3) % EXTRAS.length];
  return [
    makeContract(rival, index, 0, win),
    makeContract(rival, index, 1, first),
    makeContract(rival, index, 2, second),
  ];
});

export const CONTRACT_BY_ID = Object.fromEntries(CONTRACTS.map((contract) => [contract.id, contract]));

export function evaluateContracts(duel, completedIds = []) {
  const done = new Set(completedIds);
  const newly = [];
  for (const contract of CONTRACTS) {
    if (done.has(contract.id)) continue;
    if (contract.rivalIndex !== duel.rivalIndex) continue;
    if (contract.test(duel)) {
      newly.push(contract);
      done.add(contract.id);
    }
  }
  return newly;
}

export function contractsForRival(index) {
  return CONTRACTS.filter((contract) => contract.rivalIndex === index);
}

export function validateContractData() {
  return {
    contracts: CONTRACTS.length,
    uniqueIds: new Set(CONTRACTS.map((contract) => contract.id)).size,
    perRival: RIVALS.map((_, index) => contractsForRival(index).length),
  };
}
