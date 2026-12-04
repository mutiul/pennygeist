---
inclusion: always
---

# PennyGeist: product

## In one line
A haunted spending ledger for students. A 19th-century phantom accountant, The Clerk, audits every impulse purchase, shows what it really costs, and goes quiet as your habits improve.

## Who it's for
Students and young people on a fixed monthly budget. They rarely make big purchases; they lose money in small late-night impulse buys (delivery, gadgets, forgotten subscriptions).

## The core idea: silence feels like winning
Most finance apps get louder (badges, confetti, notifications) to keep you engaged. PennyGeist does the opposite. Haunt intensity falls as the clean streak grows. From day 9 the drone goes silent, The Clerk fades out, and the dark interface turns into daylight parchment. Quiet is the reward.

## Current features

### Home ledger
1. **True cost.** Every impulse buy is shown as its 10-year cost at 8% (amount × 1.08¹⁰), its yearly cost if it became a weekly habit (× 52), its share of the monthly budget, and home-cooked meals (amount ÷ $1.50). No income or hourly wage is ever asked for.
2. **Essentials vs. impulses.** Groceries, rent & bills, and transit never wake The Clerk or touch the streak. Takeout, shopping, and subscriptions are impulses and reset the streak.
3. **Monthly budget.** Editable cap, essentials spent, impulses, safe-to-spend left, safe daily allowance, and a budget bar.
4. **Daily wallet ledger and category breakdown.** Add, filter, and delete entries. Saved in `localStorage`.
5. **Clean streak and silence slider.** Log a $0 impulse day, or drag the slider (day 0 to 14) to preview the quiet state.
6. **Pre-swipe séance.** Confess a temptation before buying, see its cost, then Walk Away (adds to dodged dollars, +1 streak day) or Cave In (logged as an impulse).
7. **24-hour card freeze.** Hold to freeze. Impulse swipes are declined and the streak is protected. Live countdown; tap again to thaw early.

### Statement upload
8. **Upload Statement** reads a bank or card CSV in the browser, sorts each line into unnecessary or useful spending, adds the lines to the ledger, and opens an **Uploaded Statement** page: *Condemned to the Crypt* (unnecessary) on top, *Absolved in Peace* (useful) below.

### Menu (right sidebar)
9. **☰ Menu** opens a sidebar with: Home Ledger, Today's Spending, Weekly Spending, Monthly Spending, Investment Options, Budgeting History, and Uploaded Statement after an upload.
   - **Today's Spending:** today's impulses vs. necessities, safe daily ration, countdown to midnight, impulse risk by hour.
   - **Weekly Spending:** seven-night breakdown (a sample week shaped by the current impulse total).
   - **Monthly Spending:** category audit with share of budget and yearly pace.
   - **Investment Options:** what the monthly impulse spend would grow to in four vehicles (cash 4.5%, T-bills 4.8%, S&P 500 8.5%, global growth 10.5%) over 5, 10, 20, or 30 years. Educational projections only.
   - **Budgeting History:** the current month (live) plus five sample past months.

## Removed (do not re-add)
Friend / roommate mode, the Sunday report modal, phone preview, graveyard of tombstones, the hourly-wage "hours of life" metric, the sound toggle, the reset button, and the demo statement button.

## Voice
The Clerk is dry, theatrical, a little petty, never cruel. Every scary line comes with one clear next step.
