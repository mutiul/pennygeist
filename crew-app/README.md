# PennyGeist Haunt Scribe — Kiro Crew App (`pennygeist-scribe`)

Native **Kiro Crew App** (`v0.13.0+`) for **PennyGeist**: audits weekly bank/card CSV statements locally inside Kiro Crew, separates **I. CONDEMNED TO THE CRYPT** (unnecessary impulses) from **II. ABSOLVED IN PEACE** (protected essentials), computes exact 10-year `8%` compound true cost and quietness decay, schedules a Sunday 8 PM Weekly Reckoning cron, and launches a one-click **Ask Ghost Scribe in Chat** session.

## Install in Kiro Crew

### Option A — Directly from GitHub (1 command)
```bash
kirocrew app install https://github.com/mutiul/pennygeist.git --subdirectory crew-app
kirocrew app enable pennygeist-scribe
```

### Option B — From a local clone
```bash
kirocrew app install ./crew-app
kirocrew app enable pennygeist-scribe
```

Then open **PennyGeist Scribe** in the Kiro Crew left sidebar (`/apps/pennygeist-scribe`).

## What's Inside `crew-app/`

- [`app.json`](./app.json) — Kiro Crew manifest declaring UI route `/apps/pennygeist-scribe`, Python backend, `pennygeist-scribe` agent, `pennygeist-haunt-audit` skill, and Sunday `0 20 * * SUN` cron (`pennygeist-sunday-reckoning`).
- [`backend/server.py`](./backend/server.py) — Local Python HTTP server (`127.0.0.1`) sharing identical formulas and merchant rules with `web/app.js` and `mcp-pennygeist-math/server.py`.
- [`agents/pennygeist-scribe.json`](./agents/pennygeist-scribe.json) — Validated Kiro Crew agent specification for *The Clerk*.
- [`skills/pennygeist-haunt-audit/SKILL.md`](./skills/pennygeist-haunt-audit/SKILL.md) — Domain rules (zero income questions, zero guilt on essentials, skip card bill-payment transfers, exact compound & decay math).
- [`ui/`](./ui/) — React + Vite dashboard page prebuilt to `ui/dist/index.mjs` so `kirocrew app install` works immediately without requiring a separate build step.
