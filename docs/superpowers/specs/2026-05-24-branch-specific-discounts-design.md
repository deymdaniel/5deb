# Branch-Specific Discounts Design

Introduce branch-specific default discounts to support different discount structures across stores (e.g., ₱50 in Pasig Line and ₱40 in Bahay).

## User Review Required

> [!IMPORTANT]
> Database backward compatibility is preserved. Global discounts in Firestore will automatically migrate to branch-specific structures on startup. Existing orders are unaffected because they store static snapshots of unit prices, applied discount amounts, and totals.

## Proposed Changes

### Core Logic & State Management

#### [MODIFY] [prices.ts](file:///c:/Users/danie/Desktop/5deb/src/lib/prices.ts)
- Update `DEFAULT_DISCOUNTS` to be nested: `Record<string, Record<string, number>>` mapping `branchId -> productId -> discount`.
- Add `getDiscountForBranch(branchId: string, productId: string, liveDiscounts?: Record<string, Record<string, number>>): number` helper function.

#### [MODIFY] [PricesContext.tsx](file:///c:/Users/danie/Desktop/5deb/src/context/PricesContext.tsx)
- Change `discounts` state signature to `Record<string, Record<string, number>>`.
- Update Firestore listener to support backward compatibility:
  - Check if properties inside `data.discounts` are branch IDs (e.g. `'bahay'`, `'pasig-line'`).
  - If so, load the nested object.
  - If not (old global format), map the global values as the default for all active branches.
- Update `updateDiscount` function to take `branchId`, updating firestore with path `discounts.${branchId}.${productId}` (or replacing the branch sub-object).

### User Interface Changes

#### [MODIFY] [PriceSettings.tsx](file:///c:/Users/danie/Desktop/5deb/src/pages/PriceSettings.tsx)
- Reorganize the **Discounts** section.
- Display branch accordions matching the **Standard Prices** layout.
- For each branch, show the active products and a `PriceInput` to modify the branch-specific discount value.

#### [MODIFY] [OrderEntry.tsx](file:///c:/Users/danie/Desktop/5deb/src/pages/OrderEntry.tsx)
- Update totals calculation and order save snapshot logic to retrieve discounts using the selected branch: `discounts[branch.id]?.[productId] || 0` instead of global `discounts[productId] || 0`.

## Verification Plan

### Automated Tests
- Run `npm run build` to verify type checking passes.
- Run `npm run lint` to verify ESLint passes.

### Manual Verification
- Launch local development server (`npm run dev`) and emulator.
- Open **Price Settings**, expand **Discounts** for Bahay and Pasig Line, set different values (e.g., ₱40 for Bahay, ₱50 for Pasig Line).
- Open **New Order** for Bahay branch, add item, toggle discount, verify ₱40 discount.
- Switch branch to Pasig Line, toggle discount, verify ₱50 discount.
- Save orders and verify Firestore structure and receipt outputs.
