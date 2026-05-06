import { BRANCHES } from './branches'

// Use localStorage to mock Firestore price persistence
const PRICES_KEY = 'lpg-prices'

export const DEFAULT_PRODUCTS = [
  { id: '11kg', name: '11kg Standard', basePrice: 800 },
  { id: '5kg', name: '5kg Half', basePrice: 450 },
  { id: '2.7kg', name: '2.7kg Superkalan', basePrice: 300 },
]

export type BranchPrices = Record<string, number>

export const getPrices = (): Record<string, BranchPrices> => {
  const raw = localStorage.getItem(PRICES_KEY)
  if (raw) return JSON.parse(raw)
  
  // Initialize with defaults if none exists
  const initial: Record<string, BranchPrices> = {}
  BRANCHES.forEach(b => {
    initial[b.id] = {}
    DEFAULT_PRODUCTS.forEach(p => {
      initial[b.id][p.id] = p.basePrice
    })
  })
  return initial
}

export const getPricesForBranch = (branchId: string): BranchPrices => {
  const all = getPrices()
  return all[branchId] || {}
}

export const updatePrice = (branchId: string, productId: string, newPrice: number) => {
  const all = getPrices()
  if (!all[branchId]) all[branchId] = {}
  all[branchId][productId] = newPrice
  localStorage.setItem(PRICES_KEY, JSON.stringify(all))
}