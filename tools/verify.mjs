// Local verification: true counts, Toll rule tests, and the bot's 12-rival campaign with PAY/REFUSE branch counts.
import { execFileSync } from 'node:child_process';
import { CARDS, STARTER_DECK_IDS, validateCardData } from '../game/src/cards.js';
import { SUITS } from '../game/src/suits.js';
import { RIVALS, validateRivalData } from '../game/src/rivals.js';
import { CONTRACTS, validateContractData } from '../game/src/contracts.js';
import { RELICS, validateRelicData } from '../game/src/relics.js';
import { validateDraftData } from '../game/src/draft.js';
import { validateDuelData } from '../game/src/duel.js';
import { validateTollData } from '../game/src/toll.js';
import { runCampaignBot } from '../game/src/bot.js';

const args = new Set(process.argv.slice(2));

function printRun(run, label) {
  console.log(`\nBOT CAMPAIGN ${label}`);
  for (const entry of run.results) {
    const extra = entry.result === 'victory'
      ? `pick=${entry.pick} contracts=${entry.contracts.length} unlocked=${entry.unlocked.length} paid=${entry.tollsPaid} refused=${entry.tollsRefused}`
      : `rivalHp=${entry.rivalHp} playerHp=${entry.playerHp} paid=${entry.tollsPaid} refused=${entry.tollsRefused}`;
    console.log(`R${String(entry.rivalIndex + 1).padStart(2, '0')} ${entry.result.toUpperCase()} ${entry.rival} grade=${entry.grade} turns=${entry.turns} hp=${entry.playerHp} score=${entry.score} deck=${entry.deckSize} ${extra}`);
  }
  console.log(`BOT RESULT ${run.wins}/${run.total} rivals | paid=${run.tollsPaid} refused=${run.tollsRefused} | paidTotal=${run.tollPaidTotal} refusedTotal=${run.tollRefusedTotal} | deck=${run.deckSize} | contracts=${run.contractsCompleted}/${CONTRACTS.length} | relics=${run.relicsUnlocked}/${RELICS.length} | score=${run.score}`);
}

if (args.has('--seeds')) {
  let failed = 0;
  for (const seed of [1, 2, 3, 4, 5]) {
    const run = runCampaignBot({ seed });
    const ok = run.wins === 12;
    if (!ok) failed += 1;
    console.log(`SEED ${seed} BOT ${run.wins}/${run.total} paid=${run.tollsPaid} refused=${run.tollsRefused} paidTotal=${run.tollPaidTotal} refusedTotal=${run.tollRefusedTotal} ${ok ? 'PASS' : 'FAIL'}`);
  }
  process.exitCode = failed > 0 ? 1 : 0;
} else if (args.has('--branches')) {
  let failed = 0;
  const cases = [
    { seed: 1, policy: 'refuse' },
    { seed: 11, policy: 'pay' },
    { seed: 12, policy: 'pay' },
  ];
  for (const item of cases) {
    const run = runCampaignBot({ seed: item.seed, tollPolicy: item.policy });
    const ok = run.wins < 12;
    if (!ok) failed += 1;
    console.log(`BRANCH seed=${item.seed} policy=${item.policy} BOT ${run.wins}/${run.total} paid=${run.tollsPaid} refused=${run.tollsRefused} ${ok ? 'PASS (forced branch loses)' : 'FAIL (forced branch wins every duel)'}`);
  }
  process.exitCode = failed > 0 ? 1 : 0;
} else {
  const data = {
    cards: validateCardData(),
    suits: SUITS.length,
    rivals: validateRivalData(),
    contracts: validateContractData(),
    relics: validateRelicData(),
    draft: validateDraftData(),
    duel: validateDuelData(),
    toll: validateTollData(),
  };
  console.log('DATA', JSON.stringify(data, null, 2));

  console.log('\nTOLL TESTS tools/toll.test.mjs');
  let tollOut = '';
  try {
    tollOut = execFileSync(process.execPath, ['tools/toll.test.mjs'], { encoding: 'utf8' });
    console.log(tollOut.trim());
  } catch (error) {
    tollOut = `${error.stdout || ''}${error.stderr || ''}`;
    console.log(tollOut.trim());
  }
  const tollPassed = /TOLL TESTS (\d+) passed, 0 failed/.exec(tollOut);

  const run = runCampaignBot({ seed: 1 });
  printRun(run, 'seed=1');

  const checks = [
    ['cards=144', CARDS.length === 144],
    ['suits=5', SUITS.length === 5],
    ['rivals=12', RIVALS.length === 12],
    ['contracts=36', CONTRACTS.length === 36],
    ['relics=24', RELICS.length === 24],
    ['starter=24', STARTER_DECK_IDS.length === 24],
    ['toll-tests-pass', Boolean(tollPassed)],
    ['bot=12/12', run.wins === 12 && run.total === 12],
    ['bot-both-branches', run.tollsPaid > 0 && run.tollsRefused > 0],
  ];
  let failed = 0;
  for (const [name, ok] of checks) {
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
    if (!ok) failed += 1;
  }
  if (run.wins === 12 && run.total === 12) {
    console.log(`BOT 12/12 (seed 1) paid=${run.tollsPaid} refused=${run.tollsRefused}`);
  } else {
    console.log(`BOT ${run.wins}/${run.total} (seed 1)`);
  }
  process.exitCode = failed > 0 ? 1 : 0;
}
