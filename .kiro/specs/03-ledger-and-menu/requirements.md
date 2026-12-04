# Requirements: ledger and menu

## Introduction
The monthly budget, the daily wallet ledger, the category breakdown, and the right-hand menu sidebar with its five pages: Today's Spending, Weekly Spending, Monthly Spending, Investment Options, and Budgeting History.

## Requirement 1: Monthly budget
**Acceptance criteria**
1. WHEN the budget cap or any transaction changes, THE header strip SHALL show essentials spent, impulses, safe to spend left (cap − essentials − impulses), and a safe daily allowance (max(0, left) ÷ days remaining in the month, today included).
2. WHEN spending exceeds the cap, THE safe-to-spend figure SHALL turn red and read "OVER BUDGET!".
3. THE budget bar SHALL show essentials (green) and impulses (red) as shares of the cap.
4. ALL budget math SHALL be done in integer cents.

## Requirement 2: Daily wallet ledger
**Acceptance criteria**
1. WHEN the user enters a description, a positive amount, and a category and clicks Log, THE entry SHALL be recorded (see spec 01, requirement 3).
2. IF the description is empty or the amount is not positive, THEN The Clerk SHALL ask for both, and nothing SHALL change.
3. THE ledger SHALL filter by All, Impulses, or Essentials and SHALL allow deleting an entry.
4. THE category breakdown SHALL group entries by category with totals and percentages.
5. ALL state SHALL be saved to `localStorage` after every change.

## Requirement 3: Menu sidebar
**Acceptance criteria**
1. THE home page SHALL show no tab bar; the header shows only ☰ Menu and Upload Statement.
2. WHEN the user clicks ☰ Menu, A sidebar SHALL slide in from the right over a dimmed background, listing Home Ledger, Today's Spending, Weekly Spending, Monthly Spending, Investment Options, Budgeting History, and Uploaded Statement when one exists.
3. WHEN the user picks an entry, THE sidebar SHALL close and that page SHALL open at the top.
4. THE sidebar SHALL close on ✕ Close, a click on the background, or Escape.
5. EVERY page SHALL have a "← Home Ledger" button; clicking the PennyGeist wordmark SHALL also return home.

## Requirement 4: Today's Spending
1. THE page SHALL show the safe daily ration, today's unnecessary and useful spending, and the hours left until midnight.
2. THE page SHALL list today's impulses with their 10-year cost, list today's necessities, and show impulse risk by hour (8%, 14%, 29%, 78% for the witching hour, 22:00 to 03:00).

## Requirement 5: Weekly Spending
1. THE page SHALL show a seven-night chart (useful vs. unnecessary per night), the weekly safe ration (cap ÷ 4.33), and the number of clean nights.
2. The week is a sample week shaped by the current impulse total, labelled with a short verdict per night.

## Requirement 6: Monthly Spending
1. THE page SHALL show the cap, total spent, unnecessary share, and safe balance.
2. THE page SHALL show one card per category with its total, share of the cap, number of charges, yearly pace, and a one-line verdict.

## Requirement 7: Investment Options
1. THE page SHALL project the monthly impulse spend (or a slider value from $25 to $1,000) into four vehicles: high-yield cash 4.5%, T-bills 4.8%, S&P 500 8.5%, global growth 10.5%.
2. THE user SHALL choose a 5, 10, 20, or 30-year horizon.
3. EACH vehicle SHALL show the future value (monthly × ((1 + r/12)^(12 × years) − 1) ÷ (r/12)), the amount put in, and the compound gain.
4. THE page SHALL state that these are educational projections.

## Requirement 8: Budgeting History
1. THE page SHALL show the current month live (spent vs. cap, unnecessary spend, over/under verdict) and five sample past months.
