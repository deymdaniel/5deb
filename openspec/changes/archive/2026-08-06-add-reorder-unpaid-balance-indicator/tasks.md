## 1. Unpaid Balance Calculation & State

- [x] 1.1 Update `CustomerReorderRecord` type in `src/pages/Reports.tsx` to track `unpaidBalance` and `unpaidOrderCount`.
- [x] 1.2 Update order aggregation logic in `src/pages/Reports.tsx` to calculate total open credit amount per customer.

## 2. UI Badges & Filters

- [x] 2.1 Add "Unpaid Only" status filter option to filter controls in `src/pages/Reports.tsx`.
- [x] 2.2 Add Unpaid Balance alert badge to Mobile Customer Card view.
- [x] 2.3 Add Unpaid Balance pill/badge to Desktop Customer Table view.

## 3. Verification & Build Validation

- [x] 3.1 Verify unpaid balance calculation and filter behavior.
- [x] 3.2 Verify type-check (`npm run build`) and clean rendering.
