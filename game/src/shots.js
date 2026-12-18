// Deterministic screenshot staging: every frame is a real engine state reached by legal play.
import { STARTER_DECK_IDS, liveEnd } from './cards.js';
import { RIVALS } from './rivals.js';
import { emptyMods } from './relics.js';
import { createDuel, playCard, endPlayerTurn, ringBell, useRelic, refuseToll } from './duel.js';
import { botDuel, runCampaignBot } from './bot.js';
import { campaignMods } from './campaign.js';
import { evaluateContracts, contractsForRival, CONTRACTS } from './contracts.js';
import { generateDraftOptions, chooseDraftPick } from './draft.js';
import { intentFor } from './intent.js';
import { createAnimations, settleAnimations } from './animations.js';

function settled() {
  const anim = createAnimations();
  settleAnimations(anim);
  return anim;
}

function assert(condition, message) {
  if (!condition) throw new Error(`shot staging failed: ${message}`);
}

function play(duel, id) {
  const card = duel.hand.find((item) => item.id === id && item.live === 'day');
  assert(card, `missing card ${id}`);
  const result = playCard(duel, card.uid);
  assert(result.ok && !result.victory && !result.defeat, `play failed for ${id}`);
  return result;
}

export function stageCover() {
  // Seed 638, turn 4: one refused Toll, two rings, Sable at 50/100 with 18 Ward, Toll 2 due.
  const duel = createDuel({ rivalIndex: 0, seed: 638, deckIds: STARTER_DECK_IDS, mods: { ...emptyMods(), maxEnergy: 1 } });
  // Turn 1: three Frost cards build a Ward chain; Sable's THEN 9 is absorbed.
  const frost = duel.hand
    .filter((card) => liveEnd(card).suit === 'frost' && liveEnd(card).cost === 1)
    .sort((a, b) => liveEnd(a).value - liveEnd(b).value)
    .slice(0, 3);
  assert(frost.length === 3, 'cover needs three Frost cards in the opening hand');
  for (const card of frost) {
    const result = playCard(duel, card.uid);
    assert(result.ok && !result.victory && !result.defeat, `turn 1 Frost play failed for ${card.name}`);
  }
  assert(!endPlayerTurn(duel).outcome, 'turn 1 should not end the duel');
  // Turn 2: Thorn 5 (halved to 2), Thorn 4, Thorn 2 -> 2 + 4 + 2 + CHAIN 6 = 14.
  for (const id of ['hour-033', 'hour-018', 'hour-028']) play(duel, id);
  const ring1 = ringBell(duel);
  assert(ring1.ok && !ring1.victory && ring1.damage === 14 && ring1.raw === 14, `first ring should steal 14, got ${JSON.stringify(ring1)}`);
  const ref1 = refuseToll(duel);
  assert(ref1.ok && ref1.wardGain === 6 && ref1.nextGain === 2, 'first Toll should be refused for +6 Ward and +2 NEXT');
  assert(useRelic(duel, 'iron_clasp').ok, 'turn 2 WARD should resolve');
  assert(!endPlayerTurn(duel).outcome, 'turn 2 should not end the duel');
  // Turn 3: no cards; WARD + MEND blunt Sable's 13 and heal 2 at the start of turn 4.
  assert(useRelic(duel, 'iron_clasp').ok, 'turn 3 WARD should resolve');
  assert(useRelic(duel, 'red_salve').ok, 'turn 3 MEND should resolve');
  assert(!endPlayerTurn(duel).outcome, 'turn 3 should not end the duel');
  // Turn 4: Thorn 3, Thorn 3 -> 3→1 + 3 + CHAIN 3 + TWIN 4 = 11; WARD, MEND, RING.
  for (const id of ['hour-003', 'hour-043']) play(duel, id);
  assert(useRelic(duel, 'iron_clasp').ok, 'turn 4 WARD should resolve');
  assert(useRelic(duel, 'red_salve').ok, 'turn 4 MEND should resolve');
  const ring2 = ringBell(duel);
  assert(ring2.ok && !ring2.victory && ring2.damage === 11 && ring2.raw === 11, `second ring should steal 11, got ${JSON.stringify(ring2)}`);
  assert(duel.phase === 'player', 'cover must be a live player turn');
  assert(duel.turn === 4, `cover turn should be 4, got ${duel.turn}`);
  assert(duel.bell === 6, `cover Bell should be 6, got ${duel.bell}`);
  assert(duel.energy === 0 && duel.maxEnergy === 5, `cover energy should be 0/5, got ${duel.energy}/${duel.maxEnergy}`);
  assert(duel.player.hp === 11 && duel.player.ward === 2 && duel.player.mend === 2, `cover player mismatch ${duel.player.hp}/${duel.player.ward}/${duel.player.mend}`);
  assert(duel.rival.hp === 50 && duel.rival.maxHp === 100 && duel.rival.ward === 18, `cover Sable mismatch ${duel.rival.hp}/${duel.rival.maxHp}/${duel.rival.ward}`);
  assert(duel.intent.then === 11 && duel.intent.baseThen === 9 && duel.intent.thenBonus === 2, `cover NEXT mismatch ${JSON.stringify(duel.intent)}`);
  assert(duel.toll === 2 && duel.tollDue === true && duel.tollRefusals === 1 && duel.tollPaid === 0, `cover Toll mismatch ${duel.toll}/${duel.tollDue}/${duel.tollRefusals}/${duel.tollPaid}`);
  assert(duel.tollSplit && duel.tollSplit.wardPay === 1 && duel.tollSplit.mendPay === 1, `cover split mismatch ${JSON.stringify(duel.tollSplit)}`);
  assert(duel.chain.length === 2 && duel.hand.length === 8, `cover chain/hand mismatch ${duel.chain.length}/${duel.hand.length}`);
  assert(duel.lastArithmetic === '3→1 + 3 + CHAIN +3 + TWIN +4 = 11', `cover arithmetic mismatch: ${duel.lastArithmetic}`);
  return { screen: 'cover', duel, animations: settled(), hover: null, time: 0 };
}

