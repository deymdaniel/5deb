# refill-calculator-ui Specification

## Purpose
Ensures high-contrast legibility and accessible visual styling for the Supplier Refill COGS Calculator widget.
## Requirements
### Requirement: High-Contrast Visual Styling
The system SHALL render the Supplier Refill COGS Calculator with contrast ratios that ensure full legibility of all labels, input values, titles, and action buttons.

#### Scenario: Displaying the Refill Calculator card
- **WHEN** an admin views the Net Profit Overview tab on the Expenses page
- **THEN** the system SHALL render the Tank Refill Batch Estimator card with high-contrast text and dark input fields where typed numbers and field labels are clearly readable.

#### Scenario: Interacting with calculator inputs
- **WHEN** an admin types a tank count or unit refill price into the calculator
- **THEN** the typed numbers SHALL display in bold, high-contrast white text inside a distinct dark container.

