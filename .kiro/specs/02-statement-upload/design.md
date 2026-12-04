# Design: statement upload

## Overview
`#csvUploadInput` (hidden file input inside the Upload Statement label) → `FileReader` text → `runStatementAutopsyText(fileName, text)` → `uploadedStatement` → `renderStatementTabDOM()` → `switchTab('statement')`.

## Parsing
1. Split into non-empty lines.
2. `splitCsvLine`: tab-separated if the line has tabs and no commas; otherwise a quote-aware comma split.
3. Header detection: the first row counts as a header if any cell matches `desc|merchant|name|item|memo|amount|debit|price|charge|cost|date`.
4. Column lookup: description `/desc|merchant|payee|name|item|memo/`, amount `/amount|debit|price|charge|cost/`; fallbacks 0 and 1.
5. For up to 40 data lines: skip payments/transfers, parse the amount (strip non-numeric characters, absolute value), skip zero or invalid amounts.

## Sorting rules
| Rule | Regex (case-insensitive) | Result |
| :--- | :--- | :--- |
| Essential | `grocer\|trader\|whole foods\|aldi\|walmart\|costco\|kroger\|safeway\|rent\|electric\|utility\|water\|internet\|wifi\|wi-fi\|gas\|bus\|transit\|subway\|mta\|bart\|pharmacy\|cvs\|walgreens\|tuition\|medical\|clinic\|insurance` | useful |
| Bills | `rent\|electric\|utility\|water\|internet\|wifi\|wi-fi\|insurance` | Rent & Bills |
| Transit | `bus\|transit\|gas\|subway\|mta\|bart` | Transit |
| Subscription | `netflix\|spotify\|hulu\|disney\|patreon\|icloud\|stream\|subscription\|membership\|prime video\|youtube premium` | Subscriptions |
| Takeout | `uber\|doordash\|grubhub\|taco\|nacho\|boba\|coffee\|starbucks\|pizza\|sushi\|burger\|cafe\|chipotle\|mcdonald\|sweetgreen` | Takeout |
| Anything else | | Shopping |

## Data
`uploadedStatement = { fileName, condemned: [{ name, amt, category, tenYr, horrorNote }], absolved: [{ name, amt, category }], impTotal, essTotal }`, saved with the rest of the state.

## UI
- `#statementAutopsySection`: headline ("3 unnecessary sins unearthed bleeding $108.94 in the dark."), Home Ledger and Clear Statement buttons, crypt box (red), sanctuary box (green).
- Menu entry `#modeStatementBtn` is hidden until a statement exists; its title shows the line count.

## Example
`sample_bank_statement.csv` (5 lines) gives 3 unnecessary lines totalling $108.94 (18% of a $600 budget, $235.19 in 10 years) and 2 useful lines totalling $87.10.
