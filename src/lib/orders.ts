import { BRANCHES } from './branches'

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
  gcashRef?: string
  status: OrderStatus
  items: OrderItem[]
  total: number
  createdAtISO: string
}

const ORDER_KEY = 'lpg-orders'

const readAll = (): OrderRecord[] => {
  const raw = localStorage.getItem(ORDER_KEY)
  return raw ? (JSON.parse(raw) as OrderRecord[]) : []
}

const writeAll = (orders: OrderRecord[]) => {
  localStorage.setItem(ORDER_KEY, JSON.stringify(orders))
}

export const createOrder = (order: Omit<OrderRecord, 'id' | 'createdAtISO' | 'status'>): OrderRecord => {
  const next: OrderRecord = {
    ...order,
    id: crypto.randomUUID(),
    status: 'pending',
    createdAtISO: new Date().toISOString(),
  }
  const current = readAll()
  current.unshift(next)
  writeAll(current)
  return next
}

export const updateOrderStatus = (id: string, status: OrderStatus) => {
  const current = readAll()
  const idx = current.findIndex(o => o.id === id)
  if (idx > -1) {
    current[idx].status = status
    writeAll(current)
  }
}

export const updateOrderPaymentType = (id: string, type: PaymentType) => {
  const current = readAll()
  const idx = current.findIndex(o => o.id === id)
  if (idx > -1) {
    current[idx].paymentType = type
    writeAll(current)
  }
}

export const getOrders = () => readAll()

export const getOrderById = (id: string) => readAll().find((o) => o.id === id) || null

export const getOrdersByBranch = (branchId: string) => readAll().filter((o) => o.branchId === branchId)

export const getOrdersToday = () => {
  const today = new Date().toISOString().slice(0, 10)
  return readAll().filter((o) => o.createdAtISO.slice(0, 10) === today)
}

export const getDeliveriesTodayByBranch = () => {
  const today = getOrdersToday()
  return BRANCHES.map((b) => {
    const count = today.filter((o) => o.branchId === b.id && o.orderType === 'delivery' && o.status !== 'cancelled').length
    return { branch: b, count }
  })
}

export const getBranchSalesToday = () => {
  const today = getOrdersToday()
  return BRANCHES.map((b) => {
    const branchOrders = today.filter((o) => o.branchId === b.id && o.status === 'completed')
    const cash = branchOrders
      .filter((o) => o.paymentType === 'cash')
      .reduce((sum, o) => sum + o.total, 0)
    const gcash = branchOrders
      .filter((o) => o.paymentType === 'gcash')
      .reduce((sum, o) => sum + o.total, 0)
    const credit = branchOrders
      .filter((o) => o.paymentType === 'credit')
      .reduce((sum, o) => sum + o.total, 0)
    return {
      id: b.id,
      name: b.name,
      cash,
      gcash,
      credit,
      total: cash + gcash + credit,
    }
  })
}

export const getLatestOrder = () => getOrders()[0] ?? null

export const searchCustomers = (query: string) => {
  const q = query.trim().toLowerCase()
  const byKey = new Map<string, OrderRecord[]>()

  for (const order of readAll()) {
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
}
