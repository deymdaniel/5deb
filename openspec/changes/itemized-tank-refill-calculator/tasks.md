## 1. Component Refactoring & State Structure

- [x] 1.1 Update `RefillCalculatorWidget` in `src/pages/Expenses.tsx` to handle itemized quantities and unit prices for all standard LPG products in `BUSINESS_CONFIG.defaultProducts`.
- [x] 1.2 Implement local storage reading/writing (`deb_supplier_refill_prices`) to persist custom unit refill prices across sessions.

## 2. UI Grid & Breakdown Formatting

- [x] 2.1 Render itemized input grid in `RefillCalculatorWidget` with quantity inputs, unit price inputs, subtotal calculations, and a clear reset button.
- [x] 2.2 Implement calculation of total tank count, total batch cost, and itemized breakdown description generator.

## 3. Expense Modal Integration & Verification

- [x] 3.1 Connect the "Apply to New Expense Entry" callback to populate the Expense modal with total batch cost, `cogs` category, `Supplier Refill Batch` subcategory, and itemized summary string.
- [x] 3.2 Verify build (`npm run build`) and test mixed-batch cost calculation behavior.
