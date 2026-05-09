import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react'
import { doc, onSnapshot, setDoc } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { DEFAULT_PRICES, type BranchPrices } from '../lib/prices'

type PricesContextType = {
  prices: Record<string, BranchPrices>
  updatePrice: (branchId: string, productId: string, newPrice: number) => void
}

const PricesContext = createContext<PricesContextType | undefined>(undefined)

export const PricesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [prices, setPrices] = useState<Record<string, BranchPrices>>(DEFAULT_PRICES)

  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, 'settings', 'prices'), (snap) => {
      if (snap.exists()) {
        const data = snap.data() as Record<string, BranchPrices>
        // Merge with defaults so new products/branches always have prices
        const merged = { ...DEFAULT_PRICES }
        for (const branchId of Object.keys(data)) {
          merged[branchId] = { ...(merged[branchId] || {}), ...data[branchId] }
        }
        setPrices(merged)
      }
    })
    return () => unsubscribe()
  }, [])

  const updatePrice = useCallback((branchId: string, productId: string, newPrice: number) => {
    setPrices(prev => {
      const next = { ...prev }
      if (!next[branchId]) next[branchId] = {}
      next[branchId] = { ...next[branchId], [productId]: newPrice }
      // Persist to Firestore (fire-and-forget)
      setDoc(doc(db, 'settings', 'prices'), next, { merge: true })
      return next
    })
  }, [])

  const value = useMemo(() => ({ prices, updatePrice }), [prices, updatePrice])

  return (
    <PricesContext.Provider value={value}>
      {children}
    </PricesContext.Provider>
  )
}

export const usePrices = () => {
  const ctx = useContext(PricesContext)
  if (!ctx) throw new Error('usePrices must be used within PricesProvider')
  return ctx
}
