// Focused Sable's Toll rule tests: RING +1, PAY, shortfall, REFUSE, stacking, duel-end clear, blocking, split rules.
import { RULES } from '../game/src/config.js';
import { createDuel, playCard, flipHandCard, ringBell, useRelic, endPlayerTurn, finishDuel, getPrimaryAction } from '../game/src/duel.js';
import { emptyMods } from '../game/src/relics.js';
import { intentFor } from '../game/src/intent.js';
import {
  tollShortfall, canPayToll, tollSplitBounds, defaultTollSplit, normalizeTollSplit, adjustTollSplit, payToll, refuseToll,
} from '../game/src/toll.js';

let failures = 0;
let passes = 0;
function assert(condition, message) {
  if (!condition) throw new Error(message);
}
function eq(actual, expected, message) {
  if (actual !== expected) throw new Error(`${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}
function test(name, fn) {
  try {
    fn();
    passes += 1;
    console.log(`PASS ${name}`);
  } catch (error) {
    failures += 1;
    console.log(`FAIL ${name}: ${error.message}`);
  }
}
function freshDuel(seed = 1) {
  return createDuel({ rivalIndex: 0, seed, mods: { ...emptyMods(), maxEnergy: 1 } });
}
function armRing(state) {
  state.bell = 3;
  state.energy = Math.max(state.energy, RULES.ringCost);
  state.ringedThisTurn = false;
  state.toolsUsed.ring = false;
  state.tollDue = false;
}
function setToll(state, toll, ward, mend) {
  state.toll = toll;
  state.tollDue = true;
  state.player.ward = ward;
  state.player.mend = mend;
  state.tollSplit = defaultTollSplit(state);
}

test('testRingRaisesTollByOne', () => {
  const state = freshDuel(1);
  const card = state.hand.find((item) => item.live === 'day' && item.day.cost <= state.energy);
  assert(card, 'expected a playable opening card');
  const played = playCard(state, card.uid);
  assert(played.ok && !played.victory && !played.defeat, 'opening card should play');
  state.player.ward = 1;
  state.player.mend = 1;
  armRing(state);
  const first = ringBell(state);
  assert(first.ok && !first.victory, 'first ring should resolve');
  eq(state.toll, 1, 'first RING raises Toll to 1');
  eq(state.tollDue, true, 'first RING makes the Toll due');
  eq(state.tollSplit && state.tollSplit.wardPay + state.tollSplit.mendPay, 1, 'split covers the new Toll');
  assert(refuseToll(state).ok, 'refuse first toll');
  armRing(state);
  const second = ringBell(state);
  assert(second.ok && !second.victory, 'second ring should resolve');
  eq(state.toll, 2, 'second RING raises Toll by 1 again');
  eq(state.tollDue, true, 'second RING makes the Toll due');
  eq(state.tollRefusals, 1, 'one refusal recorded');
});

test('testPayDeductsExactTollAndResets', () => {
  const state = freshDuel(2);
  setToll(state, 3, 2, 2);
  const result = payToll(state, { wardPay: 1 });
  assert(result.ok, 'PAY should succeed when pools cover the Toll');
  eq(result.toll, 3, 'paid toll reported');
  eq(result.wardPay, 1, 'chosen ward share');
  eq(result.mendPay, 2, 'chosen mend share');
  eq(state.player.ward, 1, 'ward pool reduced by exact share');
  eq(state.player.mend, 0, 'mend pool reduced by exact share');
  eq(state.toll, 0, 'Toll resets to 0 after PAY');
  eq(state.tollDue, false, 'Toll due flag clears after PAY');
  eq(state.tollSplit, null, 'split clears after PAY');
  eq(state.tollPaid, 1, 'paid count increments');
  eq(state.stats.tollsPaid, 1, 'stats paid count increments');
  eq(state.stats.tollPaidTotal, 3, 'stats paid total records the Toll');
  eq(state.rival.ward, 0, 'Sable gains nothing when the Toll is paid');
  eq(state.lastToll.splitText, 'WARD 1 + MEND 2', 'split text is shown');
});

test('testPayDisabledShowsExactShortfall', () => {
  const state = freshDuel(3);
  setToll(state, 3, 1, 1);
  eq(tollShortfall(state), 1, 'shortfall is Toll minus Ward+Mend');
  eq(canPayToll(state), false, 'PAY is disabled when pools are short');
  const result = payToll(state, { wardPay: 1 });
  eq(result.ok, false, 'PAY must fail when pools are short');
  eq(result.error, 'not enough ward and mend', 'shortfall error text');
  eq(result.toll, 3, 'failed PAY reports the Toll');
  eq(result.shortfall, 1, 'failed PAY reports the exact shortfall');
  eq(state.player.ward, 1, 'failed PAY leaves ward untouched');
  eq(state.player.mend, 1, 'failed PAY leaves mend untouched');
  eq(state.toll, 3, 'failed PAY leaves debt untouched');
  eq(state.tollDue, true, 'failed PAY leaves the Toll pending');
  const state2 = freshDuel(4);
  setToll(state2, 5, 0, 2);
  const result2 = payToll(state2);
  eq(result2.ok, false, 'PAY fails with only mend short');
  eq(result2.shortfall, 3, 'exact shortfall with mend only');
});

test('testRefuseAddsWardAndNextKeepsDebt', () => {
  const state = freshDuel(5);
  state.intent = intentFor(state.rivalDef, state.turn, 0);
  const baseThen = state.intent.baseThen;
  setToll(state, 2, 0, 0);
  const result = refuseToll(state);
  assert(result.ok, 'REFUSE should resolve');
  eq(state.rival.ward, RULES.tollRefuseWard, 'REFUSE adds +6 Ward to Sable');
  eq(state.tollNextBonus, RULES.tollRefuseNext, 'REFUSE adds +2 to the NEXT bonus');
  eq(state.intent.then, baseThen + RULES.tollRefuseNext, 'NEXT THEN increases by 2');
  eq(state.intent.thenBonus, 2, 'intent carries the +2 bonus');
  eq(state.toll, 2, 'REFUSE keeps the Toll debt');
  eq(state.tollDue, false, 'REFUSE clears the due flag');
  eq(state.tollRefusals, 1, 'refusal count increments');
  eq(state.stats.tollsRefused, 1, 'stats refusal count increments');
  eq(state.stats.tollRefusedTotal, 2, 'stats refused total records the Toll');
  eq(state.player.ward, 0, 'REFUSE spends no player Ward');
});

test('testSecondRefuseStacks', () => {
  const state = freshDuel(6);
  state.intent = intentFor(state.rivalDef, state.turn, 0);
  const baseThen = state.intent.baseThen;
  setToll(state, 1, 0, 0);
  assert(refuseToll(state).ok, 'first REFUSE resolves');
  eq(state.rival.ward, 6, 'first REFUSE +6 Ward');
  eq(state.intent.then, baseThen + 2, 'first REFUSE NEXT +2');
  armRing(state);
  const ring = ringBell(state);
  assert(ring.ok && !ring.victory, 'second RING resolves');
  eq(state.toll, 2, 'second RING adds +1 to the kept debt');
  const second = refuseToll(state);
  assert(second.ok, 'second REFUSE resolves');
  eq(state.rival.ward, 12, 'second REFUSE stacks +6 Ward (total +12)');
  eq(state.tollNextBonus, 4, 'second REFUSE stacks +2 NEXT (total +4)');
  eq(state.intent.then, baseThen + 4, 'NEXT THEN increases by 4 after two refusals');
  eq(state.toll, 2, 'second REFUSE keeps the accumulated debt');
  eq(state.tollRefusals, 2, 'two refusals recorded');
});

test('testDuelEndClearsToll', () => {
  const state = freshDuel(7);
  setToll(state, 4, 2, 2);
  finishDuel(state, 'player');
  eq(state.toll, 0, 'victory clears Toll');
  eq(state.tollDue, false, 'victory clears Toll due');
  eq(state.tollSplit, null, 'victory clears split');
  const state2 = freshDuel(8);
  setToll(state2, 3, 0, 0);
  finishDuel(state2, 'rival');
  eq(state2.toll, 0, 'defeat clears Toll');
  eq(state2.tollDue, false, 'defeat clears Toll due');
  const state3 = freshDuel(9);
  state3.rival.hp = 1;
  state3.rival.ward = 0;
  state3.chainTotal = 5;
  armRing(state3);
  const lethal = ringBell(state3);
  assert(lethal.ok && lethal.victory, 'lethal RING ends the duel');
  eq(state3.toll, 0, 'lethal RING clears the Toll it just raised');
  eq(state3.tollDue, false, 'lethal RING leaves no pending Toll');
});

test('testTollDueBlocksOtherActions', () => {
  const state = freshDuel(10);
  setToll(state, 2, 1, 1);
  const card = state.hand.find((item) => item.live === 'day' && item.day.cost <= state.energy);
  assert(card, 'expected a playable card');
  const play = playCard(state, card.uid);
  eq(play.ok, false, 'card play blocked while Toll due');
  eq(play.error, 'resolve the Toll first', 'card play block message');
  const flip = flipHandCard(state, card.uid);
  eq(flip.ok, false, 'FLIP blocked while Toll due');
  eq(flip.error, 'resolve the Toll first', 'FLIP block message');
  const ward = useRelic(state, 'iron_clasp');
  eq(ward.ok, false, 'WARD blocked while Toll due');
  eq(ward.error, 'resolve the Toll first', 'WARD block message');
  const ring = ringBell(state);
  eq(ring.ok, false, 'RING blocked while Toll due');
  eq(ring.error, 'resolve the Toll first', 'RING block message');
  const end = endPlayerTurn(state);
  eq(end.ok, false, 'END TURN blocked while Toll due');
  eq(end.error, 'resolve the Toll first', 'END TURN block message');
  const primary = getPrimaryAction(state);
  eq(primary.kind, 'toll', 'primary action becomes the Toll choice');
  eq(primary.line1, 'TOLL DUE', 'primary action shows TOLL DUE');
  eq(primary.line2, 'PAY 2 or REFUSE', 'primary action shows PAY or REFUSE');
  assert(payToll(state).ok, 'PAY resolves the block');
  const after = playCard(state, card.uid);
  assert(after.ok, 'card play works again after PAY');
});

test('testPaySplitRules', () => {
  const state = freshDuel(11);
  setToll(state, 4, 2, 3);
  eq(tollSplitBounds(state).minWard, 1, 'min ward = Toll - mend');
  eq(tollSplitBounds(state).maxWard, 2, 'max ward = min(Toll, ward)');
  eq(defaultTollSplit(state).wardPay, 2, 'default split starts with half rounded up, clamped');
  eq(defaultTollSplit(state).mendPay, 2, 'default mend share completes the Toll');
  eq(normalizeTollSplit(state, { wardPay: 99 }).wardPay, 2, 'split clamps to ward pool');
  eq(normalizeTollSplit(state, { wardPay: -5 }).wardPay, 1, 'split clamps to min ward needed');
  eq(adjustTollSplit(state, -1).wardPay, 1, 'split can shift one toward mend');
  eq(adjustTollSplit(state, 1).wardPay, 2, 'split can shift back toward ward');
  const paid = payToll(state);
  assert(paid.ok, 'PAY with both pools succeeds');
  eq(paid.wardPay, 2, 'PAY uses the chosen split ward share');
  eq(paid.mendPay, 2, 'PAY uses the chosen split mend share');
  eq(state.player.ward, 0, 'both pools reduced exactly');
  eq(state.player.mend, 1, 'mend remainder kept');

  const wardOnly = freshDuel(12);
  setToll(wardOnly, 2, 3, 0);
  const autoWard = payToll(wardOnly);
  assert(autoWard.ok, 'auto-pay from Ward alone succeeds');
  eq(autoWard.wardPay, 2, 'auto-pay takes all from Ward');
  eq(autoWard.mendPay, 0, 'auto-pay takes nothing from empty Mend');
  eq(autoWard.splitText, 'WARD 2 + MEND 0', 'auto-pay shows the split');
  eq(wardOnly.player.ward, 1, 'Ward remainder kept');

  const mendOnly = freshDuel(13);
  setToll(mendOnly, 2, 0, 3);
  const autoMend = payToll(mendOnly);
  assert(autoMend.ok, 'auto-pay from Mend alone succeeds');
  eq(autoMend.wardPay, 0, 'auto-pay takes nothing from empty Ward');
  eq(autoMend.mendPay, 2, 'auto-pay takes all from Mend');
  eq(autoMend.splitText, 'WARD 0 + MEND 2', 'auto-pay shows the split');
  eq(mendOnly.player.mend, 1, 'Mend remainder kept');
});

test('testTollSplitOnlyWhenBothPoolsPositive', () => {
  const state = freshDuel(14);
  setToll(state, 3, 0, 4);
  eq(defaultTollSplit(state).wardPay, 0, 'no split choice when Ward is empty');
  eq(defaultTollSplit(state).mendPay, 3, 'Mend covers the full Toll');
  eq(normalizeTollSplit(state, { wardPay: 2 }).wardPay, 0, 'requested Ward share clamps to 0');
  const state2 = freshDuel(15);
  setToll(state2, 3, 4, 0);
  eq(defaultTollSplit(state2).wardPay, 3, 'Ward covers the full Toll');
  eq(defaultTollSplit(state2).mendPay, 0, 'no split choice when Mend is empty');
  eq(normalizeTollSplit(state2, { wardPay: 1 }).wardPay, 3, 'requested Mend share clamps to 0');
});

console.log(`\nTOLL TESTS ${passes} passed, ${failures} failed`);
process.exitCode = failures > 0 ? 1 : 0;
