import { BRANCHES } from './branches'

export const DEFAULT_PRODUCTS = [
  { id: '11kg', name: '11kg Standard', basePrice: 800 },
  { id: '5kg', name: '5kg Half', basePrice: 450 },
  { id: '2.7kg', name: '2.7kg Superkalan', basePrice: 300 },
]

export type BranchPrices = Record<string, number>

// Build a default price map for initialization
const buildDefaultPrices = (): Record<string, BranchPrices> => {
  const initial: Record<string, BranchPrices> = {}
  BRANCHES.forEach(b => {
    initial[b.id] = {}
    DEFAULT_PRODUCTS.forEach(p => {
      initial[b.id][p.id] = p.basePrice
    })
  })
  return initial
}

export const DEFAULT_PRICES = buildDefaultPrices()

export const getPricesForBranch = (branchId: string, livePrices?: Record<string, BranchPrices>): BranchPrices => {
  if (livePrices && livePrices[branchId]) return livePrices[branchId]
  return DEFAULT_PRICES[branchId] || {}
}