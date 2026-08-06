## Context

See `proposal.md`. Currently, `RefillCalculatorWidget` in `src/pages/Expenses.tsx` uses single `tankCount` and `unitPrice` inputs. We need to upgrade it to support itemized quantities and unit prices per tank product defined in `src/config/business.config.ts`.

## Goals / Non-Goals

**Goals:**
- Provide a clean, compact itemized breakdown matrix in `RefillCalculatorWidget` for all 6 tank sizes.
- Store default & last-used supplier refill prices per product ID in `localStorage` (`deb_supplier_refill_prices`).
- Format detailed itemized breakdown string for the expense description.
- Include a "Reset Quantities" button to zero out quantities while preserving current unit prices.

**Non-Goals:**
- Modifying Firestore document schema for expenses (we keep expense structure intact and use the existing category `cogs`, subcategory `Supplier Refill Batch`, and description text field).
- Managing multi-supplier price catalogues or historical supplier price tracking in Firestore.

## Decisions

### Decision 1: Per-Product State Data Structure
- **Choice**: Use a map `Record<string, { qty: number; unitCost: number }>` initialized with product IDs from `BUSINESS_CONFIG.defaultProducts`.
- **Rationale**: Direct alignment with `BUSINESS_CONFIG.defaultProducts` IDs ensures standard ordering and complete product coverage.

### Decision 2: Local Storage Persistence for Refill Prices
- **Choice**: Key `deb_supplier_refill_prices` stores `{ [productId]: number }`.
- **Rationale**: Since supplier prices change frequently, keeping the most recently entered price for each tank size across page reloads minimizes manual typing while supporting fast price updates.

### Decision 3: Description Formatting
- **Choice**: Format as `Refilled {totalCount} tanks ({breakdownItems.join(', ')})`.
- **Rationale**: Human-readable, consistent, and provides full auditability in expense history reports without requiring database schema changes.

## Risks / Trade-offs

- [Risk] User inputs 0 or blank values in unit cost. → Mitigation: Default unit cost fallbacks based on standard product sizes (e.g., 11kg Roskas = 550, 2.7kg = 210) if no custom price exists in storage.
