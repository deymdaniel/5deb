import { useState, useMemo, useEffect } from 'react'
import { useOrders, type OrderRecord } from '../context/OrdersContext'
import { useAuth } from '../context/AuthContext'
import { BRANCHES } from '../lib/branches'
import { 
  BarChart3, 
  Search, 
  Loader2, 
  Phone, 
  MapPin, 
  AlertTriangle, 
  Clock, 
  CheckCircle2, 
  Download, 
  ShieldAlert,
  Flame,
  UserCheck,
  ChevronDown
} from 'lucide-react'

// --- CYLINDER CATEGORY & HABIT ENGINE TYPES ---

export type TankCategory = '2.7kg' | '5kg' | '11kg' | '22kg/50kg' | 'other'

export const TANK_BASELINES: Record<TankCategory, { name: string; label: string; days: number }> = {
  '2.7kg': { name: '2.7kg Compact', label: '2.7kg Super Kalan', days: 14 },
  '5kg': { name: '5kg Standard', label: '5kg Standard Tank', days: 21 },
  '11kg': { name: '11kg Household', label: '11kg Roskas / Salpak', days: 35 },
  '22kg/50kg': { name: '22kg / 50kg Industrial', label: '22kg / 50kg Commercial', days: 12 },
  'other': { name: 'Other Products', label: 'Other Products', days: 30 }
}

export function getTankCategory(productId: string): TankCategory {
  if (productId === '2.7kg') return '2.7kg'
  if (productId === '5kg') return '5kg'
  if (productId === '11kg-roskas' || productId === '11kg-salpak') return '11kg'
  if (productId === '22kg' || productId === '50kg') return '22kg/50kg'
  return 'other'
}

export type CustomerTankStatus = {
  category: TankCategory
  categoryLabel: string
  lastOrderDate: Date
  daysSinceLast: number
  intervalDays: number
  isPersonalInterval: boolean
  expectedNextDate: Date
  daysOverdue: number
  status: 'overdue' | 'due_soon' | 'on_track' | 'dormant'
  orderCount: number
}

export type CustomerReorderRecord = {
  customerKey: string
  customerName: string
  phone: string
  address: string
  primaryBranchId: string
  primaryBranchName: string
  totalOrdersCount: number
  overallLastOrderDate: Date
  primaryTankCategory: TankCategory
  tankStatuses: CustomerTankStatus[]
  maxOverdueDays: number
  overallStatus: 'overdue' | 'due_soon' | 'on_track' | 'dormant'
  unpaidBalance: number
  unpaidOrderCount: number
}

