# reports-reorder-habits Specification

## Purpose
Provides actionable customer reorder tracking and overdue cylinder refill intelligence for Admins across both desktop and mobile viewports.
## Requirements
### Requirement: Admin Access Control for Reports
The system SHALL restrict access to the Reports page (`/reports`) exclusively to users with the `admin` role across desktop and mobile viewports, and include a link to Reports in the mobile navigation menu for Admins.

#### Scenario: Admin views Reports on mobile
- **WHEN** an authenticated user with the `admin` role navigates to `/reports` on a mobile viewport
- **THEN** the system SHALL display the full, responsive Customer Reorder Hub UI and include the Reports link in the mobile navigation menu

#### Scenario: Non-admin attempts to view Reports
- **WHEN** an authenticated user with a non-admin role (e.g. `staff`) attempts to navigate to `/reports` on desktop or mobile
- **THEN** the system SHALL block access and display an access denied message

### Requirement: Multi-Tank Per-Customer Reorder Habit Engine
The system SHALL calculate reorder habits, expected reorder dates, and overdue status independently per cylinder product category (2.7kg, 5kg, 11kg De Roskas, 11kg De Salpak, 22kg, 50kg) for each customer based on their historical orders and cylinder baseline intervals.

#### Scenario: Customer reordering 2.7kg vs 11kg cylinders
- **WHEN** a customer orders both 2.7kg compact cylinders and 11kg cylinders on the same date
- **THEN** the system SHALL calculate overdue status for the 2.7kg cylinder against a ~14-day cycle and the 11kg cylinder against a ~35-day cycle

#### Scenario: Customer with single order history
- **WHEN** a customer has only 1 past order for a specific cylinder size
- **THEN** the system SHALL use the default baseline interval for that cylinder size (2.7kg: 14d, 5kg: 21d, 11kg: 35d, 22/50kg: 12d) to compute expected next order date

### Requirement: Actionable Customer Follow-up UI
The system SHALL present an actionable customer list on desktop and mobile viewports with customer search by name or phone, filtering by status and cylinder size, clear display of customer phone numbers, and status badges (Overdue, Due Soon, On Track, Dormant).

#### Scenario: Searching and filtering overdue customers
- **WHEN** an Admin selects the "Overdue" status filter and types a customer name or phone number into the search bar
- **THEN** the system SHALL filter the list to display matching customers whose cylinder reorder status is overdue, showing their phone number and specific overdue cylinder size

### Requirement: Unpaid Balance Tracking and Indicator
The system SHALL aggregate open credit balance amounts (`paymentType === 'credit'`) per customer and display visual unpaid credit badges on customer cards and table rows in the Customer Reorder Hub.

#### Scenario: Customer has unpaid credit orders
- **WHEN** an Admin views a customer record who has one or more completed or pending orders with payment type `credit`
- **THEN** the system SHALL display an unpaid balance badge showing the total outstanding amount (e.g. `⚠️ Unpaid Balance: ₱800`) on their card and table row

#### Scenario: Filtering by unpaid balance status
- **WHEN** an Admin toggles the "Unpaid Only" status filter
- **THEN** the system SHALL filter the customer list to show only customers with an unpaid credit balance

