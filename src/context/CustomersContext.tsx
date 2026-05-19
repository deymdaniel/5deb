import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react'
import { collection, onSnapshot, doc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore'
import { db } from '../lib/firebase'

export type CustomerRecord = {
  id: string
  name: string
  address: string
  phone: string
  isWholesale: boolean
  orderCount: number
  lastOrderISO: string
}

type CustomersContextType = {
  customers: CustomerRecord[]
  searchCustomers: (query: string) => CustomerRecord[]
  createCustomer: (name: string, address: string, phone: string, isWholesale?: boolean) => Promise<void>
  upsertCustomer: (name: string, address: string, phone: string) => Promise<void>
  updateCustomer: (id: string, updates: Partial<Pick<CustomerRecord, 'name' | 'address' | 'phone'>>) => Promise<void>
  deleteCustomer: (id: string) => Promise<void>
  toggleWholesale: (id: string, isWholesale: boolean) => Promise<void>
  getCustomerByName: (name: string) => CustomerRecord | undefined
}

const CustomersContext = createContext<CustomersContextType | undefined>(undefined)

export const CustomersProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [customers, setCustomers] = useState<CustomerRecord[]>([])

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'customers'), (snapshot) => {
      const fetched: CustomerRecord[] = []
      snapshot.forEach((doc) => {
        const data = doc.data()
        fetched.push({
          id: doc.id,
          name: data.name || '',
          address: data.address || '',
          phone: data.phone || '',
          isWholesale: data.isWholesale || false,
          orderCount: data.orderCount || 0,
          lastOrderISO: data.lastOrderISO || '',
        })
      })
      // Sort by most recent order first
      fetched.sort((a, b) => new Date(b.lastOrderISO).getTime() - new Date(a.lastOrderISO).getTime())
      setCustomers(fetched)
    })
    return () => unsubscribe()
  }, [])

  const searchCustomers = useCallback((query: string): CustomerRecord[] => {
    const q = query.trim().toLowerCase()
    if (!q) return customers
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
    )
  }, [customers])

  const getCustomerByName = useCallback((name: string): CustomerRecord | undefined => {
    const nameKey = name.trim().toLowerCase()
    return customers.find((c) => c.name.trim().toLowerCase() === nameKey)
  }, [customers])

  // Create or update a customer when an order is placed
  const upsertCustomer = useCallback(async (name: string, address: string, phone: string) => {
    if (!name.trim()) return
    const nameKey = name.trim().toLowerCase()
    const existing = customers.find((c) => c.name.trim().toLowerCase() === nameKey)

    if (existing) {
      await updateDoc(doc(db, 'customers', existing.id), {
        address: address || existing.address,
        phone: phone || existing.phone,
        orderCount: existing.orderCount + 1,
        lastOrderISO: new Date().toISOString(),
      })
    } else {
      const id = crypto.randomUUID()
      const newCustomer: CustomerRecord = {
        id,
        name: name.trim(),
        address: address.trim(),
        phone: phone.trim(),
        isWholesale: false,
        orderCount: 1,
        lastOrderISO: new Date().toISOString(),
      }
      await setDoc(doc(db, 'customers', id), newCustomer)
    }
  }, [customers])

  const updateCustomer = useCallback(async (id: string, updates: Partial<Pick<CustomerRecord, 'name' | 'address' | 'phone'>>) => {
    await updateDoc(doc(db, 'customers', id), updates)
  }, [])

  const toggleWholesale = useCallback(async (id: string, isWholesale: boolean) => {
    await updateDoc(doc(db, 'customers', id), { isWholesale })
  }, [])

  const createCustomer = useCallback(async (name: string, address: string, phone: string, isWholesale: boolean = false) => {
    const id = crypto.randomUUID()
    const newCustomer: CustomerRecord = {
      id,
      name: name.trim(),
      address: address.trim(),
      phone: phone.trim(),
      isWholesale,
      orderCount: 0,
      lastOrderISO: new Date().toISOString(),
    }
    await setDoc(doc(db, 'customers', id), newCustomer)
  }, [])

  const deleteCustomer = useCallback(async (id: string) => {
    await deleteDoc(doc(db, 'customers', id))
  }, [])

  const value = useMemo(() => ({
    customers,
    searchCustomers,
    createCustomer,
    upsertCustomer,
    updateCustomer,
    deleteCustomer,
    toggleWholesale,
    getCustomerByName,
  }), [customers, searchCustomers, createCustomer, upsertCustomer, updateCustomer, deleteCustomer, toggleWholesale, getCustomerByName])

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
