## Why

Store managers and admins need a reliable way to reconcile physical empty tank inventory with website sales data before sending a refill haul to suppliers. Since completed LPG sales represent a 1-to-1 tank exchange, calculating sales since the previous refill haul provides an accurate expected empty tank count across all branches to spot missing or unaccounted tanks instantly.

## What Changes

- Calculate expected empty tank counts per tank product by aggregating completed orders across all store branches since the last logged supplier refill batch.
- Display "Expected from Sales" indicators on each tank row in the `RefillCalculatorWidget`.
- Add visual discrepancy indicators (`✓ Matched`, `⚠ X missing`, `+X extra`) comparing physical counts against expected sales counts.
- Add an "Auto-Fill Expected Qty" button to quickly populate physical inputs with expected quantities.
- Include a dynamic baseline indicator showing the reference start date/time (timestamp of the previous refill haul) with options to adjust the baseline timeframe.

## Capabilities

### New Capabilities
- `empty-tank-sales-reconciliation`: Dynamic expected empty tank inventory calculation and discrepancy auditing against physical counts based on completed sales across all branches.

### Modified Capabilities
*(None)*

## Impact

- `src/pages/Expenses.tsx`: Enhances `RefillCalculatorWidget` to consume completed order data and calculate sales-based expected empty tank baselines.
