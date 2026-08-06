## Why

The Supplier Refill COGS Calculator card on the Expenses page under the Net Profit Overview tab currently suffers from severe color contrast issues. White and light-blue text elements were rendered over a light card background, rendering the title, subtext, input field labels, and typed tank counts invisible/unreadable.

Redesigning the card's color system with a sleek, high-contrast dark theme will ensure crystal-clear legibility on both mobile and desktop screens.

## What Changes

- **Card Styling & Contrast**: Apply a deep gradient background (`bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 border-slate-800`) with high-contrast text styling.
- **Form Inputs**: Style input boxes with dark backgrounds (`bg-slate-800/90 border-slate-700 text-white placeholder-slate-400 font-bold`) so typed numbers stand out sharply.
- **Typography & Badges**: Use bright white headers, slate-300 subtext, and a vibrant emerald badge for calculated cash COGS.
- **Action Button**: Elevate the "Log as COGS Expense" button with high-contrast emerald green styling and hover state.

## Capabilities

### New Capabilities
- `refill-calculator-ui`: High-contrast UI theme redesign for the Supplier Refill COGS Calculator widget.

### Modified Capabilities
*(None)*

## Impact

- **Frontend**: `src/pages/Expenses.tsx` (`RefillCalculatorWidget` component and overview card container styling).
