import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react'
import { collection, onSnapshot, doc, setDoc, updateDoc } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { BRANCHES } from '../lib/branches'

export type PaymentType = 'cash' | 'gcash' | 'credit'
export type OrderType = 'delivery' | 'pickup'
export type OrderStatus = 'pending' | 'completed' | 'cancelled'

export type OrderItem = {
  productId: string
  productName: string
  qty: number
  unitPriceSnapshot: number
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
  items: OrderItem[]
  total: number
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
  searchCustomers: (query: string) => any[]
}

const OrdersContext = createContext<OrdersContextType | undefined>(undefined)

export const OrdersProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [orders, setOrders] = useState<OrderRecord[]>([])

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'orders'), (snapshot) => {
      const fetchedOrders: OrderRecord[] = []
      snapshot.forEach((doc) => {
        fetchedOrders.push({ id: doc.id, ...doc.data() } as OrderRecord)
      })
      // Sort descending by creation date
      fetchedOrders.sort((a, b) => new Date(b.createdAtISO).getTime() - new Date(a.createdAtISO).getTime())
      setOrders(fetchedOrders)
    })
    return () => unsubscribe()
  }, [])

  const createOrder = useCallback(async (orderData: Omit<OrderRecord, 'id' | 'createdAtISO' | 'status'>) => {
    const id = crypto.randomUUID()
    const newOrder: OrderRecord = {
      ...orderData,
      id,
      status: 'pending',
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

  const getOrdersToday = useCallback(() => {
    const today = new Date().toISOString().slice(0, 10)
    return orders.filter((o) => o.createdAtISO.slice(0, 10) === today)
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

  const searchCustomers = useCallback((query: string) => {
    const q = query.trim().toLowerCase()
    const byKey = new Map<string, OrderRecord[]>()
  
    for (const order of orders) {
      const key = `${order.customerName}::${order.customerAddress}`
      const list = byKey.get(key) ?? []
      list.push(order)
      byKey.set(key, list)
    }
  
    return [...byKey.entries()]
      .map(([key, history]) => {
        const [name, address] = key.split('::')
        return {
          name,
          address,
          phone: history[0]?.customerPhone ?? '',
          history,
        }
      })
      .filter((c) => !q || c.name.toLowerCase().includes(q) || c.address.toLowerCase().includes(q))
  }, [orders])

  const value = useMemo(() => ({
    orders,
    createOrder,
    updateOrderStatus,
    updateOrderPaymentType,
    getOrdersToday,
    getDeliveriesTodayByBranch,
    getOrdersByBranch,
    getOrderById,
    searchCustomers
  }), [orders, createOrder, updateOrderStatus, updateOrderPaymentType, getOrdersToday, getDeliveriesTodayByBranch, getOrdersByBranch, getOrderById, searchCustomers])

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
