// Turn-planning bot: beam-searches legal plays, flips, relics, rings, Toll choices and end-turn lines.
import { RULES } from './config.js';
import { liveEnd, deadEnd } from './cards.js';
import { isRingWindow } from './clock.js';
import { playCard, flipHandCard, ringBell, useRelic, endPlayerTurn, createDuel } from './duel.js';
import { payToll, refuseToll, canPayToll, tollSplitBounds, defaultTollSplit } from './toll.js';
import { generateDraftOptions, chooseDraftPick } from './draft.js';
import { createCampaign, campaignMods, recordVictory, recordDefeat, advanceDraft } from './campaign.js';
import { evaluateContracts } from './contracts.js';
import { RIVALS } from './rivals.js';

function cloneState(state) {
  const { rng, ...rest } = state;
  const copy = structuredClone(rest);
  copy.rng = () => 0.5;
  return copy;
}

function tollActions(state, tollPolicy = 'auto') {
  const actions = [];
  const canPay = canPayToll(state);
  if (tollPolicy !== 'refuse' && canPay) {
    const { minWard, maxWard } = tollSplitBounds(state);
    if (tollPolicy === 'pay') {
      const balanced = defaultTollSplit(state);
      actions.push({ type: 'payToll', split: balanced });
    } else {
      for (let wardPay = minWard; wardPay <= maxWard; wardPay += 1) {
        actions.push({ type: 'payToll', split: { wardPay, mendPay: state.toll - wardPay } });
      }
    }
  }
  if (tollPolicy !== 'pay' || !canPay) {
    actions.push({ type: 'refuseToll' });
  }
  return actions;
}

function legalActions(state, tollPolicy = 'auto') {
  const actions = [];
  if (state.phase !== 'player') return actions;
  if (state.tollDue) return tollActions(state, tollPolicy);
  for (const card of state.hand) {
    const live = liveEnd(card);
    if (state.energy >= live.cost) actions.push({ type: 'play', uid: card.uid });
    if (!state.toolsUsed.flip && state.energy >= RULES.flipCost + deadEnd(card).cost) {
      actions.push({ type: 'flipPlay', uid: card.uid });
    }
  }
  if (isRingWindow(state.bell) && state.energy >= RULES.ringCost && !state.ringedThisTurn && !state.toolsUsed.ring) {
    actions.push({ type: 'ring' });
  }
  if (!state.toolsUsed.ward && state.energy >= RULES.wardCost) actions.push({ type: 'ward' });
  if (!state.toolsUsed.mend && state.energy >= RULES.mendCost) actions.push({ type: 'mend' });
  actions.push({ type: 'end' });
  return actions;
}

function applyAction(state, action) {
  if (action.type === 'play') return playCard(state, action.uid);
  if (action.type === 'flipPlay') {
    const flip = flipHandCard(state, action.uid);
    if (!flip.ok) return flip;
    return playCard(state, action.uid);
  }
  if (action.type === 'ring') return ringBell(state);
  if (action.type === 'ward') return useRelic(state, 'iron_clasp');
  if (action.type === 'mend') return useRelic(state, 'red_salve');
  if (action.type === 'payToll') return payToll(state, action.split);
  if (action.type === 'refuseToll') return refuseToll(state);
  if (action.type === 'end') return endPlayerTurn(state);
  return { ok: false, error: 'unknown action' };
}

function stateSignature(state) {
  return JSON.stringify([
    state.phase,
    state.energy,
    state.bell,
    state.player.hp,
    state.player.ward,
    state.player.mend,
    state.rival.hp,
    state.rival.ward,
    state.chain.map((card) => card.uid),
    state.chainTotal,
    state.baitPending,
    state.ringedThisTurn,
    state.toll,
    state.tollDue,
    state.tollNextBonus,
    state.intent ? state.intent.then : 0,
    Object.keys(state.toolsUsed).sort(),
    state.hand.map((card) => card.uid).sort(),
    state.turn,
  ]);
}

