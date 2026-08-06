## 1. Data Models & Security Setup

- [x] 1.1 Define TypeScript types for `Expense` and `Remittance` documents in `src/types/expenses.ts`.
- [x] 1.2 Update RBAC definitions in `src/lib/rbac.ts` to add `expenses: ['admin']`.
- [x] 1.3 Update `firestore.rules` to secure `expenses` and `remittances` collections for `admin` role only.

## 2. Context & State Management

- [x] 2.1 Create `ExpensesContext.tsx` to handle CRUD operations and Firestore real-time listeners for `expenses` and `remittances`.
- [x] 2.2 Add `ExpensesProvider` to `App.tsx`.

## 3. UI & Page Implementation

- [x] 3.1 Create `src/pages/Expenses.tsx` with responsive layout (mobile tabs + desktop side-by-side grids).
- [x] 3.2 Add protected route `/expenses` in `src/App.tsx` wrapped in `<ProtectedRoute page="expenses">`.
- [x] 3.3 Add `Expenses` navigation entry in `src/components/Layout.tsx` for `admin` role.

## 4. Features & Reporting Views

- [x] 4.1 Implement expense entry modal/drawer with category selection (Branch Operations, Personal Drawings, Supplier Refill COGS, Fixed Costs).
- [x] 4.2 Build Daily Remittance Reconciliation card comparing Gross Sales vs Logged Expenses vs Net Cash.
- [x] 4.3 Build Net Profit P&L breakdown and category distribution overview.
- [x] 4.4 Build Refill Batch COGS quick calculator (Empty Tank count × Unit Refill price).

## 5. Verification & Testing

- [x] 5.1 Test RBAC: Verify staff users are blocked from `/expenses` and admin users can access.
- [x] 5.2 Test mobile responsiveness and daily remittance calculations on staging environment.
