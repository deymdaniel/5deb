# expense-tracking Specification

## Purpose
Provides expense entry, categorizing (Branch Operations, Personal Drawings, Supplier Refill COGS, Monthly Bills), daily cash remittance reconciliation, and RBAC admin-only access control.
## Requirements
### Requirement: Admin-Only Access Control
The system SHALL restrict access to expense management and financial reporting to users with the `admin` role.

#### Scenario: Staff user attempts to access Expenses page
- **WHEN** a user logged in with the `staff` role attempts to navigate to `/expenses`
- **THEN** the system SHALL block access and redirect the user to `/dashboard`.

#### Scenario: Admin user accesses Expenses page
- **WHEN** a user logged in with the `admin` role navigates to `/expenses`
- **THEN** the system SHALL allow access and render the financial expense tracker.

### Requirement: Expense Categorization & Logging
The system SHALL allow administrators to log expenses with amount, category, branch, payment method, date, and notes.

#### Scenario: Logging a daily operational expense
- **WHEN** an admin logs a new expense of ₱3,200 for category `Branch Operations` (Truck Diesel) assigned to `pasig-line` paid from `Cash Register`
- **THEN** the system SHALL save the expense record in Firestore and deduct ₱3,200 from `pasig-line`'s expected daily cash remittance.

#### Scenario: Logging a personal family drawing
- **WHEN** an admin logs an expense of ₱1,800 for category `Personal Drawings` (Shopee COD package)
- **THEN** the system SHALL save the expense tagged as `Personal / Owner's Drawing` and exclude it from business operational costs while deducting it from available cash.

#### Scenario: Logging a refilling batch COGS
- **WHEN** an admin enters a refill batch of 50 empty tanks at ₱550 unit cost
- **THEN** the system SHALL calculate the total refill COGS as ₱27,500 and log it under `Supplier Refill COGS`.

### Requirement: Daily Branch Remittance Reconciliation
The system SHALL reconcile daily gross branch sales against logged daily expenses to calculate expected net cash remittance.

#### Scenario: Reconciling end-of-day branch remittance
- **WHEN** `bahay` branch has ₱65,000 gross sales and ₱4,200 logged daily expenses
- **THEN** the system SHALL compute and display expected Net Cash Remittance as ₱60,800.

