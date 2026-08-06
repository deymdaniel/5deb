## Why

When business owners check overdue customer reorder lists in the Customer Reorder Hub, they need to know if a customer has an unpaid balance (`paymentType === 'credit'`). Including an Unpaid Credit Balance indicator on customer cards and table rows ensures owners are aware of outstanding debts before calling or following up with customers.

## What Changes

- **Unpaid Balance Aggregation**: In `src/pages/Reports.tsx`, aggregate unpaid credit amounts (`paymentType === 'credit'`) per customer across their order history.
- **Visual Unpaid Indicators**:
  - Display an **Unpaid Balance Badge** (e.g. `⚠️ Unpaid Balance: ₱800`) on mobile customer cards and desktop table rows when a customer has open credit orders.
  - Add an **"Unpaid Balance Only" Filter Option** in the status filter controls to quickly isolate customers who owe money.

## Capabilities

### New Capabilities
*(None)*

### Modified Capabilities
- `reports-reorder-habits`: Add unpaid credit balance calculations and visual indicators to customer reorder records.

## Impact

- `src/pages/Reports.tsx`: Updated customer aggregation calculation and UI card/table layouts.
