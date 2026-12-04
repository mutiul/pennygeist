---
inclusion: always
---

# PennyGeist: project structure

```
.kiro/
  specs/
    01-haunting-engine/     true cost, streak, quietness decay, séance, 24h freeze
    02-statement-upload/    CSV parsing, sorting, Uploaded Statement page
    03-ledger-and-menu/     monthly budget, ledger, sidebar menu and its pages
  steering/                 product, tech-and-ux, structure (always included)
  hooks/                    PostFileSave hook that runs scripts/verify_all.py
  settings/mcp.json         registers the pennygeist-math MCP server
web/
  index.html                all markup (header, menu sidebar, pages)
  styles.css                ledger grid, daylight theme, sidebar
  app.js                    state, math, rendering, menu, statement parser
  assets/                   penny_roast.jpg, penny_sulk.jpg, cursed_vault_bg.jpg
mcp-pennygeist-math/server.py   MCP server (JSON-RPC 2.0 over stdio)
kiro-power/POWER.md             Kiro Power: keywords + rules for the agent
crew-app/                       Installable Kiro Crew app (app.json, UI, backend, agent, skill, cron)
crew-bots/weekly_haunt_scribe.py  CLI weekly report script via the MCP tools
scripts/verify_all.py           repo checks + formula sync + 2,000 property-based tests
run_pennygeist.py               local server on http://localhost:5174
sample_bank_statement.csv       example statement for Upload Statement
```

## Where things live in app.js
- State and persistence: top of file (`loadPersistedState`, `savePersistedState`).
- Math: `calcTrueCost`, `calcHauntIntensity`, `computeBudgetMath`, `compoundMonthlyContribution`.
- Home ledger: `refreshAllUI`, `renderLedgerTable`, `renderCategoryBreakdown`, `recordTransaction`.
- Séance and freeze: `consultSpiritBtn` handlers, `toggleFreezeState`.
- Menu pages: `renderTodayTab`, `renderWeeklyTab`, `renderMonthlyTab`, `renderInvestTab`, `renderHistoryTab`, `switchTab`, `setMenuOpen`.
- Statement upload: `runStatementAutopsyText`, `renderStatementTabDOM`.
