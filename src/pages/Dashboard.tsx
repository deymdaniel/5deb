import { Link } from 'react-router-dom'
import { TrendingUp, Target, Coins, Archive, Clock, Store, Printer, AlertCircle, ClipboardList, X, ChevronDown, Trash2 } from 'lucide-react'
import { useMemo, useState, useEffect } from 'react'
import { DEFAULT_GOAL, BRANCHES } from '../lib/branches'
import { useOrders, type OrderStatus, type PaymentType } from '../context/OrdersContext'
import { useAuth } from '../context/AuthContext'
import { useBranch } from '../context/BranchContext'
import { usePrices } from '../context/PricesContext'


const Dashboard = () => {
  const { user } = useAuth()
  const { branch } = useBranch()
  const goal = DEFAULT_GOAL
  const { orders, getOrdersToday, updateOrderStatus, updateOrderPaymentType, deleteOrder } = useOrders()
  const { prices, activeProducts } = usePrices()
  const [showPriceList, setShowPriceList] = useState(false)
  const [priceListBranchId, setPriceListBranchId] = useState(branch.id)
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState<string | null>(null)
  
  // Accordion state for admin branches
  const [openAdminBranches, setOpenAdminBranches] = useState<Record<string, boolean>>({
    bahay: false,
    'pasig-line': false,
    'project-4': false,
  })

  // Force re-render every minute to keep overdue tags fresh
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 60000)
    return () => clearInterval(interval)
  }, [])

  const formattedDate = useMemo(() => {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }, [])

  const toggleAdminBranch = (id: string) => {
    setOpenAdminBranches(prev => ({
      ...prev,
      [id]: !prev[id]
    }))
  }

  // Admin grouped branch data
  const adminBranchData = useMemo(() => {
    return BRANCHES.map(b => {
      const branchOrders = orders
        .filter(o => o.branchId === b.id && o.status !== 'cancelled' && (o.status === 'pending' || o.paymentType === 'credit'))
        .sort((a, b) => new Date(b.createdAtISO).getTime() - new Date(a.createdAtISO).getTime())
      const pending = branchOrders.filter(o => o.status === 'pending')
      const unpaid = branchOrders.filter(o => o.status !== 'pending' && o.paymentType === 'credit')
      return {
        branch: b,
        pending,
        unpaid,
        totalCount: branchOrders.length
      }
    })
  }, [orders])

  // Staff single branch data
  const staffPendingOrders = useMemo(() => {
    return orders
      .filter(o => o.branchId === branch.id && o.status === 'pending')
      .sort((a, b) => new Date(b.createdAtISO).getTime() - new Date(a.createdAtISO).getTime())
  }, [branch.id, orders])

  const staffUnpaidOrders = useMemo(() => {
    return orders
      .filter(o => o.branchId === branch.id && o.status !== 'pending' && o.paymentType === 'credit')
      .sort((a, b) => new Date(b.createdAtISO).getTime() - new Date(a.createdAtISO).getTime())
  }, [branch.id, orders])

  // Calculate Today's Money — exclude cancelled orders
  const todayOrders = useMemo(() => getOrdersToday(), [getOrdersToday])
  const todayValidOrders = useMemo(() => todayOrders.filter(o => o.status !== 'cancelled'), [todayOrders])

  const deliveryByBranch = useMemo(() => {
    return BRANCHES.map((b) => {
      const branchOrders = todayOrders.filter(
        (o) => o.branchId === b.id && o.status !== 'cancelled'
      )
      const count = branchOrders.reduce((sum, o) => {
        const qty11kg = o.items
          .filter((item) => item.productId === '11kg-roskas' || item.productId === '11kg-salpak')
          .reduce((itemSum, item) => itemSum + item.qty, 0)
        return sum + qty11kg
      }, 0)
      return { branch: b, count }
    })
  }, [todayOrders])
  const totalEarned = useMemo(() => todayValidOrders.reduce((sum, o) => sum + o.total, 0), [todayValidOrders])
  const totalTanks = useMemo(() => todayValidOrders.reduce((sum, o) => sum + o.items.reduce((s, i) => s + i.qty, 0), 0), [todayValidOrders])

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

  const OrderCard = ({ o }: { o: any }) => {
    const ageMs = now - new Date(o.createdAtISO).getTime()
    const isPending = o.status === 'pending'
    const isOverdue = isPending && ageMs > 60 * 60 * 1000
    const isWarning = isPending && ageMs > 30 * 60 * 1000 && !isOverdue

    let cardStyle = 'border-slate-200 hover:border-blue-300'
    if (o.status === 'cancelled') cardStyle = 'border-red-200 opacity-70'
    else if (isOverdue) cardStyle = 'border-red-500 shadow-md shadow-red-100 ring-1 ring-red-500'
    else if (isWarning) cardStyle = 'border-orange-400 shadow-md shadow-orange-100'

    return (
      <div className={`bg-white rounded-2xl shadow-sm border overflow-hidden transition-all ${cardStyle}`}>
        {/* Header */}
        <div className={`p-4 border-b flex justify-between items-start ${isOverdue ? 'bg-red-50/50 border-red-100' : isWarning ? 'bg-orange-50/50 border-orange-100' : 'bg-white border-slate-100'}`}>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-lg text-slate-800 leading-tight">{o.customerName}</h3>
              {o.isWholesale && (
                <span className="text-[10px] font-bold text-purple-700 bg-purple-100 px-2 py-0.5 rounded-full">W/S</span>
              )}
              {isOverdue && <span className="text-[10px] font-bold text-red-700 bg-red-100 px-2 py-0.5 rounded-full animate-pulse">OVERDUE</span>}
              {isWarning && <span className="text-[10px] font-bold text-orange-700 bg-orange-100 px-2 py-0.5 rounded-full">WAITING</span>}
            </div>
            <div className="flex items-center gap-3 text-xs font-bold text-blue-700 mt-1.5">
              <span className="flex items-center gap-1"><Store size={12}/> {o.branchName}</span>
              <span className={`flex items-center gap-1 ${isOverdue ? 'text-red-600' : isWarning ? 'text-orange-600' : 'text-slate-500'}`}><Clock size={12}/> {new Date(o.createdAtISO).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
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
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-2 gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">Dashboard</h1>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-slate-500 font-bold text-sm mt-1">
            <span>{formattedDate}</span>
            <span className="text-slate-300">•</span>
            <span className="text-blue-600 font-extrabold">{user?.name} ({user?.role === 'admin' ? 'Admin' : branch.name})</span>
          </div>
        </div>
        
        {/* Quick Price List Toggle */}
        <div className="flex gap-2 items-center shrink-0">
          <button
            onClick={() => setShowPriceList(!showPriceList)}
            className={`flex items-center gap-2 px-5 py-3 rounded-xl font-black text-sm transition-all shrink-0 cursor-pointer ${
              showPriceList
                ? 'bg-blue-600 border border-blue-700 text-white shadow-md shadow-blue-500/20'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm'
            }`}
          >
            <ClipboardList size={18} />
            <span>{showPriceList ? 'Hide Price List' : 'View Price List'}</span>
            {!showPriceList && <ChevronDown size={16} />}
          </button>
        </div>
      </div>

      {/* Quick Price List Card */}
      {showPriceList && (
        <div className="bg-white rounded-2xl shadow-sm border border-blue-100 overflow-hidden">
          <div className="p-4 bg-blue-50 border-b border-blue-100 flex items-center justify-between">
            <h2 className="text-base font-bold text-blue-800 flex items-center gap-2">
              <ClipboardList size={18} /> Price List
            </h2>
            <button
              onClick={() => setShowPriceList(false)}
              className="p-1.5 text-blue-400 hover:text-blue-600 hover:bg-blue-100 rounded-lg transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          {/* Branch Tabs */}
          <div className="flex border-b border-slate-100 overflow-x-auto">
            {BRANCHES.map((b) => (
              <button
                key={b.id}
                onClick={() => setPriceListBranchId(b.id)}
                className={`flex-1 min-w-0 py-3 px-4 text-sm font-bold text-center transition-colors whitespace-nowrap ${
                  priceListBranchId === b.id
                    ? 'text-blue-700 border-b-2 border-blue-600 bg-blue-50/50'
                    : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <div className="flex items-center justify-center gap-1.5">
                  <div className={`w-2 h-2 rounded-full ${b.color}`} />
                  {b.name}
                </div>
              </button>
            ))}
          </div>

          <div className="p-4">
            <div className="space-y-2">
              {activeProducts.map((prod) => (
                <div key={prod.id} className="flex justify-between items-center py-2 border-b border-slate-50 last:border-0">
                  <span className="font-bold text-base text-slate-800">{prod.name}</span>
                  <span className="font-black text-lg text-blue-700">₱{(prices[priceListBranchId]?.[prod.id] || prod.basePrice).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Active Workflows (Branch Accordions for Admin, Direct List for Staff) */}
      {user?.role === 'admin' ? (
        <div className="space-y-4">
          <h2 className="text-xl font-black text-slate-900 mb-2 flex items-center gap-2">
            <AlertCircle className="text-blue-600" size={24} /> Action Required by Branch
          </h2>
          {adminBranchData.map(({ branch: b, pending, unpaid, totalCount }) => {
            const isOpen = openAdminBranches[b.id]
            return (
              <div key={b.id} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleAdminBranch(b.id)}
                  className={`w-full flex items-center justify-between p-5 md:p-6 text-left transition-all cursor-pointer bg-white hover:bg-slate-50/50 ${
                    isOpen ? 'border-b border-slate-100 bg-slate-50/20' : ''
                  }`}
                >
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <div className={`w-12 h-12 rounded-xl ${b.color} text-white flex items-center justify-center font-black text-xl shadow-sm shrink-0`}>
                      {b.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xl font-black text-slate-900 leading-tight">{b.name} Branch</h3>
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        {totalCount === 0 ? (
                          <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 text-xs font-black px-3 py-1 rounded-full flex items-center gap-1 shadow-sm">
                            ✓ All caught up
                          </span>
                        ) : (
                          <>
                            {pending.length > 0 && (
                              <span className="text-orange-700 bg-orange-50 border border-orange-200 text-xs font-black px-3 py-1 rounded-full shadow-sm">
                                {pending.length} Pending
                              </span>
                            )}
                            {unpaid.length > 0 && (
                              <span className="text-rose-700 bg-rose-50 border border-rose-200 text-xs font-black px-3 py-1 rounded-full shadow-sm">
                                {unpaid.length} Unpaid
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="text-slate-500 ml-4 shrink-0">
                    <ChevronDown size={26} className={`transition-transform duration-200 ${isOpen ? 'rotate-180 text-blue-600' : ''}`} />
                  </div>
                </button>
                
                {isOpen && (
                  <div className="p-5 md:p-6 bg-slate-50/30 border-t border-slate-100 space-y-6">
                    {totalCount === 0 ? (
                      <div className="text-center py-8 text-slate-500 font-bold italic bg-white rounded-xl border border-dashed border-slate-200">
                        No pending deliveries or unpaid accounts.
                      </div>
                    ) : (
                      <>
                        {pending.length > 0 && (
                          <div>
                            <h4 className="text-xs font-black text-orange-600 uppercase tracking-wider mb-3 flex items-center gap-2">
                              Pending Deliveries & Pickups ({pending.length})
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                              {pending.map(o => <OrderCard key={o.id} o={o} />)}
                            </div>
                          </div>
                        )}
                        {unpaid.length > 0 && (
                          <div className="pt-2">
                            <h4 className="text-xs font-black text-rose-600 uppercase tracking-wider mb-3 flex items-center gap-2">
                              Unpaid Accounts ({unpaid.length})
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                              {unpaid.map(o => <OrderCard key={o.id} o={o} />)}
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ) : (
        /* Staff single branch display */
        (staffPendingOrders.length > 0 || staffUnpaidOrders.length > 0) && (
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
            <h2 className="text-xl font-black text-slate-900 mb-4 flex items-center gap-2">
              <AlertCircle className="text-blue-600" size={22} /> Action Required ({branch.name})
            </h2>
            
            <div className="space-y-6">
              {staffPendingOrders.length > 0 && (
                <div>
                  <h3 className="text-xs font-black text-orange-600 uppercase tracking-wider mb-3 flex items-center gap-2">
                    Pending Deliveries / Pickups ({staffPendingOrders.length})
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {staffPendingOrders.map(o => <OrderCard key={o.id} o={o} />)}
                  </div>
                </div>
              )}

              {staffUnpaidOrders.length > 0 && (
                <div>
                  <h3 className="text-xs font-black text-rose-600 uppercase tracking-wider mb-3 flex items-center gap-2">
                    Unpaid Accounts ({staffUnpaidOrders.length})
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {staffUnpaidOrders.map(o => <OrderCard key={o.id} o={o} />)}
                  </div>
                </div>
              )}
            </div>
          </div>
        )
      )}

      {user?.role === 'admin' && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 mt-6">
          <h2 className="text-lg font-black text-slate-900 mb-4 flex items-center gap-2">
            <Coins className="text-amber-500" size={20} /> Today's Financial Summary
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-blue-50/50 p-5 rounded-2xl border border-blue-200/85 shadow-sm">
              <div className="text-blue-800 font-black uppercase tracking-wider text-xs sm:text-sm mb-2 flex items-center gap-1.5">
                <Archive size={16} /> Tanks Sold Today
              </div>
              <div className="text-4xl font-black text-slate-800">{totalTanks}</div>
            </div>
            
            <div className="bg-emerald-50/50 p-5 rounded-2xl border border-emerald-200/85 shadow-sm">
              <div className="text-emerald-800 font-black uppercase tracking-wider text-xs sm:text-sm mb-2 flex items-center gap-1.5">
                <TrendingUp size={16} /> Gross Earnings
              </div>
              <div className="text-4xl font-black text-emerald-700">₱{totalEarned.toLocaleString()}</div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {deliveryByBranch.map((entry) => {
          const pct = Math.min(100, Math.round((entry.count / goal) * 100))
          let colorClass: string
          let fillClass: string
          if (pct >= 100) { colorClass = 'bg-emerald-50'; fillClass = 'bg-emerald-500' }
          else if (pct >= 50) { colorClass = 'bg-amber-50'; fillClass = 'bg-amber-500' }
          else { colorClass = 'bg-red-50'; fillClass = 'bg-red-500' }

          return (
            <div key={entry.branch.id} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${entry.branch.color}`} />
                  <div className="font-bold text-slate-800">{entry.branch.name}</div>
                </div>
                <div className={`px-2 py-1 rounded-md text-xs font-bold ${colorClass} ${fillClass.replace('bg-', 'text-')}`}>
                  {pct}%
                </div>
              </div>
              
              <div className="mb-2 flex items-end justify-between">
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-black text-slate-800 leading-none">{entry.count}</span>
                  <span className="text-sm font-semibold text-slate-400">/ {goal} cylinders (11kg)</span>
                </div>
              </div>
              
              <div className="w-full bg-slate-100 rounded-full h-2 mb-2 overflow-hidden">
                <div className={`h-2 rounded-full ${fillClass} transition-all duration-500`} style={{ width: `${pct}%` }} />
              </div>
              <p className="text-[11px] font-semibold text-slate-400 flex items-center gap-1 uppercase tracking-wider">
                <Target size={12} /> Includes Deliveries & Pickups
              </p>
            </div>
          )
        })}
      </div>

    </div>
  )
}

export default Dashboard
