---
inclusion: always
---

# PennyGeist: tech and UX rules

## Stack
- Static web app: `web/index.html`, `web/styles.css`, `web/app.js`. No framework, no build step, no npm.
- Python 3 standard library only for tooling: `run_pennygeist.py` (local server on port 5174), `scripts/verify_all.py` (tests), `mcp-pennygeist-math/server.py` (MCP server), `crew-bots/weekly_haunt_scribe.py` (Kiro Crew).
- State lives in `localStorage` under `pennygeist_ledger_v2`. No backend, no accounts, no API keys.

## Visual rules
1. 1px ledger lines, no rounded SaaS cards. Exposed grid, sharp corners, dark `#070606` base.
2. Lining numerals on every amount (`font-variant-numeric: lining-nums tabular-nums`). Money is set in JetBrains Mono.
3. No generic dashboards or emoji buttons. Headlines in Cormorant Garamond, UI labels in Space Mono, artwork is the painted portraits in `web/assets/`.
4. Every error: a joke + one clear next step.

## Behaviour rules
- Essentials never change `streakDays` or haunt intensity.
- Haunt intensity must never rise when the streak rises (same impulse total).
- While the card is frozen, impulse purchases are declined and change nothing.
- Budget math is done in integer cents.

## Shared formulas
Keep these identical in `web/app.js`, `mcp-pennygeist-math/server.py`, and `scripts/verify_all.py`. The test suite checks that they match.
- 10-year cost = amount × 1.08^10
- home meals = max(1, floor(amount / 1.5))
- yearly if weekly = amount × 52
- haunt = clamp((0.35 + 0.65 × min(1, impulses / 140)) × e^(−0.22 × streakDays), 0, 1)
- ghost opacity = 0.16 + 0.84 × haunt
- investment value = monthly × ((1 + r/12)^(12 × years) − 1) / (r/12)

## Repo rules
- `/.kiro` and `LICENSE` stay committed. Never ignore `.kiro`.
- `.env*` is ignored. No hardcoded keys.
- After any code edit the PostFileSave hook runs `python3 scripts/verify_all.py`. Keep it green.
