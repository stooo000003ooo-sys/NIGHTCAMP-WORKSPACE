# HANDOFF (workspace summary)
Last updated: 2026-12-12 (Thailand time)

Condensed version of the private HANDOFF_CURRENT.md. Contains no secrets. If this conflicts with evidence gathered in the current session, trust the evidence and update this file.

## Goal
NIGHTCAMP FARM ASSISTANT: a Tampermonkey userscript for NORMAL players. Not an AUTO Premium bypass.

## Design rules (decided by the owner)
- The game's own free AUTO handles combat. The game handles item pickup. Do NOT build a replacement pickup system and do NOT call network pickup (`O.pickup`).
- Bot assistance = movement/Dash through native game systems only (NC.Travel, NC.DASH). Respect real cooldown/state.
- STOP: bot inactive, clear timer and pending Dash, stop Travel/ClickMove, turn AUTO off (never restore old AUTO state).
- Death: use the game's own respawn/warp UI at normal cost. No bypass. If it fails, report it.
- No automatic game reload. The owner presses F5.
- Keep legacy project `nightcamp-bot-lite` untouched. Do not edit private `main`. Do not publish experimental code without explicit approval.
- Never ask for secrets in chat. Telegram token/chat ID live in GitHub Actions secrets only.

## Release state
- Production userscript: v0.4.9, installed and HUD-confirmed by the owner.
- Public distribution: https://github.com/stooo000003ooo-sys/NIGHTCAMP-FARM-DIST (branch main, manifest.json + raw userscript).
- Publishing: GitHub Actions copies the dev userscript to the distribution repo; Telegram gets push notifications. Delivery confirmed.
- Tampermonkey update lesson: publish, install and F5 are three separate stages. F5 does NOT make Tampermonkey update. To adopt immediately, open the public raw userscript URL, press Install/Update, then F5. Verify the HUD version text.

## NOT YET VERIFIED (never claim these passed without a new observation)
- STOP/RUN behavior, Travel + Dash timing, AUTO resumption after Travel.
- Death/respawn/warp recovery.
- Read-only GROUND LOOT panel (reads `NC.game.loot` only). Syntax-checked, never run in the live game.
- Online snapshot loot schema (`NC.Online.snap.loot`) is unknown. Do not use it for display yet.

## Roadmap (agreed direction: the assistant WATCHES and REPORTS more than it acts)
1. Fail-safe: on error or unreadable game state, stop the bot and warn.
2. Watchdog: detect AUTO dropped, character stuck, dead, offline. Warn in-game first. Auto action limited to re-enabling AUTO through the game's own toggle when RUN is ticked.
3. Event alerts: death, warp failed, disconnect.
4. Read-only session stats: AUTO uptime, deaths, loot seen per minute.
5. Map comparison from real data: advice only, no automatic switching.
6. Position anchor: return to the farm spot via native Travel.
Telegram from the browser must never embed a token; design a safe path later.

## Runtime probe #1 results (2026-12-12) — field names CONFIRMED from a live read-only probe
Probe was run in the camp map (safe zone): AUTO off, no monsters, loot array empty. Values that identify the account (name, user ID, match ID) are deliberately NOT recorded here. Never commit raw probe output to this public repo.
- `NC.game.player`: `hp`, `maxHp`, `sp`, `maxSp`, `dead` (number, 0 when alive), `moving` (bool), `x`, `y`, `lv`, `xp`, `jobLv`, `jobXp`, `coins`, `combat`, `lastFight`, potion counts `potions`/`potionsM`/`potionsL` (red) and `spPotions`/`spPotionsM`/`spPotionsL` (blue), `dash` (null when idle).
- `NC.game`: also has `enemies`, `kills`, `loot`, `mapId`, `paused`, `zoneName`, `portals`, `respawns`.
- `NC.Auto`: `on`, `state` (string), `note` (string), `target`, `defendOnly`; many helper functions. The key list was truncated at 60, so full key names (e.g. toggle) are not yet confirmed.
- `NC.Travel`: `on`, `target`, `path`, `next`, `note`, `go`, `stop`, `hold`, `onStop`.
- `NC.DASH`: `dist` 300, `dur` 0.2, `cd` 3, `minCd` 1.8, `press`.
- `NC.Online`: `status` ("online"), `lastSnapAt` (epoch ms; consistent with the probe time), `rtt`, `snapCount`, `mandatoryUpdate` (null), `refusedServer` (null), `snapStalled` (function; not called).
- `NC.Online.snap` keys: self, players, monsters, resources, pvpRings, loot, bag, bagv, store, full, tick, serverTime, ackSeq, mapId, channelId. `snap.self` mirrors player stats and has `load` (object, contents not yet read) and `mapId`.
- Observed in the game UI (screenshot): the native AUTO panel already offers potion thresholds, retreat at low HP, return-to-camp, stop at about 90% weight, and says the game page must stay open. The Watchdog should complement these, not duplicate them.

## Watchdog v0.1 (built 2026-12-12, NOT yet run in the live game)
- `scripts/NIGHTCAMP_WATCHDOG.user.js`: standalone read-only userscript. In-game toast, title flash (only when tab is hidden) and beep for: death, offline/stalled snapshot, mandatory update/refused server, HP under 30%, AUTO turned off after running 30s+, AUTO on but EXP unchanged 180s, red potions 0 while AUTO on, state unreadable. No game function is called and nothing is changed. TEST button fires a sample alert; the bell button toggles sound (clicking any button unlocks browser audio).
- `scripts/watchdog_test.js`: offline logic test with a fake clock. 8 tests pass in Node. This proves the decision logic only, NOT live behavior.
- Assumptions to verify live: `@match https://play.nightcamp.app/*`; red-potion fields = `potions*`; `dead` > 0 means dead; EXP signature is a good "progress" signal; `NC` is reachable with `@grant none`.
- Alerts are in-game only. Telegram from the browser is not built (no token may be embedded in a userscript).

## Next action
1. Install the Watchdog as a NEW Tampermonkey script (copy the raw file contents; the repo is public so the raw URL also works). Keep FARM ASSISTANT installed as is.
2. Reload the game, confirm the small WATCHDOG pill appears (left side under the profile), press TEST and confirm the toast and sound.
3. Run `scripts/probe_farming_readonly.js` while farming with AUTO ON on a monster map and return the result. It reveals `Auto.state/note` while running, the weight/bag fields and the real full key list of `NC.Auto`.
4. Report any false or missing alerts. Only then consider merging into the main script through the normal release flow.

## Working with the assistant
- AI cannot push to GitHub from chat. The owner uploads files, or uses Claude Code with the repo open.
- Report status as CONFIRMED / NOT YET VERIFIED / NEXT ACTION.
- When asking the owner to run Console code, give one complete block that ends with `copy(JSON.stringify(...))`.
