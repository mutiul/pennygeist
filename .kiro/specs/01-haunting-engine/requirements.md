# Requirements: haunting engine

## Introduction
The core of PennyGeist: The Clerk's true-cost math, essentials vs. impulses, the clean streak, quietness decay, the pre-swipe séance, and the 24-hour card freeze. Everything runs in the browser with no income data and no API keys.

## Requirement 1: True cost of an impulse
**User story:** As a student, I want to see what an impulse purchase really costs, so that small buys stop feeling small.

**Acceptance criteria**
1. WHEN an impulse purchase is logged, THE ledger SHALL show its 10-year cost (amount × 1.08^10).
2. WHEN an impulse purchase is logged, THE ledger SHALL show its yearly cost if repeated weekly (amount × 52) and its home-meal equivalent (max(1, floor(amount ÷ 1.5))).
3. WHEN a cost is shown on the home ledger, THE app SHALL also show the purchase's share of the monthly budget.
4. THE app SHALL NOT ask for income or an hourly wage.

## Requirement 2: Quietness decay
**User story:** As a user who is improving, I want the app to get quieter, so that calm feels like the reward instead of more notifications.

**Acceptance criteria**
1. WHEN the clean streak grows and the impulse total is unchanged, THE ghost SHALL get quieter, never louder (haunt intensity is non-increasing).
2. THE ghost opacity SHALL stay within [0.16, 1.0].
3. WHILE the streak is 9 days or more, THE app SHALL switch to the daylight theme, silence the drone, and fade The Clerk.
4. WHEN the streak is 2 days or more, THE portrait SHALL switch from the roasting Clerk to the sulking Clerk.

## Requirement 3: Essentials vs. impulses
**User story:** As a student, I want rent and groceries treated differently from 2 AM delivery, so that I am not punished for surviving.

**Acceptance criteria**
1. WHEN groceries, rent & bills, or transit are logged, THE streak SHALL stay unchanged and The Clerk SHALL stay asleep.
2. WHEN takeout, shopping, or a subscription is logged and the card is not frozen, THE streak SHALL reset to 0 and The Clerk SHALL react with a roast and a screen jolt.
3. WHEN the user logs a $0 impulse day, THE streak SHALL increase by 1.

## Requirement 4: Pre-swipe séance
**User story:** As a tempted user, I want to check a purchase before I buy it, so that I can walk away while it is still easy.

**Acceptance criteria**
1. WHEN the user confesses an item and a positive price, THE app SHALL show its 10-year cost, home meals, and yearly cost if weekly, plus Walk Away and Cave In buttons.
2. IF the item is empty or the price is not positive, THEN The Clerk SHALL ask for a real item and amount and SHALL hide the buttons.
3. WHEN the user chooses Walk Away, THE dodged-dollars total SHALL increase by the price, the streak SHALL increase by 1, and nothing SHALL be added to the ledger.
4. WHEN the user chooses Cave In, THE purchase SHALL be logged as a Shopping impulse.

## Requirement 5: 24-hour card freeze
**User story:** As a user with a late-night shopping urge, I want to lock my card for a day, so that the urge passes without costing me my streak.

**Acceptance criteria**
1. WHEN the user holds (or clicks) the freeze button, THE card SHALL freeze for 86,400 seconds with a visible countdown and a frost frame around the screen.
2. WHILE the card is frozen, EVERY impulse purchase SHALL be declined, and the ledger, impulse total, and streak SHALL be unchanged.
3. WHEN the frozen card is tapped again, THE card SHALL thaw early.
4. WHEN the countdown reaches zero, THE card SHALL thaw automatically.
