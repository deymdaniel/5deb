## Purpose

Calculates expected empty tank inventory based on completed sales across all branches since the last recorded refill haul and provides reconciliation discrepancy auditing.

## ADDED Requirements

### Requirement: Dynamic Baseline Determination
The system SHALL identify the timestamp of the most recent logged supplier refill expense as the baseline start date, aggregating completed orders across all store branches created after that timestamp to compute expected empty tank counts per product.

#### Scenario: Calculating expected empties since last haul
- **WHEN** the Refill Calculator is rendered
- **THEN** the system finds the last logged supplier refill batch expense timestamp and sums all item quantities from completed orders across all branches since that timestamp

### Requirement: Discrepancy Auditing Indicators
The system SHALL display visual discrepancy indicators comparing the user's entered physical empty tank counts against expected sales counts for each tank type.

#### Scenario: Missing tanks detected
- **WHEN** user enters a physical count less than the expected sales count for a tank type
- **THEN** the system displays a warning badge indicating the exact number of missing empty tanks (e.g., "⚠ 2 missing")

#### Scenario: Matching count
- **WHEN** user enters a physical count equal to the expected sales count for a tank type
- **THEN** the system displays a green checkmark indicator ("✓ Matched")

### Requirement: Auto-Fill Expected Quantities
The system SHALL provide an "Auto-Fill Expected Qty" button that populates all physical count inputs with their corresponding expected counts from completed sales.

#### Scenario: Auto-filling quantities
- **WHEN** user clicks "Auto-Fill Expected Qty"
- **THEN** physical quantity inputs for all tank sizes are updated to match the expected sales counts
