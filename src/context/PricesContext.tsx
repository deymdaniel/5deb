import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react'
import { doc, onSnapshot, setDoc } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { DEFAULT_PRICES, DEFAULT_WHOLESALE_PRICES, DEFAULT_DISCOUNTS, DEFAULT_PRODUCTS, type BranchPrices, type Product } from '../lib/prices'
import { useAuth } from './AuthContext'

type PricesContextType = {
  prices: Record<string, BranchPrices>
  wholesalePrices: BranchPrices
  discounts: Record<string, Record<string, number>>
  customProducts: Product[]
  allProducts: Product[]
  activeProducts: Product[]
  updatePrice: (branchId: string, productId: string, newPrice: number) => void
  updateWholesalePrice: (productId: string, newPrice: number) => void
  updateDiscount: (branchId: string, productId: string, amount: number) => void
  addCustomProduct: (product: Product) => void
  updateCustomProduct: (productId: string, updates: Partial<Product>) => void
}

const PricesContext = createContext<PricesContextType | undefined>(undefined)

export const PricesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [prices, setPrices] = useState<Record<string, BranchPrices>>(DEFAULT_PRICES)
  const [wholesalePrices, setWholesalePrices] = useState<BranchPrices>(DEFAULT_WHOLESALE_PRICES)
  const [discounts, setDiscounts] = useState<Record<string, Record<string, number>>>(DEFAULT_DISCOUNTS)
  const [customProducts, setCustomProducts] = useState<Product[]>([])
  const { user } = useAuth()

  useEffect(() => {
    if (!user) {
      setPrices(DEFAULT_PRICES)
      setWholesalePrices(DEFAULT_WHOLESALE_PRICES)
      setDiscounts(DEFAULT_DISCOUNTS)
      setCustomProducts([])
      return
    }

    const unsubscribe = onSnapshot(
      doc(db, 'settings', 'prices'),
      (snap) => {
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
            const cleanMerged: Record<string, Record<string, number>> = {}
            for (const branchId of ['bahay', 'pasig-line', 'project-4']) {
              cleanMerged[branchId] = { ...(DEFAULT_DISCOUNTS[branchId] || {}) }
            }

            const hasBranchSpecific = Object.keys(data.discounts).some(key => 
              ['bahay', 'pasig-line', 'project-4'].includes(key) && 
              data.discounts[key] && 
              typeof data.discounts[key] === 'object' && 
              !Array.isArray(data.discounts[key])
            )

            if (hasBranchSpecific) {
              for (const branchId of Object.keys(cleanMerged)) {
                if (data.discounts[branchId] && typeof data.discounts[branchId] === 'object') {
                  cleanMerged[branchId] = { 
                    ...cleanMerged[branchId], 
                    ...data.discounts[branchId] 
                  }
                }
              }
            } else {
              // Map old global format to each active branch
              for (const branchId of Object.keys(cleanMerged)) {
                for (const productId of Object.keys(data.discounts)) {
                  if (typeof data.discounts[productId] === 'number') {
                    cleanMerged[branchId][productId] = data.discounts[productId]
                  }
                }
              }
            }
            setDiscounts(cleanMerged)
          }

          // Custom Products
          if (data.customProducts) {
            setCustomProducts(data.customProducts)
          }
        }
      },
      (error) => {
        console.error("Prices settings listener error:", error)
      }
    )
    return () => unsubscribe()
  }, [user])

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

  const updateDiscount = useCallback((branchId: string, productId: string, amount: number) => {
    setDiscounts(prev => {
      const next = { ...prev }
      if (!next[branchId]) next[branchId] = {}
      next[branchId] = { ...next[branchId], [productId]: amount }
      saveToFirestore({ discounts: next })
      return next
    })
  }, [saveToFirestore])

  const addCustomProduct = useCallback((product: Product) => {
    setCustomProducts(prev => {
      const next = [...prev, product]
      saveToFirestore({ customProducts: next })
      return next
    })
  }, [saveToFirestore])

  const updateCustomProduct = useCallback((productId: string, updates: Partial<Product>) => {
    setCustomProducts(prev => {
      const next = prev.map(p => p.id === productId ? { ...p, ...updates } : p)
      saveToFirestore({ customProducts: next })
      return next
    })
  }, [saveToFirestore])

  const allProducts = useMemo(() => [...DEFAULT_PRODUCTS, ...customProducts], [customProducts])
  const activeProducts = useMemo(() => allProducts.filter(p => !p.isHidden), [allProducts])

  const value = useMemo(() => ({
    prices,
    wholesalePrices,
    discounts,
    customProducts,
    allProducts,
    activeProducts,
    updatePrice,
    updateWholesalePrice,
    updateDiscount,
    addCustomProduct,
    updateCustomProduct,
  }), [prices, wholesalePrices, discounts, customProducts, allProducts, activeProducts, updatePrice, updateWholesalePrice, updateDiscount, addCustomProduct, updateCustomProduct])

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
