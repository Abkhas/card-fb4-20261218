# BELLBOUND — A Duel of Two-Ended Hours

[![GitHub last commit](https://img.shields.io/github/last-commit/Abkhas/card-fb4-20261218/main?color=ffb52e)](https://github.com/Abkhas/card-fb4-20261218)
[![GitHub license](https://img.shields.io/github/license/Abkhas/card-fb4-20261218/main?color=2fd0f2)](https://github.com/Abkhas/card-fb4-20261218/blob/main/LICENSE)
[![make.fun bounty](https://img.shields.io/badge/make.fun-best--card--game-20261218--0000-ff5a4e)](https://make.fun/bounty/best-card-game-20261218-0000)

**BELLBOUND** is an original browser card duel. Every Hour card has two ends: a gold-framed live end and an upside-down dead end. Flip a card to wake the other end. Chain same-suit Hours for +3 a link and twin equal values for +4 a meld. Toll the shared Bell down to 1–3 and **RING** it to steal 9 damage, draw 2 and reset the Bell to 6 — but toll the Bell to 0 and you overburn for 6. Each rival telegraphs a **NEXT** bait and a **THEN** strike in exact numbers; soak the bait cheaply, ward, flip, ring or chain past it.

- 144 Hour cards, 5 suits (Cinder, Frost, Thorn, Gale, Gilt), 12 rivals, 36 contracts, 24 relics.
- 12-rival campaign with a 1-of-3 reward draft after every win.
- Beam-search turn-planning bot: **12/12 rivals**, final deck 36 cards, score 2,845, 30/36 contracts, 19/24 relics (`node tools/verify.mjs`).
- Static files only: `game/index.html` opens in desktop Chrome with no build step and no network request.

## Play locally

```bash
node serve.ts
# open http://localhost:8080
```

Click a card to select it, then use the gold action button (or **Enter**). **F** flips the selected card, **W** wards, **M** mends, **R** rings the Bell, **Space** ends the turn, **1–8** select a hand card, **Esc** deselects. On the title screen, click the highlighted rival to start the next duel.

## Verify

```bash
node tools/verify.mjs
```

This prints the shipped data counts, the bot's 12-rival campaign, and pass/fail checks.

## Screenshots

`shots.json` lists the four 1024x640 states rendered by the game itself:

1. `screenshots/1-cover.jpg` — mid-duel cover vs Madame Sable, live chain arithmetic, Bell 3 and the Ring decision.
2. `screenshots/2-title.jpg` — title, 12-rival campaign ladder, scale counts and priced verbs.
3. `screenshots/3-draft.jpg` — 1-of-3 reward draft, TWIN meld rule and next rival intent.
4. `screenshots/4-result.jpg` — VICTORY and DEFEAT side by side.

## Hand-in

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with the kit's unchanged `vendor/makefun-game.ts`.

## License

MIT. See `LICENSE`.
