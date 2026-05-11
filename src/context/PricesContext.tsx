import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react'
import { doc, onSnapshot, setDoc } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { DEFAULT_PRICES, DEFAULT_WHOLESALE_PRICES, DEFAULT_DISCOUNTS, type BranchPrices } from '../lib/prices'

type PricesContextType = {
  prices: Record<string, BranchPrices>
  wholesalePrices: BranchPrices
  discounts: Record<string, number>
  updatePrice: (branchId: string, productId: string, newPrice: number) => void
  updateWholesalePrice: (productId: string, newPrice: number) => void
  updateDiscount: (productId: string, amount: number) => void
}

const PricesContext = createContext<PricesContextType | undefined>(undefined)

export const PricesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [prices, setPrices] = useState<Record<string, BranchPrices>>(DEFAULT_PRICES)
  const [wholesalePrices, setWholesalePrices] = useState<BranchPrices>(DEFAULT_WHOLESALE_PRICES)
  const [discounts, setDiscounts] = useState<Record<string, number>>(DEFAULT_DISCOUNTS)

  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, 'settings', 'prices'), (snap) => {
      if (snap.exists()) {
        const data = snap.data()
        
        // Standard prices
        if (data.standard) {
          const merged = { ...DEFAULT_PRICES }
          for (const branchId of Object.keys(data.standard)) {
            merged[branchId] = { ...(merged[branchId] || {}), ...data.standard[branchId] }
          }
          setPrices(merged)
        }

        // Wholesale prices
        if (data.wholesale) {
          setWholesalePrices({ ...DEFAULT_WHOLESALE_PRICES, ...data.wholesale })
        }

        // Discounts
        if (data.discounts) {
          setDiscounts({ ...DEFAULT_DISCOUNTS, ...data.discounts })
        }
      }
    })
    return () => unsubscribe()
  }, [])

  const saveToFirestore = useCallback((updates: Record<string, any>) => {
    setDoc(doc(db, 'settings', 'prices'), updates, { merge: true })
  }, [])

  const updatePrice = useCallback((branchId: string, productId: string, newPrice: number) => {
    setPrices(prev => {
      const next = { ...prev }
      if (!next[branchId]) next[branchId] = {}
      next[branchId] = { ...next[branchId], [productId]: newPrice }
      saveToFirestore({ standard: next })
      return next
    })
  }, [saveToFirestore])

  const updateWholesalePrice = useCallback((productId: string, newPrice: number) => {
    setWholesalePrices(prev => {
      const next = { ...prev, [productId]: newPrice }
      saveToFirestore({ wholesale: next })
      return next
    })
  }, [saveToFirestore])

  const updateDiscount = useCallback((productId: string, amount: number) => {
    setDiscounts(prev => {
      const next = { ...prev, [productId]: amount }
      saveToFirestore({ discounts: next })
      return next
    })
  }, [saveToFirestore])

  const value = useMemo(() => ({
    prices,
    wholesalePrices,
    discounts,
    updatePrice,
    updateWholesalePrice,
    updateDiscount,
  }), [prices, wholesalePrices, discounts, updatePrice, updateWholesalePrice, updateDiscount])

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
