## Why

Store managers and business owners analyzing LPG sales performance currently lack an easy way to step backward or forward through past date ranges (e.g., comparing last week vs. this week or stepping month-by-month) on the Business Reports page. In addition, user feedback and Playwright visual inspections surfaced key UX gaps—including scattered filter controls, missing empty-state guidance when orders are zero, lack of customer search/snooze options in the overdue reorder list, and absence of CSV report exports.

Adding intuitive date range stepping and streamlining report controls will dramatically improve operational reporting efficiency without breaking desktop layout requirements.

## What Changes

- **Unified Date Control Bar**: Consolidate branch filters, preset selectors (`7d`, `30d`, `90d`), date range inputs, and new step navigation buttons into a single streamlined control card.
- **Date Stepping Controls (Option A - Fixed Window Shift)**: Add `‹ Prev Period`, `Today`, and `Next Period ›` buttons that shift both `startDate` and `endDate` by the exact active duration (`daysInRange`). Automatically disable `Next Period ›` when the range reaches current date to avoid empty future dates.
- **Zero-State / Empty Period Guidance**: Provide a clean contextual zero-state notice when total revenue is ₱0 in the selected date range instead of displaying empty/zeroed-out charts without context.
- **Overdue Reorder List Enhancements**: Add a search input to quickly filter repeat customers in the overdue list, and a "Mark as Contacted" toggle to track customer outreach during daily calling workflows.
- **Report Summary CSV Export**: Add an "Export CSV" button in the Reports header allowing users to download summary metrics and overdue lists for accounting or external analysis.
- **Desktop Only View**: Retain the dedicated desktop layout for reports without adding mobile navigation tabs, keeping mobile bottom navigation clean.

## Capabilities

### New Capabilities
- `reports-date-navigation`: Controls for stepping date ranges (Option A fixed-window shift), unified report filter bar, zero-state messaging, overdue customer contact tracking, and report CSV exports on the Business Reports page.

### Modified Capabilities
<!-- None -->

## Impact

- **Frontend**: Updates `src/pages/Reports.tsx` with date stepping helper functions, state for customer contact tracking and search filter, CSV generation helper, and consolidated UI header layout.
- **Data/Safety**: No database schema changes, zero risk of data loss, fully non-destructive read-only queries against Firestore order records.
