---
name: pennygeist-haunt-audit
description: Domain rules and verified math formulas for PennyGeist weekly bank statement audits, true compound cost, and quietness decay.
always: false
triggers: pennygeist, statement audit, haunt reckoning, impulse spending, true cost, quietness decay, condemned, absolved
---

# PennyGeist Haunt Audit Skill

Use this skill whenever auditing a bank or credit-card statement, running the Sunday Weekly Haunt Reckoning, or advising a user on impulse vs. essential spending.

## Non-Negotiable Principles

1. **Never ask for salary, income, or hourly wage.** Frame every impulse solely against the user's monthly budget cap (default `$600`), 10-year `8%` compound return, yearly-if-weekly burn, and `$1.50` home-cooked meal equivalents.
2. **Protect essentials completely.** Groceries, rent, utilities, Wi-Fi/internet, transit/bus/gas, pharmacy/medical, clinic, insurance, and tuition belong in **II. ABSOLVED IN PEACE**. Never scold or guilt-trip essentials.
3. **Skip bill-payment transfers.** Ignore rows matching `payment thank you`, `autopay`, `online payment`, `credit card payment`, or `transfer from` so statement balances are never double-counted.
4. **Reward restraint with silence.** PennyGeist is an anti-engagement app: as clean streak days rise, The Clerk grows quieter (`FULL_POLTERGEIST` -> `SULKING_WHISPER` -> `ZEN_SILENCE` by Day 9).

## Verified PennyGeist Formulas

Keep every figure identical to `web/app.js` and `mcp-pennygeist-math/server.py`:

- **10-Year Compound Cost (`8%` annual):** `round(amount * (1.08 ** 10), 2)`
- **Yearly Cost if Repeated Weekly:** `round(amount * 52, 2)`
- **Home-Cooked Meal Equivalent:** `max(1, floor(amount / 1.5))`
- **Share of Monthly Budget:** `round((amount / max(1, monthlyBudget)) * 100)`
- **Haunt Intensity (`[0, 1]`):**
  `pressure = min(1.0, max(0.0, weeklyImpulseUsd) / 140.0)`
  `haunt = clamp((0.35 + 0.65 * pressure) * exp(-0.22 * streakDays), 0.0, 1.0)`
- **Ghost Opacity:** `round(0.16 + 0.84 * haunt, 3)`
- **Haunt Tier:**
  - `ZEN_SILENCE` when `haunt < 0.20`
  - `SULKING_WHISPER` when `0.20 <= haunt < 0.55`
  - `FULL_POLTERGEIST` when `haunt >= 0.55`

## Output Format for Weekly Reckonings

Structure every audit into three crisp sections:
1. **I. CONDEMNED TO THE CRYPT** — Unnecessary/impulse charges, individual 10-year `8%` cost, total impulse leak, and worst offender.
2. **II. ABSOLVED IN PEACE** — Essential living charges, explicitly absolved with zero guilt.
3. **III. THE CLERK'S VERDICT** — Current haunt tier, how many clean days remain until `ZEN_SILENCE`, and one concrete tactical action for the coming week (e.g., triggering the 24-hour Card Freeze before the `10 PM` witching hour).
