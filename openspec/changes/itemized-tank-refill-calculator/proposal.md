## Why

Currently, the Tank Refill Quick Estimator only accepts a single total count of empty tanks and a single unit price. However, supplier refill batches contain mixed LPG tank sizes (2.7kg, 5kg, 11kg De Roskas, 11kg De Salpak, 22kg, 50kg), each with distinct unit refill costs that fluctuate frequently. This update replaces the flat estimator with an itemized mixed-batch calculator to accurately estimate batch costs and automatically generate descriptive expense records.

## What Changes

- Replace single-input calculation with an itemized grid for all 6 standard LPG tank types.
- Support entering individual quantities and customizable unit supplier refill costs per tank size.
- Persist recent supplier unit refill prices locally so price updates remain seamless across sessions.
- Update the "Apply to New Expense Entry" button to auto-fill the total batch cost, category (`cogs`), subcategory (`Supplier Refill Batch`), and a detailed itemized breakdown in the expense description.

## Capabilities

### New Capabilities
- `tank-refill-cost-calculator`: Itemized mixed-batch tank refill cost estimator with customizable per-size pricing and automated expense description generation.

### Modified Capabilities
*(None)*

## Impact

- `src/pages/Expenses.tsx`: Replaces `RefillCalculatorWidget` implementation and enhances expense pre-filling logic.
- Local Storage: Persists user-customized unit refill costs per tank size.
