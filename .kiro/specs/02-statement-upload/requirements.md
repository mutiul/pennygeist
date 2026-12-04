# Requirements: statement upload

## Introduction
Users can upload a bank or card statement. PennyGeist reads it in the browser, sorts every line into unnecessary or useful spending, adds the lines to the ledger, and shows the result on its own page in the menu.

## Requirement 1: Reading the file
**User story:** As a user who already had a messy month, I want to drop in my statement, so that I don't have to type every purchase.

**Acceptance criteria**
1. WHEN the user picks a `.csv`, `.tsv`, or `.txt` file through Upload Statement, THE app SHALL read it locally in the browser. Nothing is sent to a server.
2. IF the file has another extension, THEN The Clerk SHALL reply with a joke and ask for a `.csv` statement, and nothing SHALL change.
3. THE parser SHALL detect a header row and find the description column (`desc`, `merchant`, `payee`, `name`, `item`, `memo`) and the amount column (`amount`, `debit`, `price`, `charge`, `cost`). Without a header it SHALL use column 1 for description and column 2 for amount.
4. THE parser SHALL accept comma- or tab-separated lines and quoted fields.
5. THE parser SHALL skip card payments and transfers (`payment thank you`, `autopay`, `online payment`, `credit card payment`, `transfer from`) and lines whose amount is missing or zero. Negative amounts SHALL use their absolute value.
6. THE parser SHALL read at most 40 data lines.
7. IF no readable lines remain, THEN The Clerk SHALL say the file needs description and amount columns, and nothing SHALL change.

## Requirement 2: Sorting
**Acceptance criteria**
1. WHEN a description matches an essential keyword (groceries, rent, utilities, internet, transit, pharmacy, tuition, medical, insurance, and common grocery chains), THE line SHALL be useful spending, categorised as Groceries, Rent & Bills, or Transit.
2. OTHERWISE THE line SHALL be unnecessary spending, categorised as Subscriptions, Takeout, or Shopping.
3. EVERY unnecessary line SHALL show its 10-year cost and home-meal equivalent.

## Requirement 3: Uploaded Statement page
**Acceptance criteria**
1. WHEN at least one line is read, THE menu SHALL show "Uploaded Statement (n)" and the app SHALL open that page.
2. THE page SHALL show *Condemned to the Crypt* (unnecessary spending) on top with its total, share of the monthly budget, and 10-year cost, and *Absolved in Peace* (useful spending) below with its total.
3. WHEN the statement contains unnecessary spending, THE streak SHALL reset to 0.
4. EVERY read line SHALL be added to the ledger.
5. WHEN the user clicks Clear Statement, THE page and its menu entry SHALL disappear; ledger entries stay.
6. THE statement SHALL survive a page reload (saved in `localStorage`).
