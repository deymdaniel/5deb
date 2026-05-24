# Reports Page & Customer Order History

Add a dedicated Reports page for the admin (business owner) to track business growth, identify peak/weak demand periods, surface customers due for reorder, and enable marketing actions like distributing calling cards. Also add per-customer order history on the Customers page to verify purchase provenance.

## User Review Required

> [!IMPORTANT]
> This feature is read-only and does not modify any existing data. All reports are computed client-side from orders fetched via the existing `fetchOrdersByDate` Firestore query. No schema changes are required.

> [!NOTE]
> The customer reorder analysis relies on matching orders to customers by `customerName`. Since customer names are entered as free text on orders, slight variations (e.g., "Maria" vs "Maria Santos") may cause some orders to not group correctly. This is an acceptable limitation for now — the data is still highly useful.

---

## Feature 1: Reports Page (Admin-Only)

A new route `/reports` accessible only to admin users. Added to the bottom navigation bar with a chart icon.

### Global Controls

At the top of the page:
- **Branch filter**: Dropdown with options: All Branches, Bahay, Pasig Line, Project 4
- **Time range presets**: Pill buttons for 7d / 30d / 90d
- **Custom date picker**: Start and end date inputs for any arbitrary range
- These filters apply to all sections below

### Section 1: Revenue & Volume Trends

**Purpose**: Answer "Is the business growing or shrinking?"

**Summary Cards** (horizontal row of 4):
- **Total Revenue** — sum of `order.total` for all non-cancelled orders in the selected range
- **Total Tanks Sold** — sum of all `item.qty` across non-cancelled orders
- **Avg Daily Revenue** — total revenue ÷ number of days in range
- **vs. Previous Period** — compare current range total revenue against the same-length period immediately before it. Display as percentage change with ↑/↓ arrow and green/red coloring.

**Chart**: A combo chart using `recharts` (already installed):
- X-axis: dates in the selected range
- Bar series: daily revenue (₱)
- Line series: daily tanks sold (count)
- Tooltip on hover showing both values
- Responsive, works on mobile

### Section 2: Peak & Weak Demand

**Purpose**: Answer "When are we busiest and weakest? When should we push calling cards?"

**Orders by Day of Week** — Bar chart:
- X-axis: Mon, Tue, Wed, Thu, Fri, Sat, Sun
- Y-axis: average number of orders per day
- Bars for the weakest 2 days are highlighted in orange/red to make them visually distinct
- A label below each weak day: "Slow Day — avg X orders"

**Orders by Hour of Day** — Bar chart:
- X-axis: hours from 6AM to 9PM (typical business hours)
- Y-axis: total orders placed during that hour across the selected range
- Helps plan delivery staff shifts

### Section 3: Customer Reorder Insights

**Purpose**: Answer "Which customers should we reach out to? When do customers typically reorder?"

**How reorder intervals are computed**:
1. Fetch all non-cancelled orders in the selected range
2. Group orders by `customerName` (case-insensitive)
3. For customers with 2+ orders, sort their orders by date and compute the gaps (in days) between consecutive orders
4. The customer's average interval = mean of their gaps
5. "Days overdue" = (today − last order date) − average interval. Positive means they're late.

**Average Reorder Interval Card**:
- A single prominent metric: "Customers reorder every ~X days on average"
- Broken down by branch (e.g., Bahay: 16 days, Pasig Line: 22 days) to see if one branch has stickier customers

**Reorder Interval Distribution** — Small histogram:
- X-axis: interval buckets (0–7d, 8–14d, 15–21d, 22–30d, 30d+)
- Y-axis: number of customers in each bucket
- Gives a visual sense of the business rhythm

**"Due for Reorder" Table**:
- Shows customers whose time since last order exceeds their personal average reorder interval
- Sorted by days overdue (most overdue first)
- Columns: Customer Name, Branch, Avg Interval, Last Order Date, Days Overdue
- This is the actionable "calling card list" — on slow days, work through this list
- Limit to top 20 by default with a "Show More" button

---

## Feature 2: Customer Order History (Customers Page)

### Problem
Customers sometimes return after a long absence claiming they purchased a tank from the business, but staff cannot verify this because historical order records were manual/paper-based. With the digital system, we now have the data to verify.

### Solution
Add an expandable order history panel to each customer row on the Customers page.

### Interaction
- Tapping a customer row on the Customers page expands an inline panel below the customer card
- Tapping again collapses it
- Only one customer can be expanded at a time (accordion behavior)

### Expanded Panel Contents

**Quick Stats Row** (horizontal badges):
- Total Orders: count of all orders matching this customer name
- Last Order: date of most recent order
- First Order: date of earliest order
- Usual Branch: the branch with the most orders for this customer

**Order History List** (most recent first, max 20 shown initially):

Each row shows:
- Date (formatted like "May 8, 2026")
- Branch name
- Items summary (e.g., "1x 11kg Roskas, 2x 5kg Half")
- Order total (₱)
- Status badge (completed / cancelled)

"Show More" button at the bottom if the customer has 20+ orders.

### Data Query
Orders are queried from Firestore by customer name using the existing `orders` collection. The query filters by `customerName` (case-insensitive match). Since this is a lookup triggered by user interaction (tapping a customer), it fetches on-demand rather than preloading all customer histories.

---

## Navigation Changes

### Bottom Navigation Bar
Add a "Reports" icon/tab between "History" and "Prices":
- Icon: `BarChart3` from lucide-react (or similar chart icon)
- Label: "Reports"
- Only visible when the logged-in user has `role === 'admin'`

Current nav order: Dashboard, Customers, History, **Reports**, Prices
(Reports only shown for admin)

---

## Proposed File Changes

### New Files
- `src/pages/Reports.tsx` — The full Reports page with all three sections, charts, and filters

### Modified Files
- `src/pages/CustomerSearch.tsx` — Add expandable order history panel per customer
- `src/components/Layout.tsx` (or wherever the nav bar is defined) — Add Reports nav item (admin-only)

---

## Verification Plan

### Automated Tests
- `npm run build` — verify TypeScript compiles
- `npm run lint` — verify no lint errors introduced

### Manual Verification
- Log in as admin, verify Reports tab appears in navigation
- Log in as staff, verify Reports tab is NOT visible
- Open Reports page, select different branches and time ranges, verify charts update
- Check that "Due for Reorder" table populates with real customer data
- Open Customers page, tap a customer, verify order history expands with correct data
- Test on mobile viewport to ensure responsive layout
