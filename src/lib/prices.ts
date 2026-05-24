import { BRANCHES } from './branches'

export type Product = {
  id: string
  name: string
  basePrice: number
  isCustom?: boolean
  isHidden?: boolean
}

export const DEFAULT_PRODUCTS: Product[] = [
  { id: '2.7kg', name: '2.7kg Superkalan', basePrice: 300 },
  { id: '5kg', name: '5kg Half', basePrice: 450 },
  { id: '11kg-roskas', name: '11kg (Rising Sun) De Roskas', basePrice: 800 },
  { id: '11kg-salpak', name: '11kg (Shine) De Salpak', basePrice: 800 },
  { id: '22kg', name: '22kg', basePrice: 1500 },
  { id: '50kg', name: '50kg', basePrice: 3500 },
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

// Build default wholesale prices (Bahay only)
const buildDefaultWholesalePrices = (): BranchPrices => {
  const prices: BranchPrices = {}
  DEFAULT_PRODUCTS.forEach(p => {
    // Wholesale prices are slightly lower by default (placeholders)
    prices[p.id] = Math.round(p.basePrice * 0.9)
  })
  return prices
}

// Build default discount amounts (per unit, in pesos)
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

export const DEFAULT_PRICES = buildDefaultPrices()
export const DEFAULT_WHOLESALE_PRICES = buildDefaultWholesalePrices()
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

export const getPricesForBranch = (branchId: string, livePrices?: Record<string, BranchPrices>): BranchPrices => {
  if (livePrices && livePrices[branchId]) return livePrices[branchId]
  return DEFAULT_PRICES[branchId] || {}
}