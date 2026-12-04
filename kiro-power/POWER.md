---
name: pennygeist-behavioral-finance
displayName: PennyGeist Behavioral Finance
description: Rules and MCP tools for spending, impulse, streak, and card-freeze work in PennyGeist. Gives the agent exact true-cost and quietness math instead of guessing.
keywords:
  - spending
  - impulse
  - streak
  - freeze card
  - budget
  - true cost
  - haunt
  - pennygeist
version: 2.0.0
---

# PennyGeist Behavioral Finance Power

## Tools (from the `pennygeist-math` MCP server)
- `calculate_true_life_cost(amountUsd, monthlyBudgetUsd?)` returns the 10-year cost at 8%, yearly cost if weekly, home meals, and share of the monthly budget.
- `compute_quietness_decay(streakDays, weeklyImpulseUsd)` returns haunt intensity (0 = silent, 1 = full poltergeist), ghost opacity, and tier (`ZEN_SILENCE`, `SULKING_WHISPER`, `FULL_POLTERGEIST`).

## Rules
1. **Never do money math by hand.** Call `calculate_true_life_cost` for any cost figure in UI copy, docs, or the weekly report.
2. **Silence is the reward.** When discipline improves, reduce sound, motion, and messages. Use `compute_quietness_decay`; never make the app louder for good behaviour.
3. **Never ask for income.** True cost is the 10-year cost, weekly-habit cost, budget share, and meals. No hourly wage.
4. **Essentials are safe.** Groceries, rent & bills, and transit never break a streak or wake The Clerk.
5. **Freeze means freeze.** While the card is frozen, impulse purchases are declined and the streak is untouched.
6. **Keep formulas in sync.** If you change a formula, change it in `web/app.js`, `mcp-pennygeist-math/server.py`, and `scripts/verify_all.py`, then run the tests.
