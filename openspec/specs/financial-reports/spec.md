# financial-reports Specification

## Purpose
Delivers multi-branch financial analytics, Net Profit P&L reports, cash flow breakdown, and mobile/desktop responsive views for management decision-making.
## Requirements
### Requirement: Net Profit P&L Breakdown
The system SHALL calculate and present Net Profit by subtracting Supplier Refill COGS, Branch Operational Expenses, Personal Family Drawings, and Monthly Fixed Costs from Gross Sales.

#### Scenario: Displaying monthly financial overview
- **WHEN** an admin views the Financial Summary for a selected date range
- **THEN** the system SHALL display Gross Revenue, COGS, Total Expenses (itemized by category), and Net Profit Margin percentage.

### Requirement: Responsive Desktop and Mobile Experience
The system SHALL provide responsive layouts optimized for touch interaction on mobile devices and multi-column data analysis on desktop monitors.

#### Scenario: Mobile screen view
- **WHEN** an admin views the Expenses page on a mobile device screen (< 768px width)
- **THEN** the system SHALL render tabbed navigation, single-column card layouts, and touch-friendly action drawers.

#### Scenario: Desktop screen view
- **WHEN** an admin views the Expenses page on a desktop screen (>= 768px width)
- **THEN** the system SHALL render side-by-side branch comparison tables and interactive summary charts.

