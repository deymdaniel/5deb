## Context

The 5deb system is built with React 19, TypeScript, Vite, Tailwind CSS V4, and Firebase Firestore/Auth.
Currently, orders and sales are recorded in Firestore under `orders`. There is no schema for tracking expenses or daily cash remittances.
Access control is managed via `src/lib/rbac.ts` and `src/components/ProtectedRoute.tsx`.

## Goals / Non-Goals

**Goals:**
- Add Firestore collections (`expenses`, `remittances`) for non-destructive data persistence.
- Enforce strict RBAC (`admin`-only access for `/expenses`).
- Provide touch-friendly mobile drawer & desktop tabular views for logging expenses and reconciling remittances.
- Provide clear P&L breakdown distinguishing Business Operating Costs from Personal/Family Drawings and Supplier COGS.

**Non-Goals:**
- Automated bank API integration.
- Automated OCR receipt scanning (manual photo attachment/note is sufficient for v1).

## Decisions

### Decision 1: Firestore Data Schema
We will create two new Firestore collections:
1. `expenses`:
   - `id`: string
   - `branchId`: string ('bahay' | 'pasig-line' | 'project-4')
   - `amount`: number
   - `category`: 'operations' | 'personal' | 'cogs' | 'fixed'
   - `subcategory`: string ('fuel', 'meals', 'shopee', 'refill', 'rent', 'electricity', 'debt', etc.)
   - `description`: string
   - `paymentMethod`: 'cash_register' | 'gcash' | 'owner_pocket'
   - `date`: string (ISO YYYY-MM-DD)
   - `createdBy`: string (user uid)
   - `createdAt`: string (ISO)
2. `remittances`:
   - `id`: string
   - `branchId`: string
   - `date`: string (ISO YYYY-MM-DD)
   - `grossSales`: number
   - `totalExpenses`: number
   - `expectedNetCash`: number
   - `actualCashRemitted`: number
   - `status`: 'pending' | 'approved'
   - `notes`: string

*Rationale*: Keeping `expenses` as independent documents allows granular filtering per branch, date range, and category.

### Decision 2: RBAC Policy
In `src/lib/rbac.ts`, update `canAccess` function:
```typescript
expenses: ['admin']
```
Ensure sidebar in `src/components/Layout.tsx` filters out the `Expenses` navigation item if `user.role !== 'admin'`.

### Decision 3: UI Architecture
Create `src/pages/Expenses.tsx` using Tailwind CSS V4 responsive design.
- Mobile (<768px): Sticky header with branch selector, pill stats (Gross, Exp, Net), Tabbed views (Daily Remittances | Expenses Log | Monthly Bills | Net Profit), and floating action button for quick modal/drawer.
- Desktop (>=768px): Grid layout with side-by-side branch comparison table and visual expense breakdown charts.

## Risks / Trade-offs

- **[Risk]** Staff or admin missing daily expense entries leading to temporary cash drawer mismatch.
  - *Mitigation*: Daily Remittance view alerts the user if actual cash remitted differs from expected net cash (Gross - Logged Expenses).
- **[Risk]** Data integrity safety (AGENTS.md rule).
  - *Mitigation*: Soft deletes only (`isDeleted: true`). New collections `expenses` and `remittances` are non-destructive and backwards compatible with existing `orders` and `customers`.
