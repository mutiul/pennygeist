# Tasks: statement upload

- [x] 1. File input
  - [x] 1.1 Upload Statement button in the header (accepts .csv, .tsv, .txt)
  - [x] 1.2 Joke + instruction for other file types
  - _Requirements: 1.1, 1.2_
- [x] 2. Parser
  - [x] 2.1 Quote-aware comma and tab splitting
  - [x] 2.2 Header detection and column lookup with fallbacks
  - [x] 2.3 Skip payments, transfers, and zero amounts; absolute values; 40-line limit
  - [x] 2.4 Message when no readable lines are found
  - _Requirements: 1.3, 1.4, 1.5, 1.6, 1.7_
- [x] 3. Sorting into useful vs. unnecessary with categories, 10-year cost, and meals
  - _Requirements: 2.1, 2.2, 2.3_
- [x] 4. Uploaded Statement page
  - [x] 4.1 Crypt on top, sanctuary below, totals and share of budget
  - [x] 4.2 Menu entry with line count, opens automatically after upload
  - [x] 4.3 Lines added to the ledger; streak reset when unnecessary lines exist
  - [x] 4.4 Clear Statement and Home Ledger buttons; saved across reloads
  - _Requirements: 3.1 to 3.6_
