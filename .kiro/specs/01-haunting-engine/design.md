# Design: haunting engine

## Overview
All logic lives in `web/app.js` as plain functions over one in-memory state object, persisted to `localStorage` after every change. The same formulas are exposed to Kiro through the `pennygeist-math` MCP server and tested in `scripts/verify_all.py`.

## State
| Field | Type | Meaning |
| :--- | :--- | :--- |
| `ledger` | `Transaction[]` | All logged purchases, newest first |
| `streakDays` | int | Clean (impulse-free) days |
| `dodgedDollars` | number | Total walked away from in the séance |
| `monthlyBudget` | number | Editable cap, default 600 |
| `isFrozen`, `freezeSeconds` | bool, int | 24-hour freeze state and countdown |
| `uploadedStatement` | object or null | Last statement (see spec 02) |

`Transaction = { id, item, amount, category, isImpulse, time, recurring, roast }`

Categories: essentials are `Groceries`, `Rent & Bills`, `Transit`; impulses are `Takeout`, `Shopping`, `Subscriptions`.

## Formulas
| Function | Formula |
| :--- | :--- |
| `calcTrueCost(a)` | `future10Yr = a × 1.08^10`, `yearlyHabit = a × 52`, `meals = max(1, floor(a / 1.5))`, `budgetPct = round(a / monthlyBudget × 100)` |
| `calcHauntIntensity(s, I)` | `clamp((0.35 + 0.65 × min(1, I / 140)) × e^(−0.22 × s), 0, 1)` |
| ghost opacity | `0.16 + 0.84 × haunt` (CSS variable `--ghost-alpha`) |

`refreshAllUI()` recomputes haunt intensity from `streakDays` and the impulse total, sets `--haunt` and `--ghost-alpha`, toggles `body.silence-won` at 9+ days, adjusts the drone gain, and re-renders the ledger, category bars, and the active menu page.

## Flows
- **`recordTransaction`**: essential → add to ledger, keep streak, calm message. Impulse while frozen → decline, change nothing. Impulse otherwise → add to ledger, `streakDays = 0`, roast and screen jolt.
- **Séance**: Consult validates input and shows the cost. Walk Away: `dodgedDollars += price`, `streakDays += 1`. Cave In: `recordTransaction` as Shopping impulse.
- **Freeze**: hold for about 0.45 s (or click) to call `toggleFreezeState()`, which starts a 1 s interval countdown from 86,399. Tapping while frozen thaws; reaching 0 thaws automatically.

## Correctness properties
Each property is checked by `scripts/verify_all.py` with 500 random cases.

- **Property 1 · Silence only grows.** For any impulse total I ≥ 0 and streaks s₂ > s₁ ≥ 0, `haunt(s₂, I) ≤ haunt(s₁, I)`, and opacity stays in [0.16, 1]. Test: *Silence never gets louder*.
- **Property 2 · Exact cents.** For any budget and any list of transactions, `essentials + impulses + safeLeft == budget` to the cent, and essential purchases never change the streak or haunt intensity. Test: *Budget adds up to the cent*.
- **Property 3 · 10-year cost is exact.** For any amount a > 0, `future10Yr == a × 1.08^10` (> 2.15 × a) and `meals == max(1, floor(a / 1.5))`. Test: *10-year cost math is exact*.
- **Property 4 · Frozen card blocks every swipe.** While `now < frozenUntil`, any impulse is rejected with ledger total and streak unchanged. Test: *Frozen card blocks every swipe*.

## Error handling
Invalid amounts or empty descriptions never mutate state. The Clerk shows a short, funny line and says what to type instead.
