## 1. Dynamic Baseline & Sales Aggregation

- [x] 1.1 Calculate `lastRefillDate` from `expenses` array to determine the dynamic haul baseline.
- [x] 1.2 Compute expected empty tank quantities per product ID by summing item quantities across all completed orders since `lastRefillDate`.

## 2. UI Reconciliation Badges & Controls

- [x] 2.1 Display baseline start date indicator in the `RefillCalculatorWidget` header.
- [x] 2.2 Render expected sales count badges and visual discrepancy indicators (`✓ Matched`, `⚠ X missing`, `+X extra`) on each tank product card.
- [x] 2.3 Add an "Auto-Fill Expected Qty" button in the summary bar.

## 3. Verification

- [x] 3.1 Verify build (`npm run build`) and test expected sales calculation and discrepancy indicators.
