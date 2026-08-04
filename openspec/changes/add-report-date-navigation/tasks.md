## 1. Unified Control Bar & Date Stepping Logic

- [x] 1.1 Add Option A date stepping helper functions (`stepPrevPeriod`, `stepNextPeriod`, `resetToToday`) in `src/pages/Reports.tsx`.
- [x] 1.2 Refactor header filters into a single consolidated Date Control Bar with Branch select, Preset buttons, Stepping chevrons, Today button, and custom date pickers.
- [x] 1.3 Add disabled state styling for `Next Period ›` button when current range `endDate` reaches today.

## 2. Zero-State & Empty Period Guidance

- [x] 2.1 Add zero-state condition check when total revenue in filtered orders equals 0.
- [x] 2.2 Render visual guidance banner encouraging user to click 'Today' or select a different date/branch range when zero orders match.

## 3. Overdue Reorder Customer UX Improvements

- [x] 3.1 Add search state and text filter input for customer names in the Overdue Reorder list card.
- [x] 3.2 Add local `contactedCustomers` toggle state and render "Mark Contacted" button / "Contacted Today" checkmark badge per customer row.

## 4. Report CSV Export & Verification

- [x] 4.1 Implement client-side `generateReportCSV` helper function to package metrics, trend summary, and overdue list into a formatted `.csv` download.
- [x] 4.2 Add "Export CSV" action button with download trigger in `Reports.tsx` header.
- [x] 4.3 Verify build with `npm run build` and test UI in local browser environment.
