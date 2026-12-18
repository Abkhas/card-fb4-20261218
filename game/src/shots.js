// Deterministic screenshot staging: every frame is a real engine state reached by legal play.
import { STARTER_DECK_IDS } from './cards.js';
import { RIVALS } from './rivals.js';
import { emptyMods } from './relics.js';
import { createDuel, playCard, endPlayerTurn } from './duel.js';
import { botDuel, runCampaignBot } from './bot.js';
import { campaignMods } from './campaign.js';
import { evaluateContracts } from './contracts.js';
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

export function stageCover() {
  const duel = createDuel({ rivalIndex: 0, seed: 1, deckIds: STARTER_DECK_IDS, mods: emptyMods() });
  for (const name of ['Frost Clause', 'Gilded Clause', 'Brass Oath']) {
    const card = duel.hand.find((item) => item.name === name);
    assert(card, `missing opening card ${name}`);
    const result = playCard(duel, card.uid);
    assert(result.ok && !result.victory && !result.defeat, `turn 1 play failed for ${name}`);
  }
  const end = endPlayerTurn(duel);
  assert(!end.outcome, 'turn 1 should not end the duel');
  for (const id of ['hour-003', 'hour-043', 'hour-033']) {
    const card = duel.hand.find((item) => item.id === id);
    assert(card, `missing Thorn chain card ${id}`);
    const result = playCard(duel, card.uid);
    assert(result.ok && !result.victory && !result.defeat, `Thorn chain play failed for ${id}`);
  }
  assert(duel.phase === 'player', 'cover must be a live player turn');
  assert(duel.bell === 3, `cover Bell should be 3, got ${duel.bell}`);
  assert(duel.energy === 1, `cover energy should be 1, got ${duel.energy}`);
  assert(duel.chain.length === 3, `cover chain should have 3 cards, got ${duel.chain.length}`);
  assert(duel.hand.length === 4, `cover hand should have 4 cards, got ${duel.hand.length}`);
  assert(duel.rival.hp === 14 && duel.rival.ward === 6, `cover rival state mismatch ${duel.rival.hp}/${duel.rival.ward}`);
  assert(duel.player.hp === 21, `cover player HP should be 21, got ${duel.player.hp}`);
  assert(duel.lastArithmetic === '3→1 + 3 + 5 + CHAIN +6 + TWIN +4 = 19', `cover arithmetic mismatch: ${duel.lastArithmetic}`);
  return { screen: 'duel', duel, animations: settled(), hover: null, time: 0 };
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
  const draft = {
    options,
    rivalIndex: 1,
    defeatedName: RIVALS[1].name,
    nextRival,
    nextIntent: intentFor(nextRival, 1),
    combo: { label: 'TWIN MELD + CHAIN', line: '6 + 6 + 4 + CHAIN +6 + TWIN +4 = 26' },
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
    seed: 2,
    deckIds: STARTER_DECK_IDS,
    mods: emptyMods(),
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
    cover: { bell: cover.duel.bell, energy: cover.duel.energy, arithmetic: cover.duel.lastArithmetic, rivalHp: cover.duel.rival.hp, hand: cover.duel.hand.length },
    title: { wins: title.campaign.wins, rivalIndex: title.campaign.rivalIndex, deck: title.campaign.deckIds.length },
    draft: { options: draft.draft.options.map((card) => card.name), next: draft.draft.nextRival.name, intent: draft.draft.nextIntent.shortText },
    result: { victory: result.victoryState.grade, victoryScore: result.victoryState.finalScore, defeat: result.defeatState.grade, defeatScore: result.defeatState.finalScore, keyCards: result.keyCards.map((card) => card.name), threat: result.threatLine },
  };
}