function evaluateMid(state, path) {
  if (state.phase === 'victory') return 1e9;
  if (state.phase === 'defeat') return -1e9;
  let score = 0;
  score += (state.rival.maxHp - state.rival.hp) * 18;
  score += state.player.hp * 12;
  score += state.player.ward * 5;
  score += state.player.mend * 5;
  score += state.score * 0.2;
  score += state.hand.length * 1.5;
  score += state.energy * 0.5;
  score -= state.rival.ward * 3;
  score -= state.intent.then * 3;
  score -= state.toll * 8;
  score -= state.tollNextBonus * 10;
  score += state.chainTotal * 0.6;
  score -= state.tollDue ? 12 : 0;
  score += state.chain.length * 2;
  if (isRingWindow(state.bell) && state.energy >= RULES.ringCost && !state.ringedThisTurn && !state.toolsUsed.ring) score += 60;
  else if (state.bell === 4 && state.energy >= 2) score += 25;
  else if (state.bell === 5 && state.energy >= 3) score += 18;
  else if (state.bell <= 4) score -= 35;
  return score - path.length * 0.01;
}

function evaluateTerminal(state, path) {
  if (state.phase === 'victory') {
    return 1000000 + state.player.hp * 100 + (state.finalScore || state.score) + state.stats.rings * 10;
  }
  if (state.phase === 'defeat') return -1000000;
  let score = 0;
  score += (state.rival.maxHp - state.rival.hp) * 30;
  score += state.player.hp * 35;
  score += state.player.ward * 8;
  score += state.player.mend * 8;
  score += state.score * 0.5;
  score += state.hand.length * 2;
  score += state.energy * 1;
  score -= state.rival.ward * 4;
  score -= state.intent.then * 5;
  score -= state.toll * 12;
  score -= state.tollNextBonus * 15;
  score += state.chainTotal * 0.5;
  if (isRingWindow(state.bell)) score += 45;
  else if (state.bell === 4) score += 10;
  score -= path.length * 0.01;
  return score;
}

export function planTurn(state, { beamWidth = 80, maxDepth = 8, tollPolicy = 'auto' } = {}) {
  let beam = [{ state: cloneState(state), actions: [], terminal: false }];
  let bestTerminal = null;
  for (let depth = 0; depth < maxDepth; depth += 1) {
    const next = [];
    for (const node of beam) {
      if (node.terminal) continue;
      const actions = legalActions(node.state, tollPolicy);
      for (const action of actions) {
        const child = cloneState(node.state);
        const result = applyAction(child, action);
        if (!result || result.ok === false) continue;
        const path = [...node.actions, action];
        const terminal = action.type === 'end' || child.phase !== 'player';
        if (terminal) {
          const score = evaluateTerminal(child, path);
          if (!bestTerminal || score > bestTerminal.score) {
            bestTerminal = { state: child, actions: path, terminal: true, score };
          }
        } else {
          next.push({ state: child, actions: path, terminal: false, midScore: evaluateMid(child, path) });
        }
      }
    }
    next.sort((a, b) => b.midScore - a.midScore);
    const seen = new Set();
    beam = [];
    for (const node of next) {
      const sig = stateSignature(node.state);
      if (seen.has(sig)) continue;
      seen.add(sig);
      beam.push(node);
      if (beam.length >= beamWidth) break;
    }
    if (beam.length === 0) break;
  }
  return bestTerminal;
}

export function chooseBotAction(state, options = {}) {
  const plan = planTurn(state, options);
  return plan ? plan.actions[0] : { type: 'end' };
}

export function botStep(state, options = {}) {
  const action = chooseBotAction(state, options);
  const result = applyAction(state, action);
  return { action, result };
}

