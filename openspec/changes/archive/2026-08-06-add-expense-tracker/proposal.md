## Why

The 5deb system currently tracks sales revenue across 3 operational branches, reaching ~₱2 Million pesos per month in gross turnover. However, without expense tracking, financial visibility is severely obscured:
- High gross revenue creates a false illusion of profitability while actual net cash flow is squeezed by daily branch costs, hauling expenses, personal/family drawings (e.g. online COD packages), supplier refilling costs (COGS), and loan repayments.
- The owner (Mom) currently manually reconciles daily branch expenses in paper logbooks, leading to confusion when daily cash remittances do not match gross revenue.

Adding an **Admin-Only Expense Tracking & Net Profit Dashboard** provides full transparency into daily operational costs, supplier refilling COGS, personal family drawings, and monthly recurring liabilities across all 3 branches.

## What Changes

- **Admin-Only Access**: Lock financial reports and expense features strictly to users with the `admin` role. Staff members are blocked via RBAC (`lib/rbac.ts` and `ProtectedRoute.tsx`).
- **Daily Branch Expenses & Remittance Entry**: Enable daily recording of branch expenses (fuel, driver meals, tape/supplies) with automated deduction from expected daily cash remittances.
- **Categorized Expense Ledger**: Support 4 main expense categories:
  1. 🚚 Branch Operations (Fuel, Repairs, Meals, Supplies)
  2. 📦 Personal / Family Drawings (Online COD packages, household bills)
  3. 🏭 Supplier Refilling COGS (Empty Tank Count × Refill Unit Price)
  4. 🏢 Monthly Fixed & Liabilities (Store Rents, Utilities, Salaries, Loan Amortizations)
- **Responsive Financial Dashboard**: Provide desktop and mobile-friendly layouts for real-time visibility into Gross Revenue, Expense Breakdown, Net Cash on Hand, and Net Profit Margin.

## Capabilities

### New Capabilities
- `expense-tracking`: Expense logging, daily remittance cash reconciliation, categorization (Operations, Personal Drawings, COGS, Fixed Costs), and RBAC admin-only restriction.
- `financial-reports`: Multi-branch profit & loss overview, net cash flow dashboard, and expense distribution analytics for mobile & desktop.

### Modified Capabilities
*(None - No requirement changes to existing specs)*

## Impact

- **Frontend**: New `src/pages/Expenses.tsx` (Admin-only page), new navigation item in `src/components/Layout.tsx`, route registration in `src/App.tsx`, RBAC route guard update in `src/lib/rbac.ts`.
- **Database (Firestore)**: New `expenses` collection and `remittances` collection in Firestore.
- **State/Context**: New `ExpensesContext` or expense hook for managing real-time expense data and daily remittance reconciliation.
- **Security**: Upgraded Security Rules (`firestore.rules`) to ensure `expenses` and `remittances` collections are only readable and writable by `admin` role.
