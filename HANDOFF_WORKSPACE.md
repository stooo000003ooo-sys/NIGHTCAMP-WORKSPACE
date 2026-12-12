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

## Next action
1. Run `scripts/probe_state_readonly.js` in the F12 Console in-game (read-only) and paste the result to the assistant. It reveals the real field names needed by the Watchdog.
2. Then build a standalone Watchdog/Fail-safe userscript, test it, and only afterwards merge it into the main script via the normal release flow.

## Working with the assistant
- AI cannot push to GitHub from chat. The owner uploads files, or uses Claude Code with the repo open.
- Report status as CONFIRMED / NOT YET VERIFIED / NEXT ACTION.
- When asking the owner to run Console code, give one complete block that ends with `copy(JSON.stringify(...))`.