export function botDuel(state, maxTurns = 40, options = {}) {
  const actions = [];
  let turns = 0;
  while (state.phase === 'player' && turns < maxTurns) {
    const plan = planTurn(state, options);
    const seq = plan ? plan.actions : [{ type: 'end' }];
    let replan = false;
    let ended = false;
    for (const action of seq) {
      const result = applyAction(state, action);
      actions.push({ action, result });
      if (!result || result.ok === false) {
        replan = true;
        break;
      }
      if (action.type === 'end' || state.phase !== 'player') {
        ended = true;
        break;
      }
      if (action.type === 'ring' || action.type === 'payToll' || action.type === 'refuseToll' || result.drawn > 0) {
        replan = true;
        break;
      }
    }
    if (!replan && !ended && state.phase === 'player') {
      // Safety: if the plan somehow did not end the turn, end it.
      const endResult = endPlayerTurn(state);
      actions.push({ action: { type: 'end' }, result: endResult });
    }
    turns += 1;
  }
  return { state, actions, steps: actions.length };
}

export function runCampaignBot({ seed = 1, maxRivals = RIVALS.length, tollPolicy = 'auto' } = {}) {
  const campaign = createCampaign(seed);
  const results = [];
  for (let i = 0; i < maxRivals && campaign.rivalIndex < RIVALS.length; i += 1) {
    const rivalIndex = campaign.rivalIndex;
    const duel = createDuel({
      rivalIndex,
      deckIds: campaign.deckIds,
      seed: seed + rivalIndex * 101,
      mods: campaignMods(campaign),
    });
    const played = botDuel(duel, 40, { tollPolicy });
    if (duel.phase === 'defeat') {
      recordDefeat(campaign, duel);
      results.push({
        rivalIndex,
        rival: RIVALS[rivalIndex].name,
        result: 'defeat',
        grade: duel.grade,
        turns: duel.turn,
        playerHp: duel.player.hp,
        rivalHp: duel.rival.hp,
        score: duel.finalScore,
        deckSize: campaign.deckIds.length,
        steps: played.steps,
        tollsPaid: duel.stats.tollsPaid,
        tollsRefused: duel.stats.tollsRefused,
        tollPaidTotal: duel.stats.tollPaidTotal,
        tollRefusedTotal: duel.stats.tollRefusedTotal,
      });
      break;
    }
    const newlyContracts = evaluateContracts(duel, campaign.completedContracts);
    const { unlocked } = recordVictory(campaign, duel, newlyContracts);
    const options = generateDraftOptions({ rivalIndex, seed: seed + 40, count: 3 });
    const pick = chooseDraftPick(options);
    advanceDraft(campaign, pick.id);
    results.push({
      rivalIndex,
      rival: RIVALS[rivalIndex].name,
      result: 'victory',
      grade: duel.grade,
      turns: duel.turn,
      playerHp: duel.player.hp,
      rivalHp: duel.rival.hp,
      score: duel.finalScore,
      deckSize: campaign.deckIds.length,
      contracts: newlyContracts.map((contract) => contract.title),
      unlocked: unlocked.map((relic) => relic.name),
      pick: pick.name,
      steps: played.steps,
      tollsPaid: duel.stats.tollsPaid,
      tollsRefused: duel.stats.tollsRefused,
      tollPaidTotal: duel.stats.tollPaidTotal,
      tollRefusedTotal: duel.stats.tollRefusedTotal,
    });
  }
  const wins = results.filter((entry) => entry.result === 'victory').length;
  const totalPaid = results.reduce((sum, entry) => sum + entry.tollsPaid, 0);
  const totalRefused = results.reduce((sum, entry) => sum + entry.tollsRefused, 0);
  return {
    wins,
    total: RIVALS.length,
    results,
    campaign,
    contractsCompleted: campaign.completedContracts.length,
    relicsUnlocked: campaign.unlockedRelics.length,
    deckSize: campaign.deckIds.length,
    score: campaign.score,
    tollsPaid: totalPaid,
    tollsRefused: totalRefused,
    tollPaidTotal: results.reduce((sum, entry) => sum + entry.tollPaidTotal, 0),
    tollRefusedTotal: results.reduce((sum, entry) => sum + entry.tollRefusedTotal, 0),
  };
}
