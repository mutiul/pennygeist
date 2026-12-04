# PennyGeist

**The haunted spending ledger that gets quieter as you get better.**

Built for Kiroween 2026. MIT licensed. Runs in any browser with no accounts, no backend, and no API keys.

## What it is

Most students don't go broke from one big purchase. They lose their budget at 1:47 AM, $26 at a time. PennyGeist puts a 19th-century phantom accountant, **The Clerk**, in charge of your ledger. Every impulse buy is shown as what it really costs. Groceries and rent pass straight through. As your clean streak grows, the haunting fades: from day 9 the drone goes silent, The Clerk disappears, and the dark ledger turns to morning light. Silence is the reward.

## Features

**Home ledger**
- **True cost:** 10-year cost at 8%, yearly cost if it became a weekly habit, share of your monthly budget, and home-cooked meals. No income or hourly wage needed.
- **Essentials vs. impulses:** groceries, rent & bills, and transit never break your streak; takeout, shopping, and subscriptions do.
- **Monthly budget:** editable cap, safe to spend, safe daily allowance.
- **Daily wallet ledger** with filters and a category breakdown, saved in your browser.
- **Clean streak and silence slider:** preview the app fading from chaos (day 0) to silence (day 14).
- **Pre-swipe séance:** check a temptation before you buy it, then Walk Away or Cave In.
- **24-hour card freeze:** hold to freeze; impulse swipes are declined and your streak survives.

**Upload Statement**
- Drop in a bank or card CSV. Every line is sorted into *Condemned to the Crypt* (unnecessary) or *Absolved in Peace* (useful) on its own page.

**☰ Menu (sidebar)**
- Today's Spending, Weekly Spending, Monthly Spending, Investment Options (what your impulse money could grow into over 5 to 30 years), and Budgeting History.

## How we used Kiro

| Kiro feature | Where | What it did |
| :--- | :--- | :--- |
| **Specs** | `.kiro/specs/01-haunting-engine`, `02-statement-upload`, `03-ledger-and-menu` | Requirements in EARS notation, designs with four correctness properties, and task lists we built from. |
| **Steering** | `.kiro/steering/product.md`, `tech-and-ux.md`, `structure.md` | Always-on rules: 1px ledger lines, lining numerals, no generic dashboards, a joke plus a next step on every error, shared formulas, and a list of removed features so the agent never brings them back. |
| **Hooks** | `.kiro/hooks/pbt-quietness-and-secrets.json` | On every file save, runs `scripts/verify_all.py`: repo checks, formula sync, and 2,000 property-based test cases. |
| **MCP** | `mcp-pennygeist-math/server.py`, `.kiro/settings/mcp.json` | Custom MCP server with `calculate_true_life_cost` and `compute_quietness_decay`, so Kiro never guesses at money math. |
| **Powers** | `kiro-power/POWER.md` | Wakes on words like *spending*, *impulse*, *freeze card*; tells the agent to use the MCP tools and follow the money rules. |
| **Kiro Crew** | `crew-app/` (`pennygeist-scribe`), `crew-bots/weekly_haunt_scribe.py` | Installable Kiro Crew app (`app.json`, `/apps/pennygeist-scribe` dashboard UI, Python backend, `pennygeist-scribe` agent, `pennygeist-haunt-audit` skill, and Sunday `0 20 * * SUN` cron) plus CLI weekly-report script. |

### Correctness properties (500 random cases each)
1. **Silence never gets louder:** more clean days never raises haunt intensity.
2. **10-year cost math is exact:** amount × 1.08¹⁰, meals, and weekly-habit cost.
3. **Frozen card blocks every swipe:** while frozen, impulses change nothing.
4. **Budget adds up to the cent:** essentials + impulses + safe-to-spend always equals the cap, and essentials never touch the streak.

## Run it

Needs Python 3 only.

```bash
python3 run_pennygeist.py                    # app at http://localhost:5174
python3 scripts/verify_all.py                # repo checks + formula sync + 2,000 tests
python3 crew-bots/weekly_haunt_scribe.py     # weekly report for sample_bank_statement.csv
```

### Install the Kiro Crew App (`pennygeist-scribe`)

```bash
kirocrew app install https://github.com/mutiul/pennygeist.git --subdirectory crew-app
# Or from a local clone: kirocrew app install ./crew-app
# Then toggle ON "PennyGeist Haunt Scribe" in Kiro Crew's App Store and open PennyGeist Scribe in the sidebar.
```

You can also open `web/index.html` directly, or host the `web/` folder on any static host (GitHub Pages, Netlify).

To try Upload Statement, use `sample_bank_statement.csv`.

## Project layout

```
.kiro/                 specs, steering, hooks, MCP settings
web/                   index.html, styles.css, app.js, assets/
crew-app/              installable Kiro Crew app (app.json, UI, backend, agent, skill, cron)
mcp-pennygeist-math/   MCP server
kiro-power/            Kiro Power
crew-bots/             CLI weekly report agent
scripts/verify_all.py  test suite run by the hook
run_pennygeist.py      local server
```

## License

MIT. See [LICENSE](LICENSE).
