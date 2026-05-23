import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react'
import { collection, onSnapshot, doc, setDoc, updateDoc, deleteDoc, query, where, getDocs, orderBy } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { BRANCHES } from '../lib/branches'
import { useAuth } from './AuthContext'

export type PaymentType = 'cash' | 'gcash' | 'credit'
export type OrderType = 'delivery' | 'pickup'
export type OrderStatus = 'pending' | 'completed' | 'cancelled'

export type OrderItem = {
  productId: string
  productName: string
  qty: number
  unitPriceSnapshot: number
  discountPerUnit: number
  lineTotal: number
}

export type OrderRecord = {
  id: string
  branchId: string
  branchName: string
  customerName: string
  customerAddress: string
  customerPhone: string
  orderType: OrderType
  paymentType: PaymentType
  status: OrderStatus
  isWholesale: boolean
  items: OrderItem[]
  discountTotal: number
  total: number
  notes?: string
  handledBy?: string
  createdAtISO: string
}

type OrdersContextType = {
  orders: OrderRecord[]
  createOrder: (order: Omit<OrderRecord, 'id' | 'createdAtISO' | 'status'>) => Promise<string>
  updateOrderStatus: (id: string, status: OrderStatus) => Promise<void>
  updateOrderPaymentType: (id: string, type: PaymentType) => Promise<void>
  getOrdersToday: () => OrderRecord[]
  getDeliveriesTodayByBranch: () => { branch: typeof BRANCHES[0], count: number }[]
  getOrdersByBranch: (branchId: string) => OrderRecord[]
  getOrderById: (id: string) => OrderRecord | null
  deleteOrder: (id: string) => Promise<void>
  fetchOrdersByDate: (dateStrISOStart: string, dateStrISOEnd: string, branchId: string) => Promise<OrderRecord[]>
}

const OrdersContext = createContext<OrdersContextType | undefined>(undefined)

export const OrdersProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [orders, setOrders] = useState<OrderRecord[]>([])
  const { user } = useAuth()

  useEffect(() => {
    if (!user) {
      setOrders([])
      return
    }

    const unsubscribe = onSnapshot(
      collection(db, 'orders'),
      (snapshot) => {
        const fetchedOrders: OrderRecord[] = []
        snapshot.forEach((doc) => {
          fetchedOrders.push({ id: doc.id, ...doc.data() } as OrderRecord)
        })
        // Sort descending by creation date
        fetchedOrders.sort((a, b) => new Date(b.createdAtISO).getTime() - new Date(a.createdAtISO).getTime())
        setOrders(fetchedOrders)
      },
      (error) => {
        console.error("Orders collection listener error:", error)
      }
    )
    return () => unsubscribe()
  }, [user])

  const createOrder = useCallback(async (orderData: Omit<OrderRecord, 'id' | 'createdAtISO' | 'status'>) => {
    const id = crypto.randomUUID()
    const newOrder: OrderRecord = {
      ...orderData,
      id,
      status: orderData.orderType === 'pickup' ? 'completed' : 'pending',
      createdAtISO: new Date().toISOString(),
    }
    await setDoc(doc(db, 'orders', id), newOrder)
    return id
  }, [])

  const updateOrderStatus = useCallback(async (id: string, status: OrderStatus) => {
    await updateDoc(doc(db, 'orders', id), { status })
  }, [])

  const updateOrderPaymentType = useCallback(async (id: string, paymentType: PaymentType) => {
    await updateDoc(doc(db, 'orders', id), { paymentType })
  }, [])

  const deleteOrder = useCallback(async (id: string) => {
    await deleteDoc(doc(db, 'orders', id))
  }, [])

  const getOrdersToday = useCallback(() => {
    const todayStr = new Date().toLocaleDateString('en-CA')
    return orders.filter((o) => {
      try {
        const orderDateStr = new Date(o.createdAtISO).toLocaleDateString('en-CA')
        return orderDateStr === todayStr
      } catch (e) {
        return false
      }
    })
  }, [orders])

  const getDeliveriesTodayByBranch = useCallback(() => {
    const todayOrders = getOrdersToday()
    return BRANCHES.map((b) => {
      const count = todayOrders.filter((o) => o.branchId === b.id && o.orderType === 'delivery' && o.status !== 'cancelled').length
      return { branch: b, count }
    })
  }, [getOrdersToday])

  const getOrdersByBranch = useCallback((branchId: string) => orders.filter((o) => o.branchId === branchId), [orders])
  
  const getOrderById = useCallback((id: string) => orders.find((o) => o.id === id) || null, [orders])

  const fetchOrdersByDate = useCallback(async (dateStrISOStart: string, dateStrISOEnd: string, branchId: string) => {
    let q = query(
      collection(db, 'orders'),
      where('createdAtISO', '>=', dateStrISOStart),
      where('createdAtISO', '<=', dateStrISOEnd),
      orderBy('createdAtISO', 'desc')
    )
    
    if (branchId !== 'all') {
      // Need a composite index if doing where + where + orderBy
      // To avoid index errors, we'll fetch by date and filter by branch locally
      // since the number of orders per day is very small
    }

    const snapshot = await getDocs(q)
    const results: OrderRecord[] = []
    snapshot.forEach((doc) => {
      results.push({ id: doc.id, ...doc.data() } as OrderRecord)
    })
    
    if (branchId === 'all') return results
    return results.filter(o => o.branchId === branchId)
  }, [])

  const value = useMemo(() => ({
    orders,
    createOrder,
    updateOrderStatus,
    updateOrderPaymentType,
    getOrdersToday,
    getDeliveriesTodayByBranch,
    getOrdersByBranch,
    getOrderById,
    deleteOrder,
    fetchOrdersByDate,
  }), [orders, createOrder, updateOrderStatus, updateOrderPaymentType, getOrdersToday, getDeliveriesTodayByBranch, getOrdersByBranch, getOrderById, deleteOrder, fetchOrdersByDate])

  return (
    <OrdersContext.Provider value={value}>
      {children}
    </OrdersContext.Provider>
  )
}

export const useOrders = () => {
  const context = useContext(OrdersContext)
  if (context === undefined) {
    throw new Error('useOrders must be used within an OrdersProvider')
  }
  return context
}
