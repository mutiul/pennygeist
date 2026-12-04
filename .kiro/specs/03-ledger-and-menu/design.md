# Design: ledger and menu

## Budget math
`computeBudgetMath()` sums essential and impulse amounts in cents, subtracts them from the cap in cents, and divides the remainder by days left in the month (`daysInMonth − today + 1`). It returns `{ essentials, impulses, safeLeft, dailyAllowance }`.

## Ledger
- Form: `#realTxDesc`, `#realTxAmt`, `#realTxCat` (value `Category|essential` or `Category|impulse`), `#addRealTxBtn`.
- `renderLedgerTable()` applies `txFilter` (`all`, `impulse`, `essential`) and wires the ✕ delete buttons.
- `renderCategoryBreakdown()` groups by category, sorted by total.

## Menu
| Element | Role |
| :--- | :--- |
| `#menuToggleBtn` | opens or closes the sidebar (label switches between ☰ Menu and ✕ Menu) |
| `#hauntedMenuDrawer` | fixed right sidebar, 420 px wide (max 92 vw), slide-in animation |
| `#menuBackdropCurtain` | dimmed, blurred background; click closes |
| `.menu-tab-btn[data-nav]` | one row per page: `ledger`, `today`, `weekly`, `monthly`, `invest`, `history`, `statement` |

`switchTab(tab)` closes the sidebar, marks the active row, shows exactly one of `#mainCountingHouseView`, `#todayTabSection`, `#weeklyTabSection`, `#monthlyTabSection`, `#investTabSection`, `#historyTabSection`, `#statementAutopsySection`, scrolls to the top, and calls `refreshAllUI()`. `renderActiveMenuTab()` renders only the visible page and wires its `.return-home-btn`.

## Pages
- **Today (`renderTodayTab`)**: entries whose time is "Just Now" or an AM/PM time count as today.
- **Weekly (`renderWeeklyTab`)**: fixed seven-night template; Friday and Saturday impulses scale with the current impulse total.
- **Monthly (`renderMonthlyTab`)**: category cards with a verdict line per category.
- **Investment Options (`renderInvestTab`)**: `compoundMonthlyContribution(pmt, rate, years)`; state `investMonthlyCustom` (slider) and `investHorizonYears` (5/10/20/30).
- **History (`renderHistoryTab`)**: current month from live data, then five fixed sample months (July to November).

## Styling
All pages use `.tab-view-stage`, the 1px rule grid, JetBrains Mono for money, and Cormorant Garamond headlines, per `.kiro/steering/tech-and-ux.md`.
