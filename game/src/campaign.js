// Campaign progress: deck, unlocked relics, completed contracts, score and rival ladder.
import { RIVALS } from './rivals.js';
import { STARTER_DECK_IDS } from './cards.js';
import { PASSIVE_RELICS, sumRelicMods } from './relics.js';

export function createCampaign(seed = 1) {
  return {
    seed,
    rivalIndex: 0,
    deckIds: [...STARTER_DECK_IDS],
    unlockedRelics: ['deep_pocket'],
    completedContracts: [],
    score: 0,
    wins: 0,
    history: [],
  };
}

export function currentRival(campaign) {
  return campaign.rivalIndex < RIVALS.length ? RIVALS[campaign.rivalIndex] : null;
}

export function campaignMods(campaign) {
  return sumRelicMods(campaign.unlockedRelics);
}

export function applyRelicUnlocks(campaign) {
  const newly = [];
  for (const relic of PASSIVE_RELICS) {
    if (campaign.unlockedRelics.includes(relic.id)) continue;
    const [kind, raw] = String(relic.unlock).split(':');
    const amount = Number(raw);
    const unlocked = kind === 'rival' ? campaign.wins >= amount : campaign.completedContracts.length >= amount;
    if (unlocked) {
      campaign.unlockedRelics.push(relic.id);
      newly.push(relic);
    }
  }
  return newly;
}

export function recordVictory(campaign, duel, newlyContracts = []) {
  const rival = RIVALS[duel.rivalIndex];
  campaign.wins += 1;
  campaign.score += duel.finalScore || 0;
  for (const contract of newlyContracts) {
    if (!campaign.completedContracts.includes(contract.id)) campaign.completedContracts.push(contract.id);
  }
  campaign.history.push({
    rivalId: rival.id,
    rivalName: rival.name,
    result: 'victory',
    grade: duel.grade,
    score: duel.finalScore,
    turns: duel.turn,
    hp: duel.player.hp,
    contracts: newlyContracts.map((contract) => contract.id),
  });
  campaign.rivalIndex = Math.min(RIVALS.length, campaign.rivalIndex + 1);
  const unlocked = applyRelicUnlocks(campaign);
  return { unlocked };
}

export function recordDefeat(campaign, duel) {
  const rival = RIVALS[duel.rivalIndex];
  campaign.score += duel.finalScore || 0;
  campaign.history.push({
    rivalId: rival.id,
    rivalName: rival.name,
    result: 'defeat',
    grade: duel.grade,
    score: duel.finalScore,
    turns: duel.turn,
    hp: duel.player.hp,
    rivalHp: duel.rival.hp,
  });
  return campaign;
}

export function advanceDraft(campaign, cardId) {
  if (!cardId) return campaign;
  campaign.deckIds.push(cardId);
  return campaign;
}

export function isCampaignComplete(campaign) {
  return campaign.rivalIndex >= RIVALS.length;
}

export function campaignProgress(campaign) {
  return {
    wins: campaign.wins,
    total: RIVALS.length,
    currentRival: currentRival(campaign),
    deckSize: campaign.deckIds.length,
    relicsUnlocked: campaign.unlockedRelics.length,
    contractsCompleted: campaign.completedContracts.length,
    score: campaign.score,
  };
}

export function startingRivalIndex(campaign) {
  return campaign.rivalIndex;
}
