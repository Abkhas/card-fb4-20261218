// Local verification: data counts, rules smoke test and the greedy bot's 12-rival campaign.
import { CARDS, STARTER_DECK_IDS, validateCardData } from '../game/src/cards.js';
import { SUITS } from '../game/src/suits.js';
import { RIVALS, validateRivalData } from '../game/src/rivals.js';
import { CONTRACTS, validateContractData } from '../game/src/contracts.js';
import { RELICS, validateRelicData } from '../game/src/relics.js';
import { validateDraftData } from '../game/src/draft.js';
import { validateDuelData, createDuel } from '../game/src/duel.js';
import { runCampaignBot } from '../game/src/bot.js';

const data = {
  cards: validateCardData(),
  suits: SUITS.length,
  rivals: validateRivalData(),
  contracts: validateContractData(),
  relics: validateRelicData(),
  draft: validateDraftData(),
  duel: validateDuelData(),
};

console.log('DATA', JSON.stringify(data, null, 2));

const run = runCampaignBot({ seed: 1 });
console.log('\nBOT CAMPAIGN');
for (const entry of run.results) {
  const extra = entry.result === 'victory'
    ? `pick=${entry.pick} contracts=${entry.contracts.length} unlocked=${entry.unlocked.length}`
    : `rivalHp=${entry.rivalHp} playerHp=${entry.playerHp}`;
  console.log(`R${String(entry.rivalIndex + 1).padStart(2, '0')} ${entry.result.toUpperCase()} ${entry.rival} grade=${entry.grade} turns=${entry.turns} hp=${entry.playerHp} score=${entry.score} deck=${entry.deckSize} ${extra}`);
}
console.log(`\nBOT RESULT ${run.wins}/${run.total} rivals | deck=${run.deckSize} | contracts=${run.contractsCompleted}/${CONTRACTS.length} | relics=${run.relicsUnlocked}/${RELICS.length} | score=${run.score}`);

const checks = [
  ['cards=144', CARDS.length === 144],
  ['suits=5', SUITS.length === 5],
  ['rivals=12', RIVALS.length === 12],
  ['contracts=36', CONTRACTS.length === 36],
  ['relics=24', RELICS.length === 24],
  ['starter=24', STARTER_DECK_IDS.length === 24],
  ['bot=12/12', run.wins === 12],
];
let failed = 0;
for (const [name, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  if (!ok) failed += 1;
}
process.exitCode = failed > 0 ? 1 : 0;
