import { BUSINESS_CONFIG } from '../config/business.config'

export type UserRole = 'staff' | 'admin'

export const ROLE_LABELS: Record<UserRole, string> = {
  staff: BUSINESS_CONFIG.roles.staff,
  admin: BUSINESS_CONFIG.roles.admin,
}


export const PERMISSIONS = {
  staff: ['dashboard', 'order', 'customers', 'receipt', 'history'] as const,
  admin: ['dashboard', 'order', 'customers', 'receipt', 'history', 'expenses', 'hauling', 'prices', 'reports'] as const,
}

export const ROLE_PERMISSIONS: Record<string, UserRole[]> = {
  expenses: ['admin'],
}

export const canAccess = (role: UserRole, page: string) => {
  return (PERMISSIONS[role] as readonly string[]).includes(page)
}