export function stageTitle() {
  const run = runCampaignBot({ seed: 1, maxRivals: 4 });
  assert(run.wins === 4, `title staging expected 4 wins, got ${run.wins}`);
  return { screen: 'title', campaign: run.campaign, animations: settled(), hover: null, time: 0 };
}

export function stageDraft() {
  const run = runCampaignBot({ seed: 1, maxRivals: 2 });
  assert(run.wins === 2, `draft staging expected 2 wins, got ${run.wins}`);
  const options = generateDraftOptions({ rivalIndex: 1, seed: 1 + 40, count: 3 });
  const nextRival = RIVALS[2];
  const contracts = contractsForRival(2);
  assert(contracts.length === 3, `draft staging expected 3 next contracts, got ${contracts.length}`);
  const draft = {
    options,
    rivalIndex: 1,
    defeatedName: RIVALS[1].name,
    nextRival,
    nextIntent: intentFor(nextRival, 1),
    combo: { label: 'TWIN MELD + CHAIN', line: '6 + 6 + 4 + CHAIN +6 + TWIN +4 = 26' },
    contracts,
    contractsCleared: run.campaign.completedContracts.length,
    contractsTotal: CONTRACTS.length,
  };
  return { screen: 'draft', draft, campaign: run.campaign, animations: settled(), hover: null, time: 0 };
}

function recklessDuel(duel) {
  let guard = 0;
  while (duel.phase === 'player' && guard < 60) {
    let played = true;
    while (played && duel.phase === 'player') {
      played = false;
      for (const card of duel.hand) {
        const live = card.live === 'dusk' ? card.dusk : card.day;
        if (duel.energy >= live.cost) {
          const result = playCard(duel, card.uid);
          if (result.ok) {
            played = true;
            break;
          }
        }
      }
    }
    if (duel.phase === 'player') endPlayerTurn(duel);
    guard += 1;
  }
  return duel;
}

export function stageResult() {
  const run = runCampaignBot({ seed: 1, maxRivals: 1 });
  const campaign = run.campaign;
  const victoryState = createDuel({
    rivalIndex: 1,
    deckIds: campaign.deckIds,
    seed: 1 + 101,
    mods: campaignMods(campaign),
  });
  botDuel(victoryState);
  assert(victoryState.phase === 'victory', `victory staging failed: ${victoryState.phase}`);
  const contracts = evaluateContracts(victoryState, campaign.completedContracts);
  const options = generateDraftOptions({ rivalIndex: 1, seed: 1 + 40, count: 3 });
  const rewardCard = chooseDraftPick(options);

  const defeatState = createDuel({
    rivalIndex: 3,
    seed: 6,
    deckIds: STARTER_DECK_IDS,
    mods: { ...emptyMods(), maxEnergy: 1 },
  });
  recklessDuel(defeatState);
  assert(defeatState.phase === 'defeat', `defeat staging failed: ${defeatState.phase}`);
  assert(defeatState.grade === 'C', `defeat grade should be C, got ${defeatState.grade}`);
  const keyCards = defeatState.rival.played.slice(-3).reverse();
  const threatLine = `THEN ${defeatState.intent.then} · RING 9 ×${defeatState.stats.rivalRings} · OVERBURN 6 ×${defeatState.stats.overburns}`;
  return {
    screen: 'result-split',
    victoryState,
    defeatState,
    rewardCard,
    contracts,
    keyCards,
    threatLine,
    animations: settled(),
    hover: null,
    time: 0,
  };
}

export function stageShot(name) {
  if (name === 'cover') return stageCover();
  if (name === 'title') return stageTitle();
  if (name === 'draft') return stageDraft();
  if (name === 'result') return stageResult();
  return null;
}

export function validateShotStaging() {
  const cover = stageCover();
  const title = stageTitle();
  const draft = stageDraft();
  const result = stageResult();
  return {
    cover: {
      turn: cover.duel.turn, bell: cover.duel.bell, energy: cover.duel.energy, maxEnergy: cover.duel.maxEnergy,
      arithmetic: cover.duel.lastArithmetic, rivalHp: cover.duel.rival.hp, rivalWard: cover.duel.rival.ward,
      playerHp: cover.duel.player.hp, ward: cover.duel.player.ward, mend: cover.duel.player.mend,
      toll: cover.duel.toll, tollDue: cover.duel.tollDue, next: cover.duel.intent.then,
      hand: cover.duel.hand.length, paid: cover.duel.tollPaid, refused: cover.duel.tollRefusals,
    },
    title: { wins: title.campaign.wins, rivalIndex: title.campaign.rivalIndex, deck: title.campaign.deckIds.length },
    draft: {
      options: draft.draft.options.map((card) => card.name), next: draft.draft.nextRival.name,
      intent: draft.draft.nextIntent.shortText, contracts: draft.draft.contracts.map((contract) => contract.title),
      cleared: draft.draft.contractsCleared,
    },
    result: { victory: result.victoryState.grade, victoryScore: result.victoryState.finalScore, defeat: result.defeatState.grade, defeatScore: result.defeatState.finalScore, keyCards: result.keyCards.map((card) => card.name), threat: result.threatLine },
  };
}
