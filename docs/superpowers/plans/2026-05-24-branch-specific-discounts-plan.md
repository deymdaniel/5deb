# Branch-Specific Discounts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Modify discounts to be branch-specific instead of global per product, allowing Pasig Line branch to have ₱50 discounts while Bahay has ₱40.

**Architecture:** Change the `discounts` shape in settings and `PricesContext` to map `branchId -> productId -> discount`. Add backward-compatibility parsing for old global discounts, and update the UI in settings and order entry to handle branch-specific defaults.

**Tech Stack:** React, TypeScript, Firestore, Tailwind CSS

---

### Task 1: Update Core Types and Helpers

**Files:**
- Modify: [prices.ts](file:///c:/Users/danie/Desktop/5deb/src/lib/prices.ts)

- [ ] **Step 1: Modify types, DEFAULT_DISCOUNTS, and add helper**
  Change the type of `DEFAULT_DISCOUNTS` to be nested by `branchId`. Show the new implementations:

  ```typescript
  // Update DEFAULT_DISCOUNTS inside src/lib/prices.ts
  const buildDefaultDiscounts = (): Record<string, Record<string, number>> => {
    const discounts: Record<string, Record<string, number>> = {}
    BRANCHES.forEach(b => {
      discounts[b.id] = {}
      DEFAULT_PRODUCTS.forEach(p => {
        discounts[b.id][p.id] = 0
      })
    })
    return discounts
  }

  export const DEFAULT_DISCOUNTS = buildDefaultDiscounts()

  export const getDiscountForBranch = (
    branchId: string,
    productId: string,
    liveDiscounts?: Record<string, Record<string, number>>
  ): number => {
    if (liveDiscounts && liveDiscounts[branchId] && typeof liveDiscounts[branchId][productId] === 'number') {
      return liveDiscounts[branchId][productId]
    }
    return DEFAULT_DISCOUNTS[branchId]?.[productId] ?? 0
  }
  ```

- [ ] **Step 2: Commit core prices update**
  ```bash
  git add src/lib/prices.ts
  git commit -m "feat(prices): make default discounts branch-specific"
  ```

---

### Task 2: Modify Prices Context with Backward Compatibility

**Files:**
- Modify: [PricesContext.tsx](file:///c:/Users/danie/Desktop/5deb/src/context/PricesContext.tsx)

- [ ] **Step 1: Update PricesContextType and state**
  Change type of `discounts` to `Record<string, Record<string, number>>` and `updateDiscount` signature:
  ```typescript
  type PricesContextType = {
    ...
    discounts: Record<string, Record<string, number>>
    ...
    updateDiscount: (branchId: string, productId: string, amount: number) => void
    ...
  }
  ```

- [ ] **Step 2: Update Firestore subscription with migration logic**
  Add backward-compatibility parsing inside the `onSnapshot` listener to parse the old global structure if it exists:
  ```typescript
  // Inside useEffect of PricesProvider:
  if (data.discounts) {
    const firstKey = Object.keys(data.discounts)[0]
    const isBranchSpecific = firstKey && ['bahay', 'pasig-line', 'project-4'].includes(firstKey)
    
    if (isBranchSpecific) {
      const merged = { ...DEFAULT_DISCOUNTS }
      for (const branchId of Object.keys(data.discounts)) {
        merged[branchId] = { ...(merged[branchId] || {}), ...data.discounts[branchId] }
      }
      setDiscounts(merged)
    } else {
      // Map old global format to each active branch
      const merged = { ...DEFAULT_DISCOUNTS }
      for (const branchId of Object.keys(merged)) {
        for (const productId of Object.keys(data.discounts)) {
          merged[branchId][productId] = data.discounts[productId]
        }
      }
      setDiscounts(merged)
    }
  }
  ```

- [ ] **Step 3: Update updateDiscount implementation**
  Modify `updateDiscount` to accept `branchId`:
  ```typescript
  const updateDiscount = useCallback((branchId: string, productId: string, amount: number) => {
    setDiscounts(prev => {
      const next = { ...prev }
      if (!next[branchId]) next[branchId] = {}
      next[branchId] = { ...next[branchId], [productId]: amount }
      saveToFirestore({ discounts: next })
      return next
    })
  }, [saveToFirestore])
  ```

- [ ] **Step 4: Commit context updates**
  ```bash
  git add src/context/PricesContext.tsx
  git commit -m "feat(context): support branch-specific discounts with migration fallback"
  ```

---

### Task 3: Reorganize Price Settings UI

**Files:**
- Modify: [PriceSettings.tsx](file:///c:/Users/danie/Desktop/5deb/src/pages/PriceSettings.tsx)

- [ ] **Step 1: Group discount inputs by branch**
  Modify the `discounts` accordion content in `PriceSettings.tsx` to map over `BRANCHES` and display fields for each branch:
  ```typescript
  {openSections.has('discounts') && (
    <div className="mt-2 bg-white rounded-2xl shadow-sm border border-emerald-200 p-6 space-y-6">
      <p className="text-base text-slate-500 font-bold">
        Set the peso discount per tank for each store. Staff can toggle this on/off per order. Does not apply to wholesale customers.
      </p>
      {BRANCHES.map((branch) => (
        <div key={branch.id} className="space-y-3">
          <h4 className="text-base font-black text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-2">
            <span className={`w-3 h-3 rounded-full ${branch.color} inline-block`}></span>
            {branch.name} Branch Defaults
          </h4>
          <div className="space-y-1 pl-4">
            {activeProducts.map((prod) => (
              <div key={prod.id} className="flex items-center justify-between gap-4 py-3 border-b border-slate-50 last:border-0">
                <span className="text-base font-bold text-slate-800 min-w-0">{prod.name}</span>
                <PriceInput
                  value={discounts[branch.id]?.[prod.id] || 0}
                  onSave={(v) => updateDiscount(branch.id, prod.id, v)}
                  prefix="-₱"
                  accentClass="text-emerald-600"
                  bgClass="bg-emerald-50/50"
                />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )}
  ```

- [ ] **Step 2: Commit settings UI changes**
  ```bash
  git add src/pages/PriceSettings.tsx
  git commit -m "feat(settings): group discounts UI by branch"
  ```

---

### Task 4: Update Order Entry Calculation

**Files:**
- Modify: [OrderEntry.tsx](file:///c:/Users/danie/Desktop/5deb/src/pages/OrderEntry.tsx)

- [ ] **Step 1: Import getDiscountForBranch**
  Import the discount helper:
  ```typescript
  import { getDiscountForBranch } from '../lib/prices'
  ```

- [ ] **Step 2: Update OrderEntry calculations to resolve branch-specific discounts**
  Update the calculation block in `OrderEntry.tsx` to read the branch discount:
  ```typescript
  // Line 73:
  const d = getDiscountForBranch(branch.id, it.productId, discounts) * it.qty
  ```
  ```typescript
  // Line 86:
  const discountPerUnit = (applyDiscount && !isWholesale) ? getDiscountForBranch(branch.id, it.productId, discounts) : 0
  ```
  ```typescript
  // Line 283:
  const discAmt = (applyDiscount && !isWholesale) ? getDiscountForBranch(branch.id, it.productId, discounts) : 0
  ```

- [ ] **Step 3: Commit order entry changes**
  ```bash
  git add src/pages/OrderEntry.tsx
  git commit -m "feat(order): apply branch-specific discount during order entry"
  ```

---

### Task 5: Verify Implementation

- [ ] **Step 1: Build project and run linter**
  Run build command to verify type safety:
  `npm run build`
  Run lint command:
  `npm run lint`

- [ ] **Step 2: Verify UI and database updates**
  Open the app and configure a ₱40 discount for Bahay and a ₱50 discount for Pasig Line under settings. Verify in Firebase database that `/settings/prices` structure matches:
  ```json
  "discounts": {
    "bahay": { "11kg-roskas": 40 },
    "pasig-line": { "11kg-roskas": 50 }
  }
  ```
  Create mock orders for both branches and confirm the applied discounts are correct.
