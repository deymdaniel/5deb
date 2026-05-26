import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Printer, Calendar, Clock, Store, ChevronDown, Trash2 } from 'lucide-react'
import { useBranch } from '../context/BranchContext'
import { useOrders, type OrderRecord, type OrderStatus, type PaymentType } from '../context/OrdersContext'
import { BRANCHES } from '../lib/branches'
import { useAuth } from '../context/AuthContext'

const OrderHistory = () => {
  const { branch } = useBranch()
  const { user } = useAuth()
  const [filterBranchId, setFilterBranchId] = useState<string>(user?.role === 'admin' ? 'all' : branch.id)
  const { orders: allOrders, getOrdersByBranch, updateOrderStatus, updateOrderPaymentType, deleteOrder } = useOrders()
  const [daysToShow, setDaysToShow] = useState(7)
  const [expandedDates, setExpandedDates] = useState<Set<string>>(new Set())
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState<string | null>(null)

  // Filter orders: history only (completed+paid or cancelled), then by branch
  const orders = useMemo(() => {
    let all = filterBranchId === 'all' ? allOrders : getOrdersByBranch(filterBranchId)
    return all.filter(o => o.status === 'cancelled' || (o.status === 'completed' && o.paymentType !== 'credit'))
  }, [filterBranchId, allOrders, getOrdersByBranch])

  // Group orders by local date string
  const grouped = useMemo(() => {
    const map = new Map<string, OrderRecord[]>()
    const sorted = [...orders].sort((a, b) => new Date(b.createdAtISO).getTime() - new Date(a.createdAtISO).getTime())
    
    for (const o of sorted) {
      const d = new Date(o.createdAtISO)
      const dateKey = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
      const list = map.get(dateKey) || []
      list.push(o)
      map.set(dateKey, list)
    }
    return map
  }, [orders])

  // Get unique dates that have orders (and include today so it always shows)
  const { visibleDates, hasMoreDates } = useMemo(() => {
    const dates = Array.from(grouped.keys())
    const todayLabel = new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
    if (!dates.includes(todayLabel)) {
      dates.push(todayLabel)
    }
    dates.sort((a, b) => new Date(b).getTime() - new Date(a).getTime())
    
    return {
      visibleDates: dates.slice(0, daysToShow).map(label => ({ label })),
      hasMoreDates: dates.length > daysToShow
    }
  }, [grouped, daysToShow])

  // Auto-expand the first date
  useMemo(() => {
    if (expandedDates.size === 0 && visibleDates.length > 0) {
      setExpandedDates(new Set([visibleDates[0].label]))
    }
  }, [visibleDates])

  const toggleDate = (label: string) => {
    setExpandedDates(prev => {
      const next = new Set(prev)
      if (next.has(label)) {
        next.delete(label)
      } else {
        next.add(label)
      }
      return next
    })
  }

  const handleStatusChange = (id: string, newStatus: OrderStatus) => {
    updateOrderStatus(id, newStatus)
  }

  const handlePaymentChange = (id: string, newType: PaymentType) => {
    updateOrderPaymentType(id, newType)
  }

  const handleDeleteOrder = (id: string) => {
    setConfirmDeleteOrderId(id)
  }

  const confirmDelete = async (id: string) => {
    try {
      setConfirmDeleteOrderId(null)
      await deleteOrder(id)
    } catch (error) {
      console.error("Failed to delete order:", error)
      const errMsg = error instanceof Error ? error.message : String(error)
      alert("Failed to delete order: " + errMsg)
    }
  }

  return (
    <div className="max-w-[1400px] mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-4 gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">Daily Orders & History</h1>
          <p className="text-slate-500 font-bold text-base mt-1">Count daily sales and review store history.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {user?.role === 'admin' && (
            <div className="flex items-center gap-2.5 bg-white py-3 px-4 rounded-xl border border-slate-200 shadow-sm h-full">
              <Store className="text-slate-400 shrink-0" size={18} />
              <select 
                className="bg-transparent border-none text-base font-black text-slate-700 focus:ring-0 cursor-pointer p-0 pr-6 outline-none"
                value={filterBranchId}
                onChange={(e) => {
                  setFilterBranchId(e.target.value)
                  setDaysToShow(7)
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

      {visibleDates.map(({ label }) => {
        const isExpanded = expandedDates.has(label)
        const dateOrders = grouped.get(label) || []

        // Calculate stats
        let totalCount = 0
        let totalRevenue = 0
        const productCounts: Record<string, number> = {}
        dateOrders.filter(o => o.status !== 'cancelled').forEach((o) => {
          totalRevenue += o.total
          o.items.forEach((i) => {
            const shortName = i.productName.split(' ')[0]
            productCounts[shortName] = (productCounts[shortName] || 0) + i.qty
            totalCount += i.qty
          })
        })
        const displayString = Object.entries(productCounts)
          .map(([name, qty]) => `${qty}x ${name}`)
          .join(', ')

        return (
          <div key={label} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            {/* Header / Accordion Toggle */}
            <button 
              onClick={() => toggleDate(label)}
              className={`w-full flex flex-col sm:flex-row sm:justify-between sm:items-center p-5 md:p-6 text-left gap-4 transition-all cursor-pointer bg-white ${
                isExpanded ? 'border-b border-slate-100 bg-slate-50/30' : 'hover:bg-slate-50/50'
              }`}
            >
              <div className="flex items-center gap-4 flex-1 min-w-0">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-sm shrink-0 transition-colors ${
                  isExpanded ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-500'
                }`}>
                  <Calendar size={22} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xl font-black text-slate-900 leading-tight">{label}</h3>
                  <div className="text-sm font-extrabold text-emerald-600 mt-1">
                    ₱{totalRevenue.toLocaleString()} Earned
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto shrink-0">
                <div className="text-sm font-black text-slate-700 bg-slate-100 border border-slate-200 px-4 py-2 rounded-xl flex items-center gap-2">
                  <span>{totalCount} Tanks</span>
                  {displayString && (
                    <>
                      <span className="text-slate-300">|</span>
                      <span className="text-xs font-bold text-slate-500 truncate max-w-[120px] sm:max-w-none">{displayString}</span>
                    </>
                  )}
                </div>
                <div className="text-slate-500">
                  <ChevronDown size={26} className={`transition-transform duration-200 ${isExpanded ? 'rotate-180 text-blue-600' : ''}`} />
                </div>
              </div>
            </button>
            
            {/* Expanded Content */}
            {isExpanded && (
              <div className="p-5 md:p-6 bg-slate-50/55 border-t border-slate-100">
                {dateOrders.length === 0 ? (
                  <div className="text-center py-8 text-slate-400 font-bold italic bg-white rounded-xl border border-dashed border-slate-200">
                    No history for this day.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {dateOrders.map((o) => (
                      <div key={o.id} className={`bg-white rounded-2xl shadow-sm border overflow-hidden transition-all ${
                        o.status === 'cancelled' ? 'border-red-200 opacity-70' : 'border-slate-200 hover:border-blue-300'
                      }`}>
                        {/* Header */}
                        <div className="p-4 border-b border-slate-100 flex justify-between items-start bg-white">
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-extrabold text-lg text-slate-800 leading-tight">{o.customerName}</h3>
                              {o.isWholesale && (
                                <span className="text-[10px] font-bold text-purple-700 bg-purple-100 px-2 py-0.5 rounded-full">W/S</span>
                              )}
                            </div>
                            <div className="flex items-center gap-3 text-xs font-bold text-blue-700 mt-1.5">
                              <span className="flex items-center gap-1"><Store size={12}/> {o.branchName}</span>
                              <span className="flex items-center gap-1 text-slate-400"><Clock size={12}/> {new Date(o.createdAtISO).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="font-black text-xl text-slate-900">₱{o.total}</div>
                            <div className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider mt-1">{o.orderType}</div>
                            {o.handledBy && <div className="text-[10px] font-extrabold text-blue-600 uppercase tracking-wider mt-0.5">{o.handledBy}</div>}
                          </div>
                        </div>

                        {/* Address & Phone for Workers (Accessibility) */}
                        {(o.customerAddress || o.customerPhone) && (
                          <div className="px-4 py-3 bg-blue-50/30 border-b border-slate-100 text-sm space-y-1">
                            {o.customerAddress && (
                              <p className="text-slate-800 font-extrabold leading-tight">
                                📍 {o.customerAddress}
                              </p>
                            )}
                            {o.customerPhone && (
                              <p className="text-slate-700 font-bold">
                                📞 {o.customerPhone}
                              </p>
                            )}
                          </div>
                        )}

                        {/* Items */}
                        <div className="p-4 bg-slate-50/50 space-y-2">
                          {o.items.map((item: any) => (
                            <div key={item.productId} className="flex justify-between text-sm">
                              <span className="font-bold text-slate-800">{item.qty}x {item.productName}</span>
                              <span className="text-slate-900 font-black">₱{item.lineTotal}</span>
                            </div>
                          ))}
                          {(o.discountTotal || 0) > 0 && (
                            <div className="flex justify-between text-sm text-emerald-700 font-bold pt-1 border-t border-slate-100">
                              <span>Discount</span>
                              <span>-₱{o.discountTotal}</span>
                            </div>
                          )}
                        </div>

                        {/* Controls */}
                        <div className="p-4 border-t border-slate-100 bg-white">
                          <div className="grid grid-cols-2 gap-3 mb-4">
                            <div>
                              <label className="text-xs font-black text-slate-500 uppercase tracking-wider mb-1.5 block">Status</label>
                              <select 
                                className="w-full text-base font-black bg-slate-100 text-slate-800 border-2 border-slate-200 rounded-xl py-3 px-3 focus:ring-2 focus:ring-blue-500 cursor-pointer outline-none"
                                value={o.status}
                                onChange={(e) => handleStatusChange(o.id, e.target.value as OrderStatus)}
                              >
                                <option value="pending">Pending</option>
                                <option value="completed">Completed</option>
                                <option value="cancelled">Cancelled</option>
                              </select>
                            </div>
                            <div>
                              <label className="text-xs font-black text-slate-500 uppercase tracking-wider mb-1.5 block">Payment</label>
                              <select 
                                className={`w-full text-base font-black border-2 rounded-xl py-3 px-3 focus:ring-2 focus:ring-blue-500 cursor-pointer outline-none ${o.paymentType === 'credit' ? 'border-orange-300 bg-orange-50 text-orange-900' : 'border-slate-200 bg-slate-100 text-slate-800'}`}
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
                              className="flex-1 py-3 bg-white border-2 border-slate-200 hover:bg-slate-50 text-slate-700 font-extrabold rounded-xl flex items-center justify-center gap-2 transition-all text-sm shadow-sm active:scale-95"
                            >
                              <Printer size={18} /> Print
                            </Link>
                            {user?.role === 'admin' && (
                              <button
                                onClick={() => handleDeleteOrder(o.id)}
                                className="px-3.5 py-3 bg-white border-2 border-red-200 hover:bg-red-50 text-red-500 font-bold rounded-xl flex items-center justify-center transition-all shadow-sm active:scale-95"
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
                )}
              </div>
            )}
          </div>
        )
      })}

      {hasMoreDates && (
        <div className="pt-4 flex justify-center">
          <button
            onClick={() => setDaysToShow(prev => prev + 5)}
            className="flex items-center gap-2 px-6 py-4 bg-white border border-slate-200 text-slate-700 font-black rounded-xl shadow-sm hover:bg-slate-50 transition-all cursor-pointer active:scale-95 text-base"
          >
            <ChevronDown size={22} /> Load Older Dates
          </button>
        </div>
      )}
    </div>
  )
}

export default OrderHistory