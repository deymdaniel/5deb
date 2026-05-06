export type UserRole = 'staff' | 'admin'

export const ROLE_LABELS: Record<UserRole, string> = {
  staff: 'Staff/Secretary',
  admin: 'Admin (Mom)',
}

export const PERMISSIONS = {
  staff: ['dashboard', 'order', 'customers', 'receipt', 'history', 'expenses'] as const,
  admin: ['dashboard', 'order', 'customers', 'receipt', 'history', 'expenses', 'hauling', 'prices', 'reports'] as const,
}

export const canAccess = (role: UserRole, page: string) => {
  return (PERMISSIONS[role] as readonly string[]).includes(page)
}
