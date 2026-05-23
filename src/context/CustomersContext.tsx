import React, { createContext, useContext, useMemo, useCallback } from 'react'
import { collection, doc, setDoc, updateDoc, deleteDoc, getDocs, query, where, limit, orderBy, startAfter, arrayUnion } from 'firebase/firestore'
import { db } from '../lib/firebase'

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
}

export type PaginatedCustomers = {
  data: CustomerRecord[]
  lastDoc: any | null
  hasMore: boolean
}

type CustomersContextType = {
  searchCustomerSuggestions: (searchQuery: string, branchId: string) => Promise<CustomerRecord[]>
  fetchCustomersPaginated: (pageSize: number, lastDoc: any | null, searchQuery?: string) => Promise<PaginatedCustomers>
  createCustomer: (name: string, address: string, phone: string, branchId: string, isWholesale?: boolean) => Promise<void>
  upsertCustomer: (name: string, address: string, phone: string, branchId: string) => Promise<void>
  updateCustomer: (id: string, updates: Partial<Pick<CustomerRecord, 'name' | 'address' | 'phone'>>) => Promise<void>
  deleteCustomer: (id: string) => Promise<void>
  toggleWholesale: (id: string, isWholesale: boolean) => Promise<void>
  migrateCustomersToBahay: () => Promise<void>
  fetchWholesaleCustomers: () => Promise<CustomerRecord[]>
}

const CustomersContext = createContext<CustomersContextType | undefined>(undefined)

export const CustomersProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {

  const searchCustomerSuggestions = useCallback(async (searchQuery: string, branchId: string): Promise<CustomerRecord[]> => {
    const q = searchQuery.trim().toLowerCase()
    if (q.length < 2) return []

    const endQuery = q + '\uf8ff'
    
    const dbQuery = query(
      collection(db, 'customers'),
      where('nameLowerCase', '>=', q),
      where('nameLowerCase', '<=', endQuery),
      limit(10)
    )
    
    const snap = await getDocs(dbQuery)
    const results: CustomerRecord[] = []
    
    snap.forEach(d => {
      const data = d.data() as any
      const branches = data.branchIds || []
      // Only suggest if branch matches or it's a legacy customer
      if (branches.length === 0 || branches.includes(branchId)) {
        results.push({ id: d.id, ...data } as CustomerRecord)
      }
    })
    
    return results
  }, [])

  const fetchCustomersPaginated = useCallback(async (pageSize: number, lastDocSnap: any | null, searchQuery: string = ''): Promise<PaginatedCustomers> => {
    let qConstraints: any[] = []
    
    if (searchQuery.trim()) {
      const sq = searchQuery.trim().toLowerCase()
      // Try nameLowerCase first (post-migration), fall back to fetching all if no results
      qConstraints.push(where('nameLowerCase', '>=', sq))
      qConstraints.push(where('nameLowerCase', '<=', sq + '\uf8ff'))
      qConstraints.push(orderBy('nameLowerCase', 'asc'))
    } else {
      qConstraints.push(orderBy('name', 'asc'))
    }
    
    if (lastDocSnap) {
      qConstraints.push(startAfter(lastDocSnap))
    }
    
    qConstraints.push(limit(pageSize))
    
    let snap = await getDocs(query(collection(db, 'customers'), ...qConstraints))
    
    // If searching returned no results, try a client-side filter as fallback
    // (handles pre-migration data that lacks nameLowerCase)
    if (snap.empty && searchQuery.trim()) {
      const fallbackSnap = await getDocs(query(collection(db, 'customers'), orderBy('name', 'asc')))
      const sq = searchQuery.trim().toLowerCase()
      const filtered: CustomerRecord[] = []
      fallbackSnap.forEach(d => {
        const data = d.data()
        if ((data.name || '').toLowerCase().includes(sq)) {
          filtered.push({ id: d.id, ...data } as CustomerRecord)
        }
      })
      return {
        data: filtered.slice(0, pageSize),
        lastDoc: null,
        hasMore: false
      }
    }
    
    const results: CustomerRecord[] = []
    snap.forEach(d => results.push({ id: d.id, ...d.data() } as CustomerRecord))
    
    return {
      data: results,
      lastDoc: snap.docs[snap.docs.length - 1] || null,
      hasMore: snap.docs.length === pageSize
    }
  }, [])

  const upsertCustomer = useCallback(async (name: string, address: string, phone: string, branchId: string) => {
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
        branchIds: arrayUnion(branchId)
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
        branchIds: [branchId]
      }
      await setDoc(doc(db, 'customers', id), newCustomer)
    }
  }, [])

  const createCustomer = useCallback(async (name: string, address: string, phone: string, branchId: string, isWholesale: boolean = false) => {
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
      branchIds: [branchId]
    }
    await setDoc(doc(db, 'customers', id), newCustomer)
  }, [])

  const updateCustomer = useCallback(async (id: string, updates: Partial<Pick<CustomerRecord, 'name' | 'address' | 'phone'>>) => {
    const finalUpdates: any = { ...updates }
    if (updates.name) {
      finalUpdates.nameLowerCase = updates.name.trim().toLowerCase()
    }
    await updateDoc(doc(db, 'customers', id), finalUpdates)
  }, [])

  const toggleWholesale = useCallback(async (id: string, isWholesale: boolean) => {
    await updateDoc(doc(db, 'customers', id), { isWholesale })
  }, [])

  const deleteCustomer = useCallback(async (id: string) => {
    await deleteDoc(doc(db, 'customers', id))
  }, [])

  const migrateCustomersToBahay = useCallback(async () => {
    const snap = await getDocs(collection(db, 'customers'))
    const promises: Promise<void>[] = []
    snap.forEach((d) => {
      const data = d.data()
      promises.push(updateDoc(d.ref, {
        branchIds: ['bahay'],
        nameLowerCase: (data.name || '').toLowerCase()
      }))
    })
    await Promise.all(promises)
    console.log(`Migrated ${promises.length} customers to bahay`)
  }, [])

  const fetchWholesaleCustomers = useCallback(async (): Promise<CustomerRecord[]> => {
    const q = query(
      collection(db, 'customers'),
      where('isWholesale', '==', true)
    )
    const snap = await getDocs(q)
    const results: CustomerRecord[] = []
    snap.forEach(d => results.push({ id: d.id, ...d.data() } as CustomerRecord))
    return results
  }, [])

  const value = useMemo(() => ({
    searchCustomerSuggestions,
    fetchCustomersPaginated,
    createCustomer,
    upsertCustomer,
    updateCustomer,
    deleteCustomer,
    toggleWholesale,
    migrateCustomersToBahay,
    fetchWholesaleCustomers,
  }), [searchCustomerSuggestions, fetchCustomersPaginated, createCustomer, upsertCustomer, updateCustomer, deleteCustomer, toggleWholesale, migrateCustomersToBahay, fetchWholesaleCustomers])

  return (
    <CustomersContext.Provider value={value}>
      {children}
    </CustomersContext.Provider>
  )
}

export const useCustomers = () => {
  const ctx = useContext(CustomersContext)
  if (!ctx) throw new Error('useCustomers must be used within CustomersProvider')
  return ctx
}
