export type BranchConfig = {
  id: string
  name: string
  color: string
}

export type ProductConfig = {
  id: string
  name: string
  basePrice: number
  isCustom?: boolean
  isHidden?: boolean
}

export const BUSINESS_CONFIG = {
  storeName: import.meta.env.VITE_STORE_NAME || 'LPG POS & Inventory Management System',

  // Internal IDs preserved for backward compatibility with Firestore database records
  branches: [
    {
      id: 'bahay',
      name: import.meta.env.VITE_BRANCH_1_NAME || 'Main Branch',
      color: 'bg-red-500',
    },
    {
      id: 'pasig-line',
      name: import.meta.env.VITE_BRANCH_2_NAME || 'Branch 2',
      color: 'bg-yellow-500',
    },
    {
      id: 'project-4',
      name: import.meta.env.VITE_BRANCH_3_NAME || 'Branch 3',
      color: 'bg-emerald-500',
    },
  ] as BranchConfig[],

  defaultQuotaGoal: 30,

  // Standard LPG Tank specifications (IDs preserved for Firestore document compatibility)
  defaultProducts: [
    { id: '2.7kg', name: '2.7kg Compact Tank', basePrice: 300 },
    { id: '5kg', name: '5kg Standard Tank', basePrice: 450 },
    { id: '11kg-roskas', name: '11kg Screw-Valve (De Roskas)', basePrice: 800 },
    { id: '11kg-salpak', name: '11kg Snap-On (De Salpak)', basePrice: 800 },
    { id: '22kg', name: '22kg Industrial Tank', basePrice: 1500 },
    { id: '50kg', name: '50kg Commercial Tank', basePrice: 3500 },
  ] as ProductConfig[],

  roles: {
    staff: 'Staff',
    admin: import.meta.env.VITE_ADMIN_ROLE_LABEL || 'Admin',
  },
}
