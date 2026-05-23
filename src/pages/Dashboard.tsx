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
  const { orders, getDeliveriesTodayByBranch, getOrdersToday, updateOrderStatus, updateOrderPaymentType, deleteOrder } = useOrders()
  const { prices, activeProducts } = usePrices()
  const [showPriceList, setShowPriceList] = useState(false)
  const [priceListBranchId, setPriceListBranchId] = useState(branch.id)
  const [dashboardFilter, setDashboardFilter] = useState<string>(user?.role === 'admin' ? 'all' : branch.id)
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState<string | null>(null)
  
  // Force re-render every minute to keep overdue tags fresh
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 60000)
    return () => clearInterval(interval)
  }, [])

  const deliveryByBranch = useMemo(() => getDeliveriesTodayByBranch(), [getDeliveriesTodayByBranch])

  // Calculate Today's Money — exclude cancelled orders
  const todayOrders = useMemo(() => getOrdersToday(), [getOrdersToday])
  const todayValidOrders = useMemo(() => todayOrders.filter(o => o.status !== 'cancelled'), [todayOrders])
  const totalEarned = useMemo(() => todayValidOrders.reduce((sum, o) => sum + o.total, 0), [todayValidOrders])
  const totalTanks = useMemo(() => todayValidOrders.reduce((sum, o) => sum + o.items.reduce((s, i) => s + i.qty, 0), 0), [todayValidOrders])

  const activeFilterBranchId = user?.role === 'admin' ? dashboardFilter : branch.id

  // Active Orders for this user — exclude cancelled orders entirely
  const activeOrders = useMemo(() => {
    let all = orders
    if (activeFilterBranchId !== 'all') {
      all = all.filter(o => o.branchId === activeFilterBranchId)
    }
    return all
      .filter(o => o.status !== 'cancelled' && (o.status === 'pending' || o.paymentType === 'credit'))
      .sort((a, b) => new Date(b.createdAtISO).getTime() - new Date(a.createdAtISO).getTime())
  }, [activeFilterBranchId, orders])

  const pendingOrders = activeOrders.filter(o => o.status === 'pending')
  const unpaidOrders = activeOrders.filter(o => o.status !== 'pending' && o.paymentType === 'credit')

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
    await deleteOrder(id)
    setConfirmDeleteOrderId(null)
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
            <h3 className="font-bold text-lg text-slate-800 leading-tight">{o.customerName}</h3>
            {o.isWholesale && (
              <span className="text-[9px] font-bold text-purple-600 bg-purple-100 px-1.5 py-0.5 rounded-full">W/S</span>
            )}
            {isOverdue && <span className="text-[9px] font-bold text-red-600 bg-red-100 px-1.5 py-0.5 rounded-full animate-pulse">OVERDUE</span>}
            {isWarning && <span className="text-[9px] font-bold text-orange-600 bg-orange-100 px-1.5 py-0.5 rounded-full">WAITING</span>}
          </div>
          <div className="flex items-center gap-3 text-xs font-semibold text-blue-600 mt-1.5">
            <span className="flex items-center gap-1"><Store size={12}/> {o.branchName}</span>
            <span className={`flex items-center gap-1 ${isOverdue ? 'text-red-500' : isWarning ? 'text-orange-500' : 'text-slate-400'}`}><Clock size={12}/> {new Date(o.createdAtISO).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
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
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">Status</label>
            <select 
              className="w-full text-sm font-bold bg-slate-100 text-slate-700 border-none rounded-lg py-2.5 px-3 focus:ring-0 cursor-pointer"
              value={o.status}
              onChange={(e) => handleStatusChange(o.id, e.target.value as OrderStatus)}
            >
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">Payment</label>
            <select 
              className={`w-full text-sm font-bold border-none rounded-lg py-2.5 px-3 focus:ring-0 cursor-pointer ${o.paymentType === 'credit' ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-700'}`}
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
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-2 gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-800">Welcome back, {user?.name.split(' ')[0]} 👋</h1>
          <p className="text-slate-500 font-medium">Here's the delivery quota for today across all branches.</p>
        </div>
        
        {/* Quick Price List Toggle */}
        <div className="flex gap-2 items-center shrink-0">
          {user?.role === 'admin' && (
            <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-xl border border-slate-200 shadow-sm h-full">
              <Store className="text-slate-400" size={16} />
              <select 
                className="bg-transparent border-none text-sm font-bold text-slate-700 focus:ring-0 cursor-pointer p-0 pr-4"
                value={dashboardFilter}
                onChange={(e) => setDashboardFilter(e.target.value)}
              >
                <option value="all">All Branches</option>
                {BRANCHES.map(b => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
          )}
          
          <button
            onClick={() => setShowPriceList(!showPriceList)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-all shrink-0 ${
              showPriceList
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 shadow-sm'
            }`}
          >
            <ClipboardList size={18} />
            {showPriceList ? 'Hide' : ''} Price List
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

      {/* Active Workflows */}
      {(pendingOrders.length > 0 || unpaidOrders.length > 0) && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <AlertCircle className="text-blue-500" size={20} /> Action Required
          </h2>
          
          <div className="space-y-6">
            {pendingOrders.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-orange-600 uppercase tracking-wider mb-3 flex items-center gap-2">
                  Pending Deliveries / Pickups ({pendingOrders.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {pendingOrders.map(o => <OrderCard key={o.id} o={o} />)}
                </div>
              </div>
            )}

            {unpaidOrders.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-rose-600 uppercase tracking-wider mb-3 flex items-center gap-2">
                  Unpaid Accounts ({unpaidOrders.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {unpaidOrders.map(o => <OrderCard key={o.id} o={o} />)}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {user?.role === 'admin' && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 mt-6">
          <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <Coins className="text-amber-500" size={20} /> Today's Financial Summary
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
              <div className="text-slate-500 font-bold uppercase tracking-wider text-xs mb-1 flex items-center gap-1">
                <Archive size={14} /> Tanks Sold Today
              </div>
              <div className="text-2xl font-black text-slate-800">{totalTanks}</div>
            </div>
            
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
              <div className="text-slate-500 font-bold uppercase tracking-wider text-xs mb-1 flex items-center gap-1">
                <TrendingUp size={14} /> Gross Earnings
              </div>
              <div className="text-2xl font-black text-emerald-600">₱{totalEarned.toLocaleString()}</div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {deliveryByBranch.map((entry) => {
          const pct = Math.min(100, Math.round((entry.count / goal) * 100))
          // Different colors based on progress
          let colorClass = 'bg-blue-accent'
          let fillClass = 'bg-blue-500'
          if (pct >= 100) { colorClass = 'bg-emerald-50'; fillClass = 'bg-emerald-500' }
          else if (pct >= 50) { colorClass = 'bg-amber-50'; fillClass = 'bg-amber-500' }
          else { colorClass = 'bg-red-50'; fillClass = 'bg-red-500' }

          return (
            <div key={entry.branch.id} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 flex flex-col justify-between hover:shadow-md transition-shadow">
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
                  <span className="text-sm font-semibold text-slate-400">/ {goal} items</span>
                </div>
              </div>
              
              <div className="w-full bg-slate-100 rounded-full h-2 mb-2 overflow-hidden">
                <div className={`h-2 rounded-full ${fillClass} transition-all duration-500`} style={{ width: `${pct}%` }} />
              </div>
              <p className="text-[11px] font-semibold text-slate-400 flex items-center gap-1 uppercase tracking-wider">
                <Target size={12} /> Excludes Pickups
              </p>
            </div>
          )
        })}
      </div>

    </div>
  )
}

export default Dashboard
