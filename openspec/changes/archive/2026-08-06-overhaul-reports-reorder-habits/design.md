## Context

See `proposal.md` for motivation and requirements. The current `Reports.tsx` is desktop-only and focuses on passive metrics. This design overhauls `Reports.tsx` into an actionable Customer Reorder & Retention Center for Admins across both desktop and mobile viewports.

## Goals / Non-Goals

**Goals:**
- Enable mobile navigation to `Reports` for Admin users (`user.role === 'admin'`).
- Build an engine that tracks customer reorder habits **per tank size category** (2.7kg, 5kg, 11kg Roskas/Salpak, 22kg/50kg).
- Provide visual status indicators (🔴 Overdue, 🟡 Due Soon, 🟢 On Track, ⚪ Dormant) and clear customer contact information (phone number, address, branch).
- Support fast real-time searching by customer name/phone and filtering by status, branch, and tank size.

**Non-Goals:**
- Automated SMS/Call button integration or external dialer triggers.
- Persistent "Mark Contacted" database state.
- Hard data deletion or non-backwards-compatible schema changes.

## Decisions

### 1. Navigation & Access Control in `Layout.tsx` and `Reports.tsx`
- **Decision**: Update `Layout.tsx` to include `Reports` in `mobileNavItems` conditionally when `isAdmin` is true.
- **Access Guard**: In `Reports.tsx`, check `user.role === 'admin'`. If non-admin, render an access restriction card ("Admin Access Required").
- **Rationale**: Ensures business owners can seamlessly access reports from their phones while keeping sensitive business intelligence hidden from regular staff.

### 2. Multi-Tank Per-Customer Habit Calculation Engine
- **Decision**: Group historical orders by `customerName.trim().toLowerCase()` and aggregate items by cylinder category:
  - `2.7kg`: Compact Super Kalan (Baseline: 14 days)
  - `5kg`: Standard 5kg Tank (Baseline: 21 days)
  - `11kg`: 11kg Roskas & 11kg Salpak (Baseline: 35 days)
  - `22kg / 50kg`: Commercial / Industrial Cylinders (Baseline: 12 days)
  - `Other / Custom`: Default (Baseline: 30 days)
- **Calculation Logic**:
  - For each customer + tank category pair with ≥ 2 orders, compute personal average interval = `Sum of Gaps / (Order Count - 1)`.
  - For 1 order, use tank category baseline.
  - Expected Next Date = `Last Order Date + Interval`.
  - Status:
    - 🔴 **Overdue**: Current Date > Expected Date (by 0 to 30 days).
    - 🟡 **Due Soon**: Current Date is within 3 days prior to Expected Date.
    - 🟢 **On Track**: Current Date is earlier than 3 days prior to Expected Date.
    - ⚪ **Dormant**: Current Date > Expected Date + 30 days (long-time inactive).

### 3. Responsive UI Component Design
- **Mobile Card View**: Formatted card stack optimized for small screens, displaying customer name, phone number, branch badge, primary tank badge, and individual per-tank status breakdowns.
- **Desktop Table View**: Clean table layout with quick filters (Status, Branch, Tank Size), instant search bar, customer contact details, and tank cycle status badges.

## Risks / Trade-offs

- **[Risk] Customer Name Discrepancies** → Customers saved with slight spelling variations (e.g. "Aling Nena" vs "Aling Nena Pasig") could split into separate habit entries.
  - *Mitigation*: Normalize customer name keys (trim and lower-case) and fallback to phone number match when available.
- **[Risk] Performance on large historical order datasets** → Fetching 180-365 days of orders could slow down rendering.
  - *Mitigation*: Use memoized calculations (`useMemo`) and loading states.
