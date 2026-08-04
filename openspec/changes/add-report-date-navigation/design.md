## Context

The Reports page (`src/pages/Reports.tsx`) uses React state (`startDate`, `endDate`, `timeRange`, `branchFilter`) and calculates metrics via `useMemo` hooks over orders fetched via `fetchOrdersByDate`. 

To implement Option A Date Stepping and UX enhancements without destabilizing existing charts or Firebase performance, all state transitions will happen locally in React state, and `useEffect` will fetch data for the requested dates safely.

## Goals / Non-Goals

**Goals:**
- Implement Option A fixed-window stepping helpers (`stepPrevPeriod`, `stepNextPeriod`, `resetToToday`).
- Consolidate top filter controls into a unified header bar.
- Add zero-state UI guidance when no sales match filters.
- Add search filter and local "Contacted" toggle state for overdue customer cards.
- Add client-side CSV export generator for reports.

**Non-Goals:**
- Mobile navigation or mobile view adjustments (page remains desktop-only per user instruction to conserve mobile bottom nav space).
- Backend database schema modifications or persistent Firestore writes for "Contacted" status.

## Decisions

### Decision 1: Date Stepping Math (Option A - Equal Delta)
- **Choice**: Compute `diffDays = Math.ceil(Math.abs(end - start) / (1000 * 60 * 60 * 24))` (equivalent to `daysInRange`).
- **Stepping Back**: `newStart = start - diffDays`, `newEnd = start - 1 day` (or `end - diffDays`).
- **Stepping Forward**: `newStart = start + diffDays`, `newEnd = end + diffDays`.
- **Upper Cap**: If `newEnd > today`, disable `Next` button or cap `newEnd` to `today`.
- **Rationale**: Keeps step size identical to user's selected date window.

### Decision 2: In-Memory Contacted Toggle State
- **Choice**: Maintain local React state `const [contactedCustomers, setContactedCustomers] = useState<Record<string, boolean>>({})`.
- **Rationale**: Prevents unnecessary Firestore database writes, adhering strictly to the CRITICAL Data Integrity & Safety guidelines while giving store managers immediate visual feedback during phone outreach.

### Decision 3: CSV Export
- **Choice**: Pure client-side CSV generation using `Blob` and HTML anchor download trigger (`URL.createObjectURL`).
- **Rationale**: Fast, lightweight, zero external library dependency, works offline in local dev and production.

## Risks / Trade-offs

- **[Risk] Fetching large date ranges during stepping** → *Mitigation*: Existing `fetchOrdersByDate` queries Firestore with date bounds. Preset durations (7d/30d/90d) restrict query size.
- **[Risk] Date parsing timezones** → *Mitigation*: Use standard `YYYY-MM-DD` (`en-CA` ISO date strings) consistently across inputs and state, matching existing pattern in `Reports.tsx`.
