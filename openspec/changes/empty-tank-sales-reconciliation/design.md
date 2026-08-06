## Context

See `proposal.md`. `RefillCalculatorWidget` in `src/pages/Expenses.tsx` consumes `useExpenses()` and `useOrders()` to calculate expected empty tanks per product based on completed sales across all branches since the last logged supplier refill batch.

## Goals / Non-Goals

**Goals:**
- Compute `lastRefillDate`: Most recent expense where `category === 'cogs'` and `subcategory === 'Supplier Refill Batch'` (or description includes `Refilled`).
- Aggregate completed orders across all store branches (`orders.filter(o => o.status === 'completed' && new Date(o.createdAtISO) > lastRefillDate)`).
- Provide visual expected indicators, discrepancy badges, and an "Auto-Fill Expected Qty" button.

**Non-Goals:**
- Altering the Firestore Order schema or Expense schema.
- Restricting expected empty tank totals by branch (user confirmed admin view needs all-branch totals).

## Decisions

### Decision 1: Baseline Timestamp Calculation
- **Choice**: Find the most recent expense item matching subcategory `Supplier Refill Batch` or category `cogs`. If no prior refill expense exists, fallback to beginning of the current month.
- **Rationale**: Dynamically adjusts to hauling schedules without requiring manual configuration.

### Decision 2: Discrepancy Badges
- **Choice**: Render subtle, intuitive badges next to the quantity input:
  - `Physical == Expected`: `✓ Matched` (green text)
  - `Physical < Expected`: `⚠ X missing` (amber text)
  - `Physical > Expected`: `+X extra` (blue text)
- **Rationale**: Immediate visual feedback for stock audits without blocking expense logging.

## Risks / Trade-offs

- [Risk] Old legacy expenses might lack `subcategory: 'Supplier Refill Batch'`. → Mitigation: Also check if description starts with `Refilled ` as a fallback match.
