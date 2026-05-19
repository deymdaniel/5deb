import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Printer, Calendar, Clock, MessageSquare, Store, ChevronDown, ChevronUp, Trash2 } from 'lucide-react'
import { useBranch } from '../context/BranchContext'
import { useOrders, type OrderRecord, type OrderStatus, type PaymentType } from '../context/OrdersContext'
import { BRANCHES } from '../lib/branches'
import { useAuth } from '../context/AuthContext'

const OrderHistory = () => {
  const { branch } = useBranch()
  const { user } = useAuth()
  const [filterBranchId, setFilterBranchId] = useState<string>(user?.role === 'admin' ? 'all' : branch.id)
  const { orders: allOrders, getOrdersByBranch, updateOrderStatus, updateOrderPaymentType, deleteOrder } = useOrders()
  const [daysToShow, setDaysToShow] = useState(7) // Load 7 days by default now that they are collapsed
  const [expandedDates, setExpandedDates] = useState<Set<string>>(new Set()) // Empty set means all collapsed by default
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState<string | null>(null)

  const orders = useMemo(() => {
    let all = filterBranchId === 'all' ? allOrders : getOrdersByBranch(filterBranchId)
    // Filter out active orders (pending or unpaid) since they live on the dashboard
    return all.filter(o => o.status === 'cancelled' || (o.status === 'completed' && o.paymentType !== 'credit'))
  }, [filterBranchId, branch.id, allOrders, getOrdersByBranch])

  const grouped = useMemo(() => {
    const map = new Map<string, OrderRecord[]>()
    // Filter and sort by date descending
    const sorted = [...orders].sort((a, b) => new Date(b.createdAtISO).getTime() - new Date(a.createdAtISO).getTime())
    
    for (const o of sorted) {
      const d = new Date(o.createdAtISO)
      // Make a friendly date header
      const dateKey = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
      const list = map.get(dateKey) || []
      list.push(o)
      map.set(dateKey, list)
    }
    return map
  }, [orders])

  // Automatically expand the most recent date on load if empty (optional, but good UX)
  useMemo(() => {
    if (expandedDates.size === 0 && grouped.size > 0) {
      const firstDate = Array.from(grouped.keys())[0]
      setExpandedDates(new Set([firstDate]))
    }
  }, [grouped])

  const handleStatusChange = (id: string, newStatus: OrderStatus) => {
    updateOrderStatus(id, newStatus)
  }

  const toggleDate = (dateStr: string) => {
    setExpandedDates(prev => {
      const next = new Set(prev)
      if (next.has(dateStr)) {
        next.delete(dateStr)
      } else {
        next.add(dateStr)
      }
      return next
    })
  }

  const handlePaymentChange = (id: string, newType: PaymentType) => {
    updateOrderPaymentType(id, newType)
  }

  const handleDeleteOrder = (id: string) => {
    setConfirmDeleteOrderId(id)
  }

  const confirmDelete = async (id: string) => {
    await deleteOrder(id)
    setConfirmDeleteOrderId(null)
  }

  const groupedArray = Array.from(grouped.entries())

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-4 gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-800">Daily Orders & History</h1>
          <p className="text-slate-500 font-medium">Count your daily sales and view order history.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {user?.role === 'admin' && (
            <div className="flex items-center gap-2 bg-white p-1 rounded-lg border border-slate-200">
              <Store className="text-slate-400 ml-2" size={16} />
              <select 
                className="bg-transparent border-none text-sm font-bold text-slate-700 focus:ring-0 cursor-pointer p-2"
                value={filterBranchId}
                onChange={(e) => {
                  setFilterBranchId(e.target.value)
                  setDaysToShow(7) // Reset when filter changes
                }}
              >
                <option value="all">All Branches</option>
                {BRANCHES.map(b => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {grouped.size === 0 && (
        <div className="p-8 text-center text-slate-500 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
           <MessageSquare size={48} className="mx-auto mb-3 opacity-20" />
           <p className="font-semibold text-lg">No orders yet.</p>
           <p className="text-sm mt-1">Start making sales to see history here.</p>
        </div>
      )}

      {groupedArray.slice(0, daysToShow).map(([dateStr, dateOrders]) => {
        // Group quantities by product name (only for completed/pending orders)
        const productCounts: Record<string, number> = {}
        let totalCount = 0
        let totalRevenue = 0
        
        dateOrders.filter(o => o.status !== 'cancelled').forEach((o) => {
          totalRevenue += o.total
          o.items.forEach((i) => {
            const shortName = i.productName.split(' ')[0] // getting just "11kg" from "11kg Standard"
            productCounts[shortName] = (productCounts[shortName] || 0) + i.qty
            totalCount += i.qty
          })
        })

        const displayString = Object.entries(productCounts)
          .map(([name, qty]) => `${qty}x ${name}`)
          .join(', ')

        const isExpanded = expandedDates.has(dateStr)

        return (
          <div key={dateStr} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            {/* Header / Accordion Toggle */}
            <button 
              onClick={() => toggleDate(dateStr)}
              className="w-full flex flex-col md:flex-row md:justify-between md:items-center p-4 hover:bg-slate-50 transition-colors text-left gap-3"
            >
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${isExpanded ? 'bg-blue-100 text-blue-600' : 'bg-slate-100 text-slate-500'}`}>
                  <Calendar size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-800">{dateStr}</h3>
                  <div className="text-xs font-semibold text-emerald-600 mt-0.5">
                    ₱{totalRevenue.toLocaleString()} Earned
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between md:justify-end gap-4 w-full md:w-auto">
                <div className="text-sm font-bold text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200 flex flex-wrap items-center gap-2">
                  <span>{totalCount} Tanks</span>
                  {displayString && (
                    <>
                      <span className="text-slate-300">|</span>
                      <span>{displayString}</span>
                    </>
                  )}
                </div>
                <div className="text-slate-400">
                  {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </div>
              </div>
            </button>
            
            {/* Expanded Content */}
            {isExpanded && (
              <div className="p-4 bg-slate-50 border-t border-slate-100">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {dateOrders.map((o) => (
                    <div key={o.id} className={`bg-white rounded-2xl shadow-sm border overflow-hidden transition-colors ${o.status === 'cancelled' ? 'border-red-200 opacity-70' : 'border-slate-200 hover:border-blue-300'}`}>
                      {/* Header */}
                      <div className="p-4 border-b border-slate-100 flex justify-between items-start bg-white">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-bold text-lg text-slate-800 leading-tight">{o.customerName}</h3>
                            {o.isWholesale && (
                              <span className="text-[9px] font-bold text-purple-600 bg-purple-100 px-1.5 py-0.5 rounded-full">W/S</span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-xs font-semibold text-blue-600 mt-1.5">
                            <span className="flex items-center gap-1"><Store size={12}/> {o.branchName}</span>
                            <span className="flex items-center gap-1 text-slate-400"><Clock size={12}/> {new Date(o.createdAtISO).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-black text-xl text-slate-800">₱{o.total}</div>
                          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-1">{o.orderType}</div>
                          {o.handledBy && <div className="text-[9px] font-bold text-blue-500 uppercase tracking-wider mt-0.5">{o.handledBy}</div>}
                        </div>
                      </div>

                      {/* Items */}
                      <div className="p-4 bg-slate-50/50 space-y-2">
                        {o.items.map((item: any) => (
                          <div key={item.productId} className="flex justify-between text-sm">
                            <span className="font-semibold text-slate-800">{item.qty}x {item.productName}</span>
                            <span className="text-slate-800 font-bold">₱{item.lineTotal}</span>
                          </div>
                        ))}
                        {(o.discountTotal || 0) > 0 && (
                          <div className="flex justify-between text-sm text-emerald-600 font-semibold pt-1 border-t border-slate-100">
                            <span>Discount</span>
                            <span>-₱{o.discountTotal}</span>
                          </div>
                        )}
                      </div>

                      {/* Controls */}
                      <div className="p-4 border-t border-slate-100 bg-white">
                        <div className="grid grid-cols-2 gap-3 mb-4">
                          <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 block">Status</label>
                            <select 
                              className="w-full text-xs font-bold bg-slate-100 text-slate-700 border-none rounded-lg py-2.5 px-3 focus:ring-0 cursor-pointer"
                              value={o.status}
                              onChange={(e) => handleStatusChange(o.id, e.target.value as OrderStatus)}
                            >
                              <option value="pending">Pending</option>
                              <option value="completed">Completed</option>
                              <option value="cancelled">Cancelled</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 block">Payment</label>
                            <select 
                              className={`w-full text-xs font-bold border-none rounded-lg py-2.5 px-3 focus:ring-0 cursor-pointer ${o.paymentType === 'credit' ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-700'}`}
                              value={o.paymentType}
                              onChange={(e) => handlePaymentChange(o.id, e.target.value as PaymentType)}
                            >
                              <option value="cash">CASH</option>
                              <option value="gcash">GCASH</option>
                              <option value="credit">CREDIT</option>
                            </select>
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <Link 
                            to={`/receipt/${o.id}`}
                            className="flex-1 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl flex items-center justify-center gap-2 transition-colors text-sm shadow-sm"
                          >
                            <Printer size={16} /> Print
                          </Link>
                          {user?.role === 'admin' && (
                            <button
                              onClick={() => handleDeleteOrder(o.id)}
                              className="px-3 py-2.5 bg-white border border-red-200 hover:bg-red-50 text-red-500 font-bold rounded-xl flex items-center justify-center transition-colors shadow-sm"
                              title="Delete Order"
                            >
                              <Trash2 size={18} />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Delete Confirmation Modal for Order */}
                      {confirmDeleteOrderId === o.id && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
                          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl flex flex-col items-center text-center animate-in fade-in zoom-in duration-200">
                            <div className="w-16 h-16 rounded-full bg-red-100 text-red-500 flex items-center justify-center mb-4">
                              <Trash2 size={32} />
                            </div>
                            <h3 className="text-xl font-bold text-slate-800 mb-2">Delete Order?</h3>
                            <p className="text-slate-500 mb-6">
                              Are you sure you want to completely delete the order from <strong>{o.customerName}</strong>? This action cannot be undone.
                            </p>
                            <div className="flex gap-3 w-full">
                              <button
                                onClick={() => setConfirmDeleteOrderId(null)}
                                className="flex-1 py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors"
                              >
                                Cancel
                              </button>
                              <button
                                onClick={() => confirmDelete(o.id)}
                                className="flex-1 py-3 px-4 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-colors shadow-md shadow-red-200"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                ))}
                </div>
              </div>
            )}
          </div>
        )
      })}

      {groupedArray.length > daysToShow && (
        <div className="pt-4 flex justify-center">
          <button
            onClick={() => setDaysToShow(prev => prev + 5)}
            className="flex items-center gap-2 px-6 py-3 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl shadow-sm hover:bg-slate-50 transition-colors"
          >
            <ChevronDown size={20} /> Load Older Orders
          </button>
        </div>
      )}
    </div>
  )
}

export default OrderHistory