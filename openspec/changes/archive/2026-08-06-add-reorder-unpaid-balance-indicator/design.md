## Context

See `proposal.md` for motivation. `src/pages/Reports.tsx` processes order history to calculate customer reorder habits. This design details how unpaid credit balances (`paymentType === 'credit'`) will be computed per customer and displayed in the UI.

## Goals / Non-Goals

**Goals:**
- Calculate total unpaid credit amount per customer from order history.
- Display an Amber/Orange "Unpaid Credit Balance" badge on mobile cards and desktop table rows when `unpaidBalance > 0`.
- Add an "Unpaid Only" filter pill to the status filter toolbar.

**Non-Goals:**
- Creating a payment settlement form on the Reports page (payments are managed via Order History / Accounts Receivable).

## Decisions

### 1. Data Calculation in `CustomerReorderRecord`
- **Fields Added**:
  - `unpaidBalance: number` (sum of `o.total` for non-cancelled orders where `o.paymentType === 'credit'`)
  - `unpaidOrderCount: number`
- **Filter Support**:
  - Extend status filter options: `all`, `overdue`, `due_soon`, `on_track`, `dormant`, and `unpaid_only`.

### 2. UI Component Enhancements
- **Mobile Card**: Add an Amber alert banner (`⚠️ Unpaid Balance: ₱<amount> (<count> order)`) beneath contact information.
- **Desktop Table**: Add an unpaid balance pill in the customer column or overall status column.
