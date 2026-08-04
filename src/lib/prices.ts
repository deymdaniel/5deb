import { BRANCHES } from './branches'
import { BUSINESS_CONFIG, type ProductConfig } from '../config/business.config'

export type Product = ProductConfig

export const DEFAULT_PRODUCTS: Product[] = BUSINESS_CONFIG.defaultProducts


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