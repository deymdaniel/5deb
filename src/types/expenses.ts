export type ExpenseCategory = 'operations' | 'personal' | 'cogs' | 'fixed'

export type ExpensePaymentMethod = 'cash_register' | 'gcash' | 'owner_pocket'

export interface Expense {
  id: string
  branchId: string
  amount: number
  category: ExpenseCategory
  subcategory: string
  description: string
  paymentMethod: ExpensePaymentMethod
  date: string
  createdBy: string
  createdAt: string
  isDeleted?: boolean
}

export interface Remittance {
  id: string
  branchId: string
  date: string
  grossSales: number
  totalExpenses: number
  expectedNetCash: number
  actualCashRemitted: number
  status: 'pending' | 'approved'
  notes?: string
  createdBy: string
  createdAt: string
}
