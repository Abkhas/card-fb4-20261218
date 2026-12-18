# BELLBOUND — A Duel of Two-Ended Hours

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Abkhas/card-fb4-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Abkhas/card-fb4-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![GitHub last commit](https://img.shields.io/github/last-commit/Abkhas/card-fb4-20261218/main?color=ffb52e)](https://github.com/Abkhas/card-fb4-20261218)
[![GitHub license](https://img.shields.io/github/license/Abkhas/card-fb4-20261218/main?color=2fd0f2)](https://github.com/Abkhas/card-fb4-20261218/blob/main/LICENSE)

**BELLBOUND** is an original browser card duel. Every Hour card has two ends: a gold-framed live end and an upside-down dead end. Flip a card to wake the other end. Chain same-suit Hours for +3 a link and twin equal values for +4 a meld. Toll the shared Bell down to 1–3 and **RING** it to steal the chain total, draw 2, reset the Bell to 6 and add **+1 to Sable's Toll**. Toll the Bell to 0 and you overburn for 6.

**Sable's Toll.** The Toll starts at 0. Each RING raises it by 1 and makes **TOLL DUE**, which blocks every other action until you **PAY TOLL** or **REFUSE**. PAY spends the exact Toll from your **WARD + MEND** pools combined: choose the split when both pools are positive, otherwise the covering pool pays automatically and the split is shown. PAY resets the Toll to 0 and Sable gains nothing. REFUSE keeps the debt, gives Sable **+6 Ward**, and permanently adds **+2 to her NEXT strike** for that intent; a second REFUSE stacks both penalties. The Toll clears when the duel ends. WARD (1 energy) adds +2 Ward to your pool; MEND (1 energy) adds +2 Mend to your pool, which heals at the start of your turn.

- 144 Hour cards, 5 suits (Cinder, Frost, Thorn, Gale, Gilt), 12 rivals, 36 contracts, 24 relics.
- 12-rival campaign with a 1-of-3 reward draft after every win and three contracts per rival.
- Beam-search turn-planning bot: **12/12 rivals** on seed 1 (deck 36, score 3,979, 36/36 contracts, 20/24 relics, 17 PAY / 10 REFUSE) and **12/12 on seeds 1–5** (paid/refused 17/10, 17/11, 18/11, 22/8, 17/12). Forced PAY loses on seeds 11–12 (1/12 each); forced REFUSE loses on seed 1 (0/12). The bot evaluates PAY vs REFUSE from its Ward, Mend, Sable's Ward, NEXT damage, player life and chain total.
- Static files only: `game/index.html` opens in desktop Chrome with no build step and no network request.

## Play locally

```bash
node serve.ts
# open http://localhost:8080
```

Click a card to select it, then use the gold action button (or **Enter**). **F** flips the selected card, **W** wards, **M** mends, **R** rings the Bell, **Space** ends the turn, **1–8** select a hand card, **Esc** deselects. When **TOLL DUE**, the Toll panel blocks other actions: click **PAY TOLL** or **REFUSE** (or press **P**/**Enter** to pay, **R** to refuse). When both Ward and Mend pools are positive, **←/→** (or the arrow buttons) choose the split; PAY is disabled and shows the exact shortfall when the pools are short. On the title screen, click the highlighted rival to start the next duel.

## Verify

```bash
node tools/verify.mjs            # counts, Toll tests, seed 1 campaign and branch counts
node tools/verify.mjs --seeds    # seeds 1-5 campaigns
node tools/verify.mjs --branches # forced PAY / forced REFUSE failures
node tools/toll.test.mjs         # the 9 focused Toll rule tests
```

`tools/toll.test.mjs` proves the Toll rules with named tests: `testRingRaisesTollByOne`, `testPayDeductsExactTollAndResets`, `testPayDisabledShowsExactShortfall`, `testRefuseAddsWardAndNextKeepsDebt`, `testSecondRefuseStacks`, `testDuelEndClearsToll`, `testTollDueBlocksOtherActions`, `testPaySplitRules` and `testTollSplitOnlyWhenBothPoolsPositive`.

## Screenshots

`shots.json` lists the four 1024x640 states rendered by the game itself:

1. `screenshots/1-cover.jpg` — live Sable's Toll cover: Sable 50/100 with 18 Ward, NEXT first blow halved / +6 ward / THEN hits 11, chain 3→1 + 3 + CHAIN +3 + TWIN +4 = 11, giant TOLL 2 counter with TOLL DUE, the three-option toll panel (RING steal 11 / PAY TOLL 2 = WARD 1 + MEND 1 / REFUSE: Sable +6 ward, NEXT hits 13), bottom hand, priced verbs, WARD 2 / MEND 2 pool chips and life/score.
2. `screenshots/2-title.jpg` — title, 12-rival campaign ladder, scale counts and the how-to-play panel teaching RING, TOLL DUE, PAY and REFUSE.
3. `screenshots/3-draft.jpg` — 1-of-3 reward draft, TWIN meld rule, next rival intent and the next rival's three contracts (6/36 cleared).
4. `screenshots/4-result.jpg` — equal VICTORY and DEFEAT halves with 74px headings.

## Hand-in

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with the kit's unchanged `vendor/makefun-game.ts`.

## License

MIT. See `LICENSE`.
