// Turn-planning bot: beam-searches legal plays, flips, relics, rings and end-turn lines.
import { RULES } from './config.js';
import { liveEnd, deadEnd } from './cards.js';
import { isRingWindow } from './clock.js';
import { playCard, flipHandCard, ringBell, useRelic, endPlayerTurn, createDuel } from './duel.js';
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

function legalActions(state) {
  const actions = [];
  if (state.phase !== 'player') return actions;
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
  if (!state.toolsUsed.mend && state.energy >= RULES.mendCost && state.player.hp < state.player.maxHp) actions.push({ type: 'mend' });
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
    state.rival.hp,
    state.rival.ward,
    state.chain.map((card) => card.uid),
    state.chainTotal,
    state.baitPending,
    state.ringedThisTurn,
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
  score += state.score * 0.2;
  score += state.hand.length * 1.5;
  score += state.energy * 0.5;
  score -= state.rival.ward * 2;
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
  score += state.score * 0.5;
  score += state.hand.length * 2;
  score += state.energy * 1;
  if (isRingWindow(state.bell)) score += 45;
  else if (state.bell === 4) score += 10;
  score -= path.length * 0.01;
  return score;
}

export function planTurn(state, { beamWidth = 44, maxDepth = 6 } = {}) {
  let beam = [{ state: cloneState(state), actions: [], terminal: false }];
  let bestTerminal = null;
  for (let depth = 0; depth < maxDepth; depth += 1) {
    const next = [];
    for (const node of beam) {
      if (node.terminal) continue;
      const actions = legalActions(node.state);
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

export function chooseBotAction(state) {
  const plan = planTurn(state);
  return plan ? plan.actions[0] : { type: 'end' };
}

export function botStep(state) {
  const action = chooseBotAction(state);
  const result = applyAction(state, action);
  return { action, result };
}

export function botDuel(state, maxTurns = 40) {
  const actions = [];
  let turns = 0;
  while (state.phase === 'player' && turns < maxTurns) {
    const plan = planTurn(state);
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
      if (action.type === 'ring' || result.drawn > 0) {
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

export function runCampaignBot({ seed = 1, maxRivals = RIVALS.length } = {}) {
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
    const played = botDuel(duel);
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
    });
  }
  const wins = results.filter((entry) => entry.result === 'victory').length;
  return {
    wins,
    total: RIVALS.length,
    results,
    campaign,
    contractsCompleted: campaign.completedContracts.length,
    relicsUnlocked: campaign.unlockedRelics.length,
    deckSize: campaign.deckIds.length,
    score: campaign.score,
  };
}
