import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react'
import { collection, onSnapshot, doc, setDoc, updateDoc, query } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { useAuth } from './AuthContext'
import type { Expense, Remittance } from '../types/expenses'

export type ExpensesContextType = {
  expenses: Expense[]
  remittances: Remittance[]
  loading: boolean
  addExpense: (expense: Omit<Expense, 'id' | 'createdAt' | 'createdBy'>) => Promise<void>
  deleteExpense: (id: string) => Promise<void>
  saveRemittance: (remittance: Omit<Remittance, 'id' | 'createdAt' | 'createdBy'>) => Promise<void>
}

const ExpensesContext = createContext<ExpensesContextType | undefined>(undefined)

export const ExpensesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [remittances, setRemittances] = useState<Remittance[]>([])
  const [loading, setLoading] = useState(true)
  const { user } = useAuth()

  useEffect(() => {
    if (!user) {
      setExpenses([])
      setRemittances([])
      setLoading(false)
      return
    }

    setLoading(true)

    let unsubExpenses: () => void = () => {}
    let unsubRemittances: () => void = () => {}

    try {
      const qExpenses = query(collection(db, 'expenses'))
      unsubExpenses = onSnapshot(
        qExpenses,
        (snapshot) => {
          const list: Expense[] = []
          snapshot.forEach((docSnap) => {
            const data = docSnap.data() as Expense
            if (!data.isDeleted) {
              list.push({ ...data, id: docSnap.id })
            }
          })
          list.sort((a, b) => new Date(b.date || b.createdAt).getTime() - new Date(a.date || a.createdAt).getTime())
          setExpenses(list)
          setLoading(false)
        },
        (error) => {
          console.error('Expenses listener error:', error)
          setLoading(false)
        }
      )

      const qRemittances = query(collection(db, 'remittances'))
      unsubRemittances = onSnapshot(
        qRemittances,
        (snapshot) => {
          const list: Remittance[] = []
          snapshot.forEach((docSnap) => {
            const data = docSnap.data() as Remittance
            list.push({ ...data, id: docSnap.id })
          })
          list.sort((a, b) => new Date(b.date || b.createdAt).getTime() - new Date(a.date || a.createdAt).getTime())
          setRemittances(list)
          setLoading(false)
        },
        (error) => {
          console.error('Remittances listener error:', error)
          setLoading(false)
        }
      )
    } catch (err) {
      console.error('Error setting up Expenses/Remittances listeners:', err)
      setLoading(false)
    }

    return () => {
      unsubExpenses()
      unsubRemittances()
    }
  }, [user])

  const addExpense = useCallback(
    async (expenseInput: Omit<Expense, 'id' | 'createdAt' | 'createdBy'>) => {
      try {
        const id = crypto.randomUUID()
        const createdAt = new Date().toISOString()
        const createdBy = user?.name || user?.email || 'System'

        const newExpense: Expense = {
          ...expenseInput,
          id,
          createdAt,
          createdBy,
          isDeleted: false,
        }

        await setDoc(doc(db, 'expenses', id), newExpense)
      } catch (error) {
        console.error('Error adding expense:', error)
        throw error
      }
    },
    [user]
  )

  const deleteExpense = useCallback(async (id: string) => {
    try {
      await updateDoc(doc(db, 'expenses', id), { isDeleted: true })
    } catch (error) {
      console.error('Error soft-deleting expense:', error)
      throw error
    }
  }, [])

  const saveRemittance = useCallback(
    async (remittanceInput: Omit<Remittance, 'id' | 'createdAt' | 'createdBy'>) => {
      try {
        const id = crypto.randomUUID()
        const createdAt = new Date().toISOString()
        const createdBy = user?.name || user?.email || 'System'

        const newRemittance: Remittance = {
          ...remittanceInput,
          id,
          createdAt,
          createdBy,
        }

        await setDoc(doc(db, 'remittances', id), newRemittance)
      } catch (error) {
        console.error('Error saving remittance:', error)
        throw error
      }
    },
    [user]
  )

  const value = useMemo(
    () => ({
      expenses,
      remittances,
      loading,
      addExpense,
      deleteExpense,
      saveRemittance,
    }),
    [expenses, remittances, loading, addExpense, deleteExpense, saveRemittance]
  )

  return <ExpensesContext.Provider value={value}>{children}</ExpensesContext.Provider>
}

export const useExpenses = () => {
  const ctx = useContext(ExpensesContext)
  if (!ctx) throw new Error('useExpenses must be used within ExpensesProvider')
  return ctx
}
