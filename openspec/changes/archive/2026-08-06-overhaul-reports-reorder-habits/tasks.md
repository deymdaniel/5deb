## 1. Access Control & Navigation

- [x] 1.1 Update `src/components/Layout.tsx` to include `Reports` link in `mobileNavItems` for Admin users (`user.role === 'admin'`).
- [x] 1.2 Implement Admin role restriction in `src/pages/Reports.tsx` to block non-admins gracefully across all viewports.

## 2. Multi-Tank Per-Customer Reorder Engine

- [x] 2.1 Define cylinder categories (2.7kg, 5kg, 11kg Roskas/Salpak, 22kg/50kg) and baseline intervals (14d, 21d, 35d, 12d).
- [x] 2.2 Implement per-tank customer history calculation logic grouping orders by customer name and cylinder size.
- [x] 2.3 Compute expected next order dates and assign status badges (🔴 Overdue, 🟡 Due Soon, 🟢 On Track, ⚪ Dormant).

## 3. UI Component & Layout Overhaul

- [x] 3.1 Build Header and Hero Summary Cards (Overdue Count, Due Soon Count, Tank Baselines).
- [x] 3.2 Build Search & Filter controls (Name/Phone search, Status filter, Branch select, Tank Size filter).
- [x] 3.3 Build Mobile-friendly Customer Card view displaying contact phone, branch, primary tank, and per-tank reorder statuses.
- [x] 3.4 Build Desktop Customer Reorder Data Table displaying multi-tank status breakdowns and contact phone numbers.

## 4. Verification & Build Validation

- [x] 4.1 Verify Admin mobile navigation and non-admin access restrictions.
- [x] 4.2 Test multi-tank customer calculations with single-tank and multi-tank order history scenarios.
- [x] 4.3 Verify type-check (`npm run build`) and clean mobile/desktop rendering.
