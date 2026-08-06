## ADDED Requirements

### Requirement: Unpaid Balance Tracking and Indicator
The system SHALL aggregate open credit balance amounts (`paymentType === 'credit'`) per customer and display visual unpaid credit badges on customer cards and table rows in the Customer Reorder Hub.

#### Scenario: Customer has unpaid credit orders
- **WHEN** an Admin views a customer record who has one or more completed or pending orders with payment type `credit`
- **THEN** the system SHALL display an unpaid balance badge showing the total outstanding amount (e.g. `⚠️ Unpaid Balance: ₱800`) on their card and table row

#### Scenario: Filtering by unpaid balance status
- **WHEN** an Admin toggles the "Unpaid Only" status filter
- **THEN** the system SHALL filter the customer list to show only customers with an unpaid credit balance
