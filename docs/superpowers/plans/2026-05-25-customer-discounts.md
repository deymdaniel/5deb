# Customer-Based Discounts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Store a default discount per unit (per tank) on each customer profile, pre-fill it during order entry, auto-save any changes when confirming orders, and replace the global price settings discount section with a list of discounted customers.

**Architecture:** Extend Firestore customer schema with a `defaultDiscount` field, update `CustomersContext` to manage customer discounts, replace the "Apply Discount" button in `OrderEntry` with a numerical input field that auto-saves on submission, and display/edit these customer discounts in `CustomerSearch` and `PriceSettings`.

**Tech Stack:** React 19, TypeScript, Tailwind CSS V4, Firebase Firestore.

---

## Proposed Changes

### Task 1: Update Customers Context
**Files:**
- Modify: [CustomersContext.tsx](file:///c:/Users/danie/Desktop/5deb/src/context/CustomersContext.tsx)

- [ ] **Step 1: Update type definition and context interface**
  Update `CustomerRecord` to include `defaultDiscount?: number`. Add `fetchDiscountedCustomers: () => Promise<CustomerRecord[]>` and update other function signatures in `CustomersContextType`:
  ```typescript
  export type CustomerRecord = {
    id: string
    name: string
    nameLowerCase?: string
    address: string
    phone: string
    isWholesale: boolean
    orderCount: number
    lastOrderISO: string
    branchIds: string[]
    defaultDiscount?: number
  }

  type CustomersContextType = {
    searchCustomerSuggestions: (searchQuery: string, branchId: string) => Promise<CustomerRecord[]>
    fetchCustomersPaginated: (pageSize: number, lastDoc: any | null, searchQuery?: string) => Promise<PaginatedCustomers>
    createCustomer: (name: string, address: string, phone: string, branchId: string, isWholesale?: boolean, defaultDiscount?: number) => Promise<void>
    upsertCustomer: (name: string, address: string, phone: string, branchId: string, defaultDiscount?: number) => Promise<void>
    updateCustomer: (id: string, updates: Partial<Pick<CustomerRecord, 'name' | 'address' | 'phone' | 'defaultDiscount'>>) => Promise<void>
    deleteCustomer: (id: string) => Promise<void>
    toggleWholesale: (id: string, isWholesale: boolean) => Promise<void>
    fetchWholesaleCustomers: () => Promise<CustomerRecord[]>
    fetchDiscountedCustomers: () => Promise<CustomerRecord[]>
  }
  ```

- [ ] **Step 2: Update context methods**
  Update `upsertCustomer`, `createCustomer`, and `updateCustomer` to handle `defaultDiscount`. Implement `fetchDiscountedCustomers` which queries Firestore for customers with `defaultDiscount > 0`:
  ```typescript
  const upsertCustomer = useCallback(async (name: string, address: string, phone: string, branchId: string, defaultDiscount?: number) => {
    if (!name.trim()) return
    const nameKey = name.trim().toLowerCase()
    
    const q = query(collection(db, 'customers'), where('nameLowerCase', '==', nameKey), limit(1))
    const snap = await getDocs(q)
    
    if (!snap.empty) {
      const existingDoc = snap.docs[0]
      const data = existingDoc.data()
      await updateDoc(existingDoc.ref, {
        address: address || data.address,
        phone: phone || data.phone,
        orderCount: (data.orderCount || 0) + 1,
        lastOrderISO: new Date().toISOString(),
        branchIds: arrayUnion(branchId),
        defaultDiscount: defaultDiscount !== undefined ? defaultDiscount : (data.defaultDiscount ?? 0)
      })
    } else {
      const id = crypto.randomUUID()
      const newCustomer: CustomerRecord = {
        id,
        name: name.trim(),
        nameLowerCase: nameKey,
        address: address.trim(),
        phone: phone.trim(),
        isWholesale: false,
        orderCount: 1,
        lastOrderISO: new Date().toISOString(),
        branchIds: [branchId],
        defaultDiscount: defaultDiscount ?? 0
      }
      await setDoc(doc(db, 'customers', id), newCustomer)
    }
  }, [])

  const createCustomer = useCallback(async (name: string, address: string, phone: string, branchId: string, isWholesale: boolean = false, defaultDiscount: number = 0) => {
    const id = crypto.randomUUID()
    const newCustomer: CustomerRecord = {
      id,
      name: name.trim(),
      nameLowerCase: name.trim().toLowerCase(),
      address: address.trim(),
      phone: phone.trim(),
      isWholesale,
      orderCount: 0,
      lastOrderISO: new Date().toISOString(),
      branchIds: [branchId],
      defaultDiscount
    }
    await setDoc(doc(db, 'customers', id), newCustomer)
  }, [])

  const updateCustomer = useCallback(async (id: string, updates: Partial<Pick<CustomerRecord, 'name' | 'address' | 'phone' | 'defaultDiscount'>>) => {
    const finalUpdates: any = { ...updates }
    if (updates.name) {
      finalUpdates.nameLowerCase = updates.name.trim().toLowerCase()
    }
    await updateDoc(doc(db, 'customers', id), finalUpdates)
  }, [])

  const fetchDiscountedCustomers = useCallback(async (): Promise<CustomerRecord[]> => {
    const q = query(
      collection(db, 'customers'),
      where('defaultDiscount', '>', 0)
    )
    const snap = await getDocs(q)
    const results: CustomerRecord[] = []
    snap.forEach(d => results.push({ id: d.id, ...d.data() } as CustomerRecord))
    return results
  }, [])
  ```

---

### Task 2: Refactor Order Entry Discount UI & Logic
**Files:**
- Modify: [OrderEntry.tsx](file:///c:/Users/danie/Desktop/5deb/src/pages/OrderEntry.tsx)

- [ ] **Step 1: Replace applyDiscount state with discountPerUnit**
  In `OrderEntry.tsx`, replace `applyDiscount` boolean state with `discountPerUnit` state (number). Remove the unused price import `getDiscountForBranch` and the prices context `discounts` if no longer used:
  ```typescript
  // Replace: const [applyDiscount, setApplyDiscount] = useState(false)
  const [discountPerUnit, setDiscountPerUnit] = useState<number>(0)
  ```

- [ ] **Step 2: Update customer selection prefill**
  When selecting a customer from the suggestions list, prefill `discountPerUnit` with the customer's `defaultDiscount` (or `0` if not set):
  ```typescript
  // In suggestions list map onClick:
  onClick={() => {
    setCustomerName(sug.name)
    setCustomerAddress(sug.address)
    if (sug.phone) setCustomerPhone(sug.phone)
    setSelectedCustomerObj(sug)
    setDiscountPerUnit(sug.defaultDiscount || 0)
    setShowSuggestions(false)
  }}
  ```
  Also reset `selectedCustomerObj` and `discountPerUnit` if the user manually edits the Customer Name input away from the selected customer:
  ```typescript
  onChange={(e) => {
    setCustomerName(e.target.value)
    setShowSuggestions(true)
    if (selectedCustomerObj && e.target.value !== selectedCustomerObj.name) {
      setSelectedCustomerObj(null)
      setDiscountPerUnit(0)
    }
  }}
  ```

- [ ] **Step 3: Update totals calculation**
  Calculate `discountTotal` as `discountPerUnit * totalQty` for retail customers (non-wholesale):
  ```typescript
  // Calculate totals
  const { subtotal, discountTotal, total } = useMemo(() => {
    let sub = 0
    let disc = 0
    for (const it of items) {
      const p = activeProducts.find((d) => d.id === it.productId)
      const unitPrice = activePrices[it.productId] ?? p?.basePrice ?? 0
      const lineSubtotal = unitPrice * it.qty
      sub += lineSubtotal
      if (!isWholesale && discountPerUnit > 0) {
        disc += discountPerUnit * it.qty
      }
    }
    return { subtotal: sub, discountTotal: disc, total: sub - disc }
  }, [items, activePrices, discountPerUnit, isWholesale, activeProducts])
  ```

- [ ] **Step 4: Update order saving logic**
  Snapshot the custom discount amount onto order items and pass `discountPerUnit` when upserting the customer. Save customer on pickup orders too if a custom name is typed:
  ```typescript
  const saveOrder = async () => {
    const normalizedItems = items
      .map((it) => {
        const p = activeProducts.find((d) => d.id === it.productId)
        const unitPrice = activePrices[it.productId] ?? p?.basePrice ?? 0
        if (!p || it.qty <= 0) return null
        const discPerUnitVal = !isWholesale ? discountPerUnit : 0
        return {
          productId: p.id,
          productName: p.name,
          qty: it.qty,
          unitPriceSnapshot: unitPrice,
          discountPerUnit: discPerUnitVal,
          lineTotal: (unitPrice - discPerUnitVal) * it.qty,
        }
      })
      .filter((it): it is NonNullable<typeof it> => it !== null)

    const finalCustomerName = (orderType === 'pickup' && !customerName.trim()) ? 'Walk-in' : customerName.trim()

    if (!finalCustomerName || (orderType === 'delivery' && !customerAddress.trim()) || normalizedItems.length === 0) {
      alert('Please fill customer details and at least one valid item.')
      return
    }

    try {
      const newOrderId = await createOrder({
        branchId: branch.id,
        branchName: branch.name,
        customerName: finalCustomerName,
        customerAddress: customerAddress.trim(),
        customerPhone: customerPhone.trim(),
        orderType,
        paymentType,
        isWholesale,
        notes: notes.trim(),
        handledBy: handledBy.trim(),
        items: normalizedItems,
        discountTotal,
        total,
      })

      setCustomerName('')
      setCustomerAddress('')
      setCustomerPhone('')
      setNotes('')
      setHandledBy('')
      setItems([{ productId: '11kg-roskas', qty: 1 }])
      setDiscountPerUnit(0)

      navigate(`/receipt/${newOrderId}`)
      
      // Auto-save discount for the customer record
      if (finalCustomerName.toLowerCase() !== 'walk-in') {
        await upsertCustomer(finalCustomerName, customerAddress.trim(), customerPhone.trim(), branch.id, discountPerUnit)
      }
    } catch (error: any) {
      console.error('Failed to create order:', error)
      alert(`Failed to save order: ${error.message || 'Unknown error'}.`)
    }
  }
  ```

- [ ] **Step 5: Replace Apply Discount button with input in sidebar**
  Replace the sidebar discount block in `OrderEntry.tsx` with:
  ```typescript
  {/* Discount per Unit Input — hidden for wholesale */}
  {!isWholesale && (
    <div>
      <h3 className="text-sm font-black text-slate-600 uppercase tracking-wider mb-3">Discount per Unit (₱)</h3>
      <div className="relative">
        <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-lg text-slate-500">₱</span>
        <input
          type="number"
          min="0"
          className="w-full pl-10 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
          placeholder="0"
          value={discountPerUnit || ''}
          onChange={(e) => {
            const val = Number(e.target.value)
            setDiscountPerUnit(isNaN(val) ? 0 : val)
          }}
        />
      </div>
    </div>
  )}
  ```

---

### Task 3: Update Customer Database UI
**Files:**
- Modify: [CustomerSearch.tsx](file:///c:/Users/danie/Desktop/5deb/src/pages/CustomerSearch.tsx)

- [ ] **Step 1: Update forms in CustomerSearch**
  Update state forms and input fields to support `defaultDiscount`.
  In `addForm`: `defaultDiscount: 0`.
  In `editForm`: `defaultDiscount: 0`.
  Update `startEdit` and `saveEdit` to map and save `defaultDiscount`.
  ```typescript
  const startEdit = (c: CustomerRecord) => {
    setEditingId(c.id)
    setEditForm({ name: c.name, address: c.address, phone: c.phone, defaultDiscount: c.defaultDiscount || 0 })
  }

  const saveEdit = async () => {
    if (!editingId || !editForm.name.trim()) return
    await updateCustomer(editingId, {
      name: editForm.name.trim(),
      address: editForm.address.trim(),
      phone: editForm.phone.trim(),
      defaultDiscount: Number(editForm.defaultDiscount) || 0
    })
    setEditingId(null)
    loadCustomers(pageHistory[currentPage])
  }
  ```

- [ ] **Step 2: Add defaultDiscount inputs to UI forms**
  Add numeric input fields for Default Discount in both the Add Customer modal and Edit Customer form.
  For the Edit form:
  ```typescript
  <div className="relative">
    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400">₱</span>
    <input
      type="number"
      min="0"
      className="w-full pl-8 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
      value={editForm.defaultDiscount || ''}
      onChange={(e) => setEditForm({ ...editForm, defaultDiscount: Number(e.target.value) || 0 })}
      placeholder="Default Discount per Tank (₱)"
    />
  </div>
  ```
  For the Add form:
  ```typescript
  <div className="relative">
    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400">₱</span>
    <input
      type="number"
      min="0"
      className="w-full pl-8 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
      value={addForm.defaultDiscount || ''}
      onChange={(e) => setAddForm({ ...addForm, defaultDiscount: Number(e.target.value) || 0 })}
      placeholder="Default Discount per Tank (₱) (Optional)"
    />
  </div>
  ```

- [ ] **Step 3: Show discount badge on customer card**
  If a customer has `defaultDiscount > 0`, render a beautiful green tag next to their name or details:
  ```typescript
  {c.defaultDiscount > 0 && (
    <span className="text-xs font-black text-emerald-700 bg-emerald-100 border border-emerald-200 px-3 py-1 rounded-full flex items-center gap-1 shadow-sm">
      <Tag size={12} /> ₱{c.defaultDiscount} OFF/UNIT
    </span>
  )}
  ```

---

### Task 4: Repurpose Price Settings Discounts Section
**Files:**
- Modify: [PriceSettings.tsx](file:///c:/Users/danie/Desktop/5deb/src/pages/PriceSettings.tsx)

- [ ] **Step 1: Load discounted customers list**
  In `PriceSettings.tsx`, fetch customers who have discounts. Destructure `updateCustomer` from `useCustomers()` hook:
  ```typescript
  const { updateCustomer, fetchDiscountedCustomers } = useCustomers()
  const [discountedCustomers, setDiscountedCustomers] = useState<CustomerRecord[]>([])

  const loadDiscounted = useCallback(() => {
    fetchDiscountedCustomers().then(setDiscountedCustomers)
  }, [fetchDiscountedCustomers])

  useEffect(() => {
    loadDiscounted()
  }, [loadDiscounted])
  ```

- [ ] **Step 2: Rewrite the Discounts section content**
  Replace the global branch-product discount input fields with a scrollable list of customers with discounts. Display a `PriceInput` next to each name so they can adjust the discount right on the prices page.
