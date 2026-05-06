import { createContext, useContext, useState, useEffect } from 'react'
import type { ReactNode } from 'react'
import { BRANCHES } from '../lib/branches'
import type { Branch } from '../lib/branches'
import { useAuth } from './AuthContext'

type BranchContextType = {
  branch: Branch
  setBranch: (b: Branch) => void
}

const BranchContext = createContext<BranchContextType | undefined>(undefined)

export const BranchProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth()
  const [branch, setBranchState] = useState<Branch>(BRANCHES[0])

  useEffect(() => {
    if (user?.role === 'staff' && user.branchId) {
      const assigned = BRANCHES.find(b => b.id === user.branchId)
      if (assigned) setBranchState(assigned)
    }
  }, [user])

  const setBranch = (b: Branch) => {
    if (user?.role === 'staff') return // Staff cannot change branch
    setBranchState(b)
  }

  return (
    <BranchContext.Provider value={{ branch, setBranch }}>
      {children}
    </BranchContext.Provider>
  )
}

export const useBranch = () => {
  const ctx = useContext(BranchContext)
  if (!ctx) throw new Error('useBranch must be used within BranchProvider')
  return ctx
}
