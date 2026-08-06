## Why

The current Reports page in 5DEB is passive—it displays revenue graphs for date ranges without providing actionable business intelligence. The business owners (parents) need a tool to track customer reorder habits, specifically identifying customers overdue for tank refills so they can proactively check up on them and prevent churn. Cylinder consumption cycles vary drastically by tank size (e.g., 2.7kg Super Kalan vs 11kg De Roskas/Salpak vs 22kg/50kg Commercial), requiring intelligent, multi-tank per-customer habit tracking. Furthermore, this tool must be accessible to Admins on mobile viewports so owners can view actionable lists on their phones.

## What Changes

- **Overhaul Reports Page (`src/pages/Reports.tsx`)**: Rebuild the reports interface into an Actionable Customer Reorder & Retention Center.
- **Admin Mobile Viewport Access**: Update navigation (`src/components/Layout.tsx`) and route protection so Admins can access Reports on mobile devices; block non-admins gracefully.
- **Multi-Tank Per-Customer Reorder Habit Engine**: Calculate reorder intervals, expected next order dates, and overdue status per customer per cylinder size category (2.7kg, 5kg, 11kg Roskas, 11kg Salpak, 22kg/50kg). Fallback to standard cylinder baseline intervals when order history for a tank size is insufficient.
- **Actionable Customer Hub UI**: Responsive card grid (mobile) and table (desktop) with customer search, status filter badges (🔴 Overdue, 🟡 Due Soon, 🟢 On Track, ⚪ Dormant), tank size indicators, and clear phone number display for easy follow-ups.

## Capabilities

### New Capabilities
- `reports-reorder-habits`: Customer reorder habit tracking and overdue cylinder refill intelligence center for Admins on mobile and desktop viewports.

### Modified Capabilities
*(None)*

## Impact

- `src/pages/Reports.tsx`: Complete rewrite of the UI and calculation logic.
- `src/components/Layout.tsx`: Add Reports navigation link for Admin users on mobile navigation bar.
- `src/context/OrdersContext.tsx` & `src/context/CustomersContext.tsx`: Utilized for fetching customer and historical order data over wide date ranges.
