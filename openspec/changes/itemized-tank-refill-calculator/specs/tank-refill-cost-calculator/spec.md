## Purpose

Provides an itemized mixed-batch LPG tank refill cost calculator for calculating supplier refill batch costs across all standard tank sizes and generating structured expense logs.

## ADDED Requirements

### Requirement: Itemized Mixed-Batch Cost Calculation
The system SHALL present an itemized breakdown for all standard LPG tank types (2.7kg, 5kg, 11kg De Roskas, 11kg De Salpak, 22kg, 50kg), allowing users to enter quantities and custom unit supplier refill costs per tank size to compute total batch cost and total tank count.

#### Scenario: Mixed batch calculation
- **WHEN** user inputs quantities and supplier refill prices for multiple tank sizes
- **THEN** the system calculates the subtotal per tank size, total tank count, and total cash required for the supplier refill batch in real time

### Requirement: Persistence of Custom Supplier Refill Costs
The system SHALL persist user-modified supplier unit refill costs per tank size in local storage so updated unit costs remain available across sessions.

#### Scenario: Persisting supplier unit refill prices
- **WHEN** a user modifies a supplier refill unit price for any tank size
- **THEN** the new unit price is saved to local storage and restored automatically on subsequent sessions

### Requirement: Detailed Expense Log Generation
The system SHALL populate the New Expense modal with category `cogs`, subcategory `Supplier Refill Batch`, total batch cost amount, and an itemized description listing all non-zero tank quantities when the user applies the calculated cost.

#### Scenario: Applying batch cost to new expense
- **WHEN** user clicks "Apply to New Expense" after entering batch quantities
- **THEN** the system opens the expense modal with pre-filled amount and description summarizing the exact tank breakdown (e.g., "Refilled 52 tanks (30x 11kg Roskas, 15x 11kg Salpak, 5x 2.7kg, 2x 50kg)")