export default function Reports() {
  const { fetchOrdersByDate } = useOrders()
  const { user } = useAuth()

  // Admin access guard check
  const isAdmin = user?.role === 'admin'

  // Component state
  const [isMounted, setIsMounted] = useState(false)
  const [rawReportOrders, setRawReportOrders] = useState<OrderRecord[]>([])
  const [loading, setLoading] = useState(true)

  // Filters state
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'overdue' | 'due_soon' | 'on_track' | 'dormant' | 'unpaid_only'>('all')
  const [branchFilter, setBranchFilter] = useState<string>('all')
  const [tankFilter, setTankFilter] = useState<string>('all')

  useEffect(() => {
    const timer = setTimeout(() => setIsMounted(true), 0)
    return () => clearTimeout(timer)
  }, [])

  // Fetch past 180 days of order history for deep customer habit tracking
  useEffect(() => {
    if (!isMounted || !isAdmin) return

    let active = true
    const fetchData = async () => {
      setLoading(true)
      try {
        const fetchEnd = new Date()
        const fetchStart = new Date()
        fetchStart.setDate(fetchEnd.getDate() - 180) // 6 months of historical data

        const fetched = await fetchOrdersByDate(fetchStart.toISOString(), fetchEnd.toISOString(), 'all')
        if (active) {
          setRawReportOrders(fetched)
        }
      } catch (err) {
        console.error('Error fetching order history for reports:', err)
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    fetchData()
    return () => {
      active = false
    }
  }, [fetchOrdersByDate, isMounted, isAdmin])

  // --- MULTI-TANK PER-CUSTOMER REORDER CALCULATIONS ---
  const customerRecords = useMemo(() => {
    if (rawReportOrders.length === 0) return []

    const today = new Date()

    // 1. Group orders by normalized customer name
    const grouped: Record<string, {
      customerName: string
      phone: string
      address: string
      branchId: string
      branchName: string
      unpaidBalance: number
      unpaidOrderCount: number
      orders: { date: Date; branchId: string; branchName: string; items: OrderRecord['items'] }[]
    }> = {}

    rawReportOrders.forEach(o => {
      if (o.status === 'cancelled') return
      const nameKey = o.customerName.trim().toLowerCase()
      if (!nameKey) return

      if (!grouped[nameKey]) {
        grouped[nameKey] = {
          customerName: o.customerName.trim(),
          phone: o.customerPhone?.trim() || '',
          address: o.customerAddress?.trim() || '',
          branchId: o.branchId,
          branchName: o.branchName,
          unpaidBalance: 0,
          unpaidOrderCount: 0,
          orders: []
        }
      }

      // Track open credit / unpaid order total
      if (o.paymentType === 'credit') {
        grouped[nameKey].unpaidBalance += (o.total || 0)
        grouped[nameKey].unpaidOrderCount += 1
      }

      // Update phone/address if currently empty but present on newer order
      if (!grouped[nameKey].phone && o.customerPhone?.trim()) {
        grouped[nameKey].phone = o.customerPhone.trim()
      }
      if (!grouped[nameKey].address && o.customerAddress?.trim()) {
        grouped[nameKey].address = o.customerAddress.trim()
      }

      grouped[nameKey].orders.push({
        date: new Date(o.createdAtISO),
        branchId: o.branchId,
        branchName: o.branchName,
        items: o.items || []
      })
    })

    // 2. Process each customer's multi-tank habit profile
    const records: CustomerReorderRecord[] = []

    Object.entries(grouped).forEach(([customerKey, data]) => {
      // Sort orders from oldest to newest
      data.orders.sort((a, b) => a.date.getTime() - b.date.getTime())

      const overallLastOrderDate = data.orders[data.orders.length - 1].date
      const lastBranchId = data.orders[data.orders.length - 1].branchId
      const lastBranchName = data.orders[data.orders.length - 1].branchName

      // Group orders per tank category
      const tankOrdersMap: Partial<Record<TankCategory, Date[]>> = {}
      const tankQtyCounts: Partial<Record<TankCategory, number>> = {}

      data.orders.forEach(ord => {
        ord.items.forEach(item => {
          const cat = getTankCategory(item.productId)
          if (!tankOrdersMap[cat]) {
            tankOrdersMap[cat] = []
            tankQtyCounts[cat] = 0
          }
          tankOrdersMap[cat]!.push(ord.date)
          tankQtyCounts[cat]! += item.qty
        })
      })

      // Determine primary tank size category (by total quantity ordered)
      let primaryTankCategory: TankCategory = '11kg'
      let maxQty = -1
      Object.entries(tankQtyCounts).forEach(([catKey, qty]) => {
        if (qty > maxQty) {
          maxQty = qty
          primaryTankCategory = catKey as TankCategory
        }
      })

      // Calculate status per tank category
      const tankStatuses: CustomerTankStatus[] = []

      Object.entries(tankOrdersMap).forEach(([catKey, dates]) => {
        const cat = catKey as TankCategory
        if (!dates || dates.length === 0) return

        // Sort dates ascending
        dates.sort((a, b) => a.getTime() - b.getTime())

        const lastOrderDate = dates[dates.length - 1]
        const daysSinceLast = Math.max(0, Math.floor((today.getTime() - lastOrderDate.getTime()) / (1000 * 60 * 60 * 24)))

        let intervalDays = TANK_BASELINES[cat].days
        let isPersonalInterval = false

        if (dates.length >= 2) {
          let totalGaps = 0
          for (let i = 1; i < dates.length; i++) {
            const gapMs = dates[i].getTime() - dates[i - 1].getTime()
            totalGaps += gapMs / (1000 * 60 * 60 * 24)
          }
          const avgGap = totalGaps / (dates.length - 1)
          if (avgGap >= 2) {
            intervalDays = Math.round(avgGap)
            isPersonalInterval = true
          }
        }

        const expectedNextDate = new Date(lastOrderDate.getTime() + intervalDays * 24 * 60 * 60 * 1000)
        const diffDays = Math.ceil((today.getTime() - expectedNextDate.getTime()) / (1000 * 60 * 60 * 24))
        const daysOverdue = Math.max(0, diffDays)

        let status: CustomerTankStatus['status'] = 'on_track'
        if (diffDays > 30) {
          status = 'dormant'
        } else if (diffDays > 0) {
          status = 'overdue'
        } else if (diffDays >= -3) {
          status = 'due_soon'
        }

        tankStatuses.push({
          category: cat,
          categoryLabel: TANK_BASELINES[cat].label,
          lastOrderDate,
          daysSinceLast,
          intervalDays,
          isPersonalInterval,
          expectedNextDate,
          daysOverdue,
          status,
          orderCount: dates.length
        })
      })

      if (tankStatuses.length === 0) return

      // Determine overall customer status & max overdue days
      const maxOverdueDays = Math.max(...tankStatuses.map(s => s.daysOverdue))
      const hasOverdue = tankStatuses.some(s => s.status === 'overdue')
      const hasDueSoon = tankStatuses.some(s => s.status === 'due_soon')
      const allDormant = tankStatuses.every(s => s.status === 'dormant')

      let overallStatus: CustomerReorderRecord['overallStatus'] = 'on_track'
      if (hasOverdue) overallStatus = 'overdue'
      else if (hasDueSoon) overallStatus = 'due_soon'
      else if (allDormant) overallStatus = 'dormant'

      records.push({
        customerKey,
        customerName: data.customerName,
        phone: data.phone,
        address: data.address,
        primaryBranchId: lastBranchId,
        primaryBranchName: lastBranchName,
        totalOrdersCount: data.orders.length,
        overallLastOrderDate,
        primaryTankCategory,
        tankStatuses,
        maxOverdueDays,
        overallStatus,
        unpaidBalance: data.unpaidBalance,
        unpaidOrderCount: data.unpaidOrderCount
      })
    })

    // Sort by priority: Overdue first (highest overdue days), then Due Soon, then On Track, then Dormant
    const statusPriority = { overdue: 1, due_soon: 2, on_track: 3, dormant: 4 }
    return records.sort((a, b) => {
      const pA = statusPriority[a.overallStatus]
      const pB = statusPriority[b.overallStatus]
      if (pA !== pB) return pA - pB
      return b.maxOverdueDays - a.maxOverdueDays
    })
  }, [rawReportOrders])

  // Filtered customer records
  const filteredRecords = useMemo(() => {
    return customerRecords.filter(rec => {
      // Branch filter
      if (branchFilter !== 'all' && rec.primaryBranchId !== branchFilter) return false

      // Status filter
      if (statusFilter === 'unpaid_only') {
        if (rec.unpaidBalance <= 0) return false
      } else if (statusFilter !== 'all' && rec.overallStatus !== statusFilter) {
        return false
      }

      // Tank Category filter
      if (tankFilter !== 'all') {
        const hasTank = rec.tankStatuses.some(ts => ts.category === tankFilter)
        if (!hasTank) return false
      }

      // Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase()
        const nameMatch = rec.customerName.toLowerCase().includes(q)
        const phoneMatch = rec.phone.includes(q)
        const addrMatch = rec.address.toLowerCase().includes(q)
        if (!nameMatch && !phoneMatch && !addrMatch) return false
      }

      return true
    })
  }, [customerRecords, branchFilter, statusFilter, tankFilter, searchQuery])

  // Aggregate KPI stats
  const kpis = useMemo(() => {
    const overdueCount = customerRecords.filter(r => r.overallStatus === 'overdue').length
    const dueSoonCount = customerRecords.filter(r => r.overallStatus === 'due_soon').length
    const onTrackCount = customerRecords.filter(r => r.overallStatus === 'on_track').length
    const dormantCount = customerRecords.filter(r => r.overallStatus === 'dormant').length
    const unpaidCount = customerRecords.filter(r => r.unpaidBalance > 0).length
    const totalCount = customerRecords.length

    return {
      overdueCount,
      dueSoonCount,
      onTrackCount,
      dormantCount,
      unpaidCount,
      totalCount
    }
  }, [customerRecords])

  // CSV Export handler
  const handleExportCSV = () => {
    const headers = ['Customer Name', 'Phone Number', 'Primary Branch', 'Primary Tank', 'Overall Status', 'Unpaid Balance', 'Max Days Overdue', 'Tank Breakdowns']
    const rows = filteredRecords.map(r => {
      const breakdownStr = r.tankStatuses.map(ts => `${ts.categoryLabel} (${ts.status.toUpperCase()}, ${ts.daysSinceLast}d ago)`).join('; ')
      return [
        `"${r.customerName.replace(/"/g, '""')}"`,
        `"${r.phone}"`,
        `"${r.primaryBranchName}"`,
        `"${TANK_BASELINES[r.primaryTankCategory].name}"`,
        `"${r.overallStatus.toUpperCase()}"`,
        r.unpaidBalance,
        r.maxOverdueDays,
        `"${breakdownStr.replace(/"/g, '""')}"`
      ]
    })

    const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.setAttribute('href', url)
    link.setAttribute('download', `5deb-customer-reorder-report-${new Date().toLocaleDateString('en-CA')}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // --- NON-ADMIN ACCESS DENIED GUARD ---
  if (!isAdmin) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-full bg-red-100 text-red-600 flex items-center justify-center mb-4 shadow-xs">
          <ShieldAlert size={32} />
        </div>
        <h2 className="text-2xl font-black text-slate-800 tracking-tight">Admin Access Required</h2>
        <p className="text-slate-500 font-semibold max-w-sm mt-2 leading-relaxed">
          The Customer Reorder & Retention Center contains restricted business intelligence and is accessible only to Administrators.
        </p>
      </div>
    )
  }

  if (!isMounted || loading) {
    return (
      <div className="min-h-[400px] flex flex-col items-center justify-center gap-3">
        <Loader2 className="animate-spin text-blue-600" size={36} />
        <p className="text-slate-500 font-bold text-sm">Analyzing customer reorder habits & cylinder cycles...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 pb-12">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <BarChart3 className="text-blue-600 shrink-0" size={32} /> Customer Reorder Hub
          </h1>
          <p className="text-slate-500 font-bold text-sm md:text-base mt-1">
            Track cylinder reorder habits, identify overdue refills, and prevent customer churn.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs md:text-sm rounded-xl transition-all cursor-pointer shadow-xs active:scale-95 shrink-0"
        >
          <Download size={16} /> Export CSV Report
        </button>
      </div>

      {/* HERO KPI SUMMARY CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        
        {/* Overdue Card */}
        <div 
          onClick={() => setStatusFilter(statusFilter === 'overdue' ? 'all' : 'overdue')}
          className={`p-4 md:p-5 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === 'overdue' 
              ? 'bg-rose-50 border-rose-300 ring-2 ring-rose-500/30' 
              : 'bg-white border-slate-200 hover:border-rose-300 shadow-2xs'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-rose-700 uppercase tracking-wider">Overdue Refills</span>
            <div className="w-8 h-8 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center">
              <AlertTriangle size={18} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">{kpis.overdueCount}</span>
            <span className="text-xs font-bold text-rose-600">Customers</span>
          </div>
          <p className="text-xs font-bold text-slate-500 mt-1">Past expected reorder date</p>
        </div>

        {/* Due Soon Card */}
        <div 
          onClick={() => setStatusFilter(statusFilter === 'due_soon' ? 'all' : 'due_soon')}
          className={`p-4 md:p-5 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === 'due_soon' 
              ? 'bg-amber-50 border-amber-300 ring-2 ring-amber-500/30' 
              : 'bg-white border-slate-200 hover:border-amber-300 shadow-2xs'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-amber-700 uppercase tracking-wider">Due This Week</span>
            <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center">
              <Clock size={18} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">{kpis.dueSoonCount}</span>
            <span className="text-xs font-bold text-amber-600">Customers</span>
          </div>
          <p className="text-xs font-bold text-slate-500 mt-1">Expected within 3 days</p>
        </div>

        {/* On Track Card */}
        <div 
          onClick={() => setStatusFilter(statusFilter === 'on_track' ? 'all' : 'on_track')}
          className={`p-4 md:p-5 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === 'on_track' 
              ? 'bg-emerald-50 border-emerald-300 ring-2 ring-emerald-500/30' 
              : 'bg-white border-slate-200 hover:border-emerald-300 shadow-2xs'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-emerald-700 uppercase tracking-wider">On Track</span>
            <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 size={18} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">{kpis.onTrackCount}</span>
            <span className="text-xs font-bold text-emerald-600">Customers</span>
          </div>
          <p className="text-xs font-bold text-slate-500 mt-1">Active within normal cycle</p>
        </div>

        {/* Dormant Card */}
        <div 
          onClick={() => setStatusFilter(statusFilter === 'dormant' ? 'all' : 'dormant')}
          className={`p-4 md:p-5 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === 'dormant' 
              ? 'bg-slate-100 border-slate-400 ring-2 ring-slate-500/30' 
              : 'bg-white border-slate-200 hover:border-slate-300 shadow-2xs'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-slate-600 uppercase tracking-wider">Inactive / Dormant</span>
            <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center">
              <UserCheck size={18} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">{kpis.dormantCount}</span>
            <span className="text-xs font-bold text-slate-500">Customers</span>
          </div>
          <p className="text-xs font-bold text-slate-500 mt-1">&gt;30 days past expected date</p>
        </div>

      </div>

      {/* SEARCH & FILTER CONTROLS PANEL */}
      <div className="bg-white p-4 md:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
        
        {/* Top row: Search Bar & Branch Dropdown */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          
          {/* Search Bar */}
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Search customer by name, phone, or address..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 text-xs md:text-sm font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all placeholder:text-slate-400"
            />
          </div>

          {/* Branch Filter Dropdown */}
          <div className="relative w-full md:w-48">
            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="w-full appearance-none bg-slate-50 border border-slate-200 rounded-xl py-2.5 pl-3.5 pr-9 text-xs md:text-sm font-extrabold text-slate-800 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none cursor-pointer"
            >
              <option value="all">All Branches</option>
              {BRANCHES.map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>

        </div>

        {/* Bottom row: Filter Pills for Status & Tank Category */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
          
          {/* Status Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-slate-400 uppercase mr-1">Status:</span>
            {[
              { key: 'all', label: 'All' },
              { key: 'overdue', label: '🔴 Overdue' },
              { key: 'due_soon', label: '🟡 Due Soon' },
              { key: 'on_track', label: '🟢 On Track' },
              { key: 'dormant', label: '⚪ Inactive' },
              { key: 'unpaid_only', label: `⚠️ Unpaid (${kpis.unpaidCount})` },
            ].map(btn => (
              <button
                key={btn.key}
                onClick={() => setStatusFilter(btn.key as any)}
                className={`px-3 py-1.5 text-xs font-extrabold rounded-lg transition-colors cursor-pointer ${
                  statusFilter === btn.key 
                    ? btn.key === 'unpaid_only' ? 'bg-amber-600 text-white shadow-2xs' : 'bg-slate-900 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          {/* Tank Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-slate-400 uppercase mr-1">Tank:</span>
            {[
              { key: 'all', label: 'All Tanks' },
              { key: '11kg', label: '11kg' },
              { key: '2.7kg', label: '2.7kg' },
              { key: '5kg', label: '5kg' },
              { key: '22kg/50kg', label: '22/50kg' },
            ].map(btn => (
              <button
                key={btn.key}
                onClick={() => setTankFilter(btn.key)}
                className={`px-3 py-1.5 text-xs font-extrabold rounded-lg transition-colors cursor-pointer ${
                  tankFilter === btn.key 
                    ? 'bg-blue-600 text-white shadow-2xs' 
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

        </div>

      </div>

      {/* CYLINDER BASELINE REFERENCE INFOBAR */}
      <div className="bg-blue-50/60 border border-blue-200/70 p-3.5 rounded-xl flex items-center gap-3 text-xs font-bold text-blue-900">
        <Flame className="text-blue-600 shrink-0" size={18} />
        <div className="flex-1 flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="font-extrabold">Cylinder Consumption Baselines:</span>
          <span>2.7kg: <span className="underline decoration-blue-300">~14 days</span></span>
          <span>5kg: <span className="underline decoration-blue-300">~21 days</span></span>
          <span>11kg: <span className="underline decoration-blue-300">~35 days</span></span>
          <span>22kg/50kg: <span className="underline decoration-blue-300">~12 days</span></span>
        </div>
      </div>

      {/* ACTIONABLE CUSTOMER REORDER LIST (MOBILE & DESKTOP VIEWS) */}
      
      {filteredRecords.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center flex flex-col items-center justify-center gap-3">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center">
            <UserCheck size={24} />
          </div>
          <h3 className="text-lg font-black text-slate-800">No matching customers found</h3>
          <p className="text-slate-500 font-semibold text-xs max-w-sm">
            Try adjusting your search criteria or filter pills to view more customer reorder records.
          </p>
        </div>
      ) : (
        <>
          {/* MOBILE CARD VIEW (< md breakpoint) */}
          <div className="block md:hidden space-y-3">
            {filteredRecords.map(rec => (
              <div 
                key={rec.customerKey}
                className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3"
              >
                {/* Top row: Customer Name & Overall Status Badge */}
                <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <div>
                    <h3 className="text-base font-black text-slate-900 tracking-tight">{rec.customerName}</h3>
                    <span className="inline-block mt-0.5 px-2 py-0.5 bg-slate-100 text-slate-700 font-extrabold text-[10px] rounded-md">
                      {rec.primaryBranchName}
                    </span>
                  </div>

                  {/* Status Badge */}
                  {rec.overallStatus === 'overdue' && (
                    <span className="px-2.5 py-1 bg-rose-100 text-rose-700 font-black text-xs rounded-lg flex items-center gap-1 shrink-0">
                      🔴 {rec.maxOverdueDays}d Overdue
                    </span>
                  )}
                  {rec.overallStatus === 'due_soon' && (
                    <span className="px-2.5 py-1 bg-amber-100 text-amber-800 font-black text-xs rounded-lg flex items-center gap-1 shrink-0">
                      🟡 Due Soon
                    </span>
                  )}
                  {rec.overallStatus === 'on_track' && (
                    <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 font-black text-xs rounded-lg flex items-center gap-1 shrink-0">
                      🟢 On Track
                    </span>
                  )}
                  {rec.overallStatus === 'dormant' && (
                    <span className="px-2.5 py-1 bg-slate-100 text-slate-600 font-black text-xs rounded-lg flex items-center gap-1 shrink-0">
                      ⚪ Inactive
                    </span>
                  )}
                </div>

                {/* Contact Information */}
                <div className="space-y-1 text-xs font-bold text-slate-600">
                  {rec.phone ? (
                    <div className="flex items-center gap-1.5 text-slate-800 font-extrabold">
                      <Phone size={14} className="text-blue-600 shrink-0" />
                      <span>{rec.phone}</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-slate-400 italic">
                      <Phone size={14} className="shrink-0" />
                      <span>No phone number provided</span>
                    </div>
                  )}

                  {rec.address && (
                    <div className="flex items-center gap-1.5 text-slate-500">
                      <MapPin size={14} className="shrink-0 text-slate-400" />
                      <span className="truncate">{rec.address}</span>
                    </div>
                  )}
                </div>

                {/* Unpaid Balance Alert Banner */}
                {rec.unpaidBalance > 0 && (
                  <div className="bg-amber-50 border border-amber-200/90 p-2.5 rounded-xl flex items-center justify-between text-xs font-bold text-amber-900">
                    <span className="flex items-center gap-1.5 font-extrabold text-amber-800">
                      <AlertTriangle size={14} className="text-amber-600 shrink-0" />
                      Unpaid Credit ({rec.unpaidOrderCount} {rec.unpaidOrderCount === 1 ? 'order' : 'orders'})
                    </span>
                    <span className="font-black text-amber-950 text-sm">₱{rec.unpaidBalance.toLocaleString()}</span>
                  </div>
                )}

                {/* Multi-Tank Cylinder Breakdowns */}
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <span className="text-[11px] font-black uppercase text-slate-400 tracking-wider block">
                    Cylinder Reorder Cycles ({rec.tankStatuses.length})
                  </span>

                  <div className="space-y-2">
                    {rec.tankStatuses.map(ts => (
                      <div 
                        key={ts.category}
                        className={`p-2.5 rounded-xl border text-xs flex flex-col gap-1 ${
                          ts.status === 'overdue' ? 'bg-rose-50/70 border-rose-200 text-rose-950' :
                          ts.status === 'due_soon' ? 'bg-amber-50/70 border-amber-200 text-amber-950' :
                          ts.status === 'dormant' ? 'bg-slate-50 border-slate-200 text-slate-600' :
                          'bg-emerald-50/50 border-emerald-200 text-emerald-950'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-black flex items-center gap-1.5">
                            <Flame size={14} className="text-blue-600" /> {ts.categoryLabel}
                          </span>
                          <span className="font-extrabold text-[11px]">
                            {ts.status === 'overdue' ? `🔴 Overdue by ${ts.daysOverdue}d` :
                             ts.status === 'due_soon' ? '🟡 Expected within 3d' :
                             ts.status === 'dormant' ? '⚪ Long Inactive' : '🟢 On Track'}
                          </span>
                        </div>

                        <div className="flex justify-between text-[11px] font-bold text-slate-500 mt-0.5">
                          <span>Last order: {ts.daysSinceLast} days ago</span>
                          <span>Cycle: ~{ts.intervalDays}d {ts.isPersonalInterval ? '(Personal)' : '(Baseline)'}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            ))}
          </div>

          {/* DESKTOP TABLE VIEW (≥ md breakpoint) */}
          <div className="hidden md:block bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-black uppercase tracking-wider text-[11px]">
                    <th className="py-3.5 px-4">Customer</th>
                    <th className="py-3.5 px-4">Phone Number</th>
                    <th className="py-3.5 px-4">Branch</th>
                    <th className="py-3.5 px-4">Overall Status</th>
                    <th className="py-3.5 px-4">Cylinder Breakdowns &amp; Reorder Cycles</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-bold text-slate-800">
                  {filteredRecords.map(rec => (
                    <tr key={rec.customerKey} className="hover:bg-slate-50/60 transition-colors">
                      
                      {/* Customer Name, Address & Unpaid Credit Badge */}
                      <td className="py-3.5 px-4 align-top">
                        <div className="font-black text-slate-900 text-sm">{rec.customerName}</div>
                        {rec.address && (
                          <div className="text-[11px] text-slate-400 font-medium flex items-center gap-1 mt-0.5 max-w-xs truncate">
                            <MapPin size={12} className="shrink-0" /> {rec.address}
                          </div>
                        )}
                        <div className="text-[10px] font-extrabold text-slate-400 mt-1">
                          {rec.totalOrdersCount} total orders logged
                        </div>
                      </td>

                      {/* Phone Number & Unpaid Credit Badge */}
                      <td className="py-3.5 px-4 align-top space-y-1">
                        {rec.phone ? (
                          <span className="font-extrabold text-slate-900 flex items-center gap-1.5 bg-slate-100 px-2.5 py-1 rounded-lg w-fit">
                            <Phone size={13} className="text-blue-600" /> {rec.phone}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-normal italic block">--</span>
                        )}

                        {rec.unpaidBalance > 0 && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-amber-100 text-amber-900 font-black text-[11px] rounded-md border border-amber-300">
                            <AlertTriangle size={12} className="text-amber-700 shrink-0" /> ₱{rec.unpaidBalance.toLocaleString()} Unpaid
                          </span>
                        )}
                      </td>

                      {/* Primary Branch */}
                      <td className="py-3.5 px-4 align-top">
                        <span className="px-2.5 py-1 bg-slate-100 text-slate-700 font-extrabold text-xs rounded-lg inline-block">
                          {rec.primaryBranchName}
                        </span>
                      </td>

                      {/* Overall Status */}
                      <td className="py-3.5 px-4 align-top">
                        {rec.overallStatus === 'overdue' && (
                          <span className="px-3 py-1 bg-rose-100 text-rose-700 font-black text-xs rounded-lg inline-flex items-center gap-1">
                            🔴 {rec.maxOverdueDays}d Overdue
                          </span>
                        )}
                        {rec.overallStatus === 'due_soon' && (
                          <span className="px-3 py-1 bg-amber-100 text-amber-800 font-black text-xs rounded-lg inline-flex items-center gap-1">
                            🟡 Due Soon
                          </span>
                        )}
                        {rec.overallStatus === 'on_track' && (
                          <span className="px-3 py-1 bg-emerald-100 text-emerald-800 font-black text-xs rounded-lg inline-flex items-center gap-1">
                            🟢 On Track
                          </span>
                        )}
                        {rec.overallStatus === 'dormant' && (
                          <span className="px-3 py-1 bg-slate-100 text-slate-600 font-black text-xs rounded-lg inline-flex items-center gap-1">
                            ⚪ Inactive
                          </span>
                        )}
                      </td>

                      {/* Multi-tank Breakdowns */}
                      <td className="py-3.5 px-4 align-top space-y-1.5">
                        {rec.tankStatuses.map(ts => (
                          <div 
                            key={ts.category}
                            className={`p-2 rounded-xl border text-xs flex items-center justify-between gap-3 ${
                              ts.status === 'overdue' ? 'bg-rose-50/70 border-rose-200 text-rose-950' :
                              ts.status === 'due_soon' ? 'bg-amber-50/70 border-amber-200 text-amber-950' :
                              ts.status === 'dormant' ? 'bg-slate-50 border-slate-200 text-slate-600' :
                              'bg-emerald-50/50 border-emerald-200 text-emerald-950'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-black text-slate-900">{ts.categoryLabel}:</span>
                              <span className="text-[11px] font-bold text-slate-600">
                                Last bought {ts.daysSinceLast}d ago (Cycle: ~{ts.intervalDays}d)
                              </span>
                            </div>

                            <span className="font-black text-[11px] shrink-0">
                              {ts.status === 'overdue' ? `🔴 ${ts.daysOverdue}d Overdue` :
                               ts.status === 'due_soon' ? '🟡 Expected Soon' :
                               ts.status === 'dormant' ? '⚪ Inactive' : '🟢 On Track'}
                            </span>
                          </div>
                        ))}
                      </td>

                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

    </div>
  )
}
