## Purpose

Provides date range stepping controls, unified filter layout, zero-state visual guidance, overdue customer outreach tracking, and CSV export capabilities on the Business Reports page.

## ADDED Requirements

### Requirement: Range Stepping Navigation (Option A)
The system SHALL provide `‹ Prev Period`, `Today`, and `Next Period ›` step navigation buttons that modify `startDate` and `endDate` by shifting both bounds by the exact active duration in days (`daysInRange`).

#### Scenario: User steps back by active period duration
- **WHEN** user clicks `‹ Prev Period` button while viewing a 7-day range (e.g. Jul 30 to Aug 5)
- **THEN** system SHALL update the date range to the preceding 7 days (Jul 23 to Jul 29) and re-query report orders for that period.

#### Scenario: User clicks Today button
- **WHEN** user clicks `Today` button
- **THEN** system SHALL set `endDate` to current date and set `startDate` to `(current date - (daysInRange - 1))` day.

#### Scenario: User reaches current date limit on Next Period
- **WHEN** `endDate` of active date range is equal to or greater than the current date
- **THEN** system SHALL disable the `Next Period ›` button to prevent stepping into future empty dates.

### Requirement: Unified Control Header Bar
The system SHALL group Branch selection, quick presets (`7d`, `30d`, `90d`), step navigation buttons, and custom date range inputs into a single consolidated control panel at the top of the Business Reports page.

#### Scenario: Changing presets or date inputs preserves consolidated layout
- **WHEN** user selects a preset or manually edits a date input
- **THEN** system SHALL update the active date range display and highlight the appropriate preset button without altering the unified header structure.

### Requirement: Contextual Zero-State Display
The system SHALL display an explicit contextual notice when no orders exist in the selected date range and branch filter.

#### Scenario: Zero revenue in selected range
- **WHEN** total revenue for the filtered orders in the selected date range is 0
- **THEN** system SHALL render a banner explaining that zero orders match the criteria and suggest clicking 'Today' or adjusting date/branch filters.

### Requirement: Overdue Reorder Customer Search and Contact Tracking
The system SHALL allow users to search repeat customers in the Overdue Reorder list by name and toggle a "Contacted" status badge per customer.

#### Scenario: Searching customer name in overdue list
- **WHEN** user enters text into the overdue customer search box
- **THEN** system SHALL filter the list to only display matching customer names.

#### Scenario: Toggling customer contacted state
- **WHEN** user clicks "Mark Contacted" on an overdue customer
- **THEN** system SHALL display a visual checkmark and muted "Contacted Today" badge for that customer.

### Requirement: Summary Report CSV Export
The system SHALL provide an "Export CSV" button that generates and downloads a `.csv` file containing summary metrics, trend aggregates, and the overdue customer list for the active date range.

#### Scenario: Downloading report CSV
- **WHEN** user clicks "Export CSV" button
- **THEN** system SHALL generate a downloadable CSV file named `5deb-business-report-<startDate>-to-<endDate>.csv`.
