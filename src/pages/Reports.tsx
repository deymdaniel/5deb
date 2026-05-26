import { useState, useMemo, useEffect } from 'react'
import { useOrders, type OrderRecord } from '../context/OrdersContext'
import { usePrices } from '../context/PricesContext'
import { BRANCHES } from '../lib/branches'
import { 
  BarChart3, 
  TrendingUp, 
  Calendar, 
  Users, 
  Clock, 
  CalendarDays, 
  Phone, 
  Sparkles,
  ChevronDown,
  Info,
  Loader2
} from 'lucide-react'
import { 
  ResponsiveContainer, 
  ComposedChart, 
  BarChart, 
  Bar, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  Cell 
} from 'recharts'

export default function Reports() {
  const { fetchOrdersByDate } = useOrders()
  const { activeProducts } = usePrices()

  // State
  const [isMounted, setIsMounted] = useState(false)
  const [branchFilter, setBranchFilter] = useState<string>('all')
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d' | 'custom'>('30d')

  // Reorder habits filters
  const [reorderProductFilter, setReorderProductFilter] = useState<string>('all')
  const [reorderExcludeWholesale, setReorderExcludeWholesale] = useState<boolean>(true)
  const [reorderMinDaysFilter, setReorderMinDaysFilter] = useState<number>(3)

  // Calculate default dates for 30d preset on initial load
  const initialDates = useMemo(() => {
    const end = new Date()
    const start = new Date()
    start.setDate(end.getDate() - 29)
    return {
      start: start.toLocaleDateString('en-CA'),
      end: end.toLocaleDateString('en-CA')
    }
  }, [])

  const [startDate, setStartDate] = useState<string>(initialDates.start)
  const [endDate, setEndDate] = useState<string>(initialDates.end)

  // Report database query states
  const [rawReportOrders, setRawReportOrders] = useState<OrderRecord[]>([])
  const [loading, setLoading] = useState(true)

  // Handle Preset Click
  const handlePresetSelect = (preset: '7d' | '30d' | '90d') => {
    setTimeRange(preset)
    const end = new Date()
    const start = new Date()
    if (preset === '7d') start.setDate(end.getDate() - 6)
    else if (preset === '30d') start.setDate(end.getDate() - 29)
    else if (preset === '90d') start.setDate(end.getDate() - 89)
    setStartDate(start.toLocaleDateString('en-CA'))
    setEndDate(end.toLocaleDateString('en-CA'))
  }

  useEffect(() => {
    const timer = setTimeout(() => setIsMounted(true), 0)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (!isMounted) return

    let active = true
    const fetchData = async () => {
      setLoading(true)
      try {
        const currentStart = new Date(startDate)
        currentStart.setHours(0, 0, 0, 0)
        const currentEnd = new Date(endDate)
        currentEnd.setHours(23, 59, 59, 999)

        const diffTime = Math.abs(currentEnd.getTime() - currentStart.getTime())
        const prevStart = new Date(currentStart.getTime() - diffTime - 1)

        const reorderStart = new Date()
        reorderStart.setDate(reorderStart.getDate() - 180)

        // Fetch from whichever is older (prevStart or reorderStart) to cover both comparison and reorder habits
        const fetchStart = new Date(Math.min(prevStart.getTime(), reorderStart.getTime()))
        const fetchEnd = new Date(Math.max(currentEnd.getTime(), Date.now()))

        const fetched = await fetchOrdersByDate(fetchStart.toISOString(), fetchEnd.toISOString(), 'all')
        if (active) {
          setRawReportOrders(fetched)
        }
      } catch (err) {
        console.error("Error fetching report data:", err)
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
  }, [startDate, endDate, fetchOrdersByDate, isMounted])

  // Handle manual date change
  const handleDateChange = (type: 'start' | 'end', val: string) => {
    setTimeRange('custom')
    if (type === 'start') {
      setStartDate(val)
    } else {
      setEndDate(val)
    }
  }

  // Days in range calculation
  const daysInRange = useMemo(() => {
    const start = new Date(startDate)
    const end = new Date(endDate)
    const diffTime = Math.abs(end.getTime() - start.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return diffDays + 1 || 1
  }, [startDate, endDate])

  // Filtered Orders for the current period
  const filteredOrders = useMemo(() => {
    return rawReportOrders.filter(o => {
      // Branch filter
      if (branchFilter !== 'all' && o.branchId !== branchFilter) return false
      
      // Date filter
      const oDate = new Date(o.createdAtISO)
      const start = new Date(startDate)
      start.setHours(0, 0, 0, 0)
      const end = new Date(endDate)
      end.setHours(23, 59, 59, 999)
      
      return oDate >= start && oDate <= end
    })
  }, [rawReportOrders, branchFilter, startDate, endDate])

  // Previous Period Orders (for comparison calculations)
  const previousPeriodOrders = useMemo(() => {
    const currentStart = new Date(startDate)
    currentStart.setHours(0, 0, 0, 0)
    const currentEnd = new Date(endDate)
    currentEnd.setHours(23, 59, 59, 999)
    
    const diffTime = Math.abs(currentEnd.getTime() - currentStart.getTime())
    
    // Previous period ends 1ms before currentStart, goes back diffTime
    const prevEnd = new Date(currentStart.getTime() - 1)
    const prevStart = new Date(currentStart.getTime() - diffTime - 1)
    
    return rawReportOrders.filter(o => {
      if (branchFilter !== 'all' && o.branchId !== branchFilter) return false
      const oDate = new Date(o.createdAtISO)
      return oDate >= prevStart && oDate <= prevEnd
    })
  }, [rawReportOrders, branchFilter, startDate, endDate])

  // --- STATS COMPUTATION ---
  const stats = useMemo(() => {
    // Current period metrics
    const nonCancelled = filteredOrders.filter(o => o.status !== 'cancelled')
    const totalRevenue = nonCancelled.reduce((sum, o) => sum + o.total, 0)
    const totalTanks = nonCancelled.reduce((sum, o) => {
      return sum + o.items.reduce((itemSum, item) => itemSum + item.qty, 0)
    }, 0)
    const avgDailyRevenue = totalRevenue / daysInRange

    // Previous period metrics
    const prevNonCancelled = previousPeriodOrders.filter(o => o.status !== 'cancelled')
    const prevRevenue = prevNonCancelled.reduce((sum, o) => sum + o.total, 0)
    
    // Percentage growth calculation
    let revenueGrowthPercent = 0
    if (prevRevenue > 0) {
      revenueGrowthPercent = ((totalRevenue - prevRevenue) / prevRevenue) * 100
    } else if (totalRevenue > 0) {
      revenueGrowthPercent = 100 // 100% growth if prev was 0
    }

    return {
      totalRevenue,
      totalTanks,
      avgDailyRevenue,
      revenueGrowthPercent,
      prevRevenue
    }
  }, [filteredOrders, previousPeriodOrders, daysInRange])

  // --- SECTION 1 CHART: Daily trends ---
  const chartData = useMemo(() => {
    const data: { dateLabel: string; revenue: number; volume: number }[] = []
    const start = new Date(startDate)
    const end = new Date(endDate)
    
    // Group filtered orders by date string YYYY-MM-DD
    const ordersByDate: Record<string, { revenue: number; volume: number }> = {}
    filteredOrders.forEach(o => {
      if (o.status === 'cancelled') return
      const dateStr = new Date(o.createdAtISO).toLocaleDateString('en-CA')
      if (!ordersByDate[dateStr]) {
        ordersByDate[dateStr] = { revenue: 0, volume: 0 }
      }
      ordersByDate[dateStr].revenue += o.total
      ordersByDate[dateStr].volume += o.items.reduce((sum, item) => sum + item.qty, 0)
    })
    
    // Generate an entry for every single calendar day in the range
    const current = new Date(start)
    while (current <= end) {
      const dateStr = current.toLocaleDateString('en-CA')
      const formattedLabel = current.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      const dayData = ordersByDate[dateStr] || { revenue: 0, volume: 0 }
      data.push({
        dateLabel: formattedLabel,
        revenue: dayData.revenue,
        volume: dayData.volume
      })
      current.setDate(current.getDate() + 1)
    }
    return data
  }, [filteredOrders, startDate, endDate])

  // --- SECTION 2 CHARTS: Peak Demand ---
  
  // Weekly averages
  const weekdayData = useMemo(() => {
    const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    
    // Count exact number of each weekday in date range
    const weekdayCounts = [0, 0, 0, 0, 0, 0, 0]
    const current = new Date(startDate)
    const end = new Date(endDate)
    while (current <= end) {
      weekdayCounts[current.getDay()] += 1
      current.setDate(current.getDate() + 1)
    }
    
    // Aggregate 11kg cylinder counts (Roskas & Salpak) per weekday
    const cylinderCounts = [0, 0, 0, 0, 0, 0, 0]
    filteredOrders.forEach(o => {
      if (o.status === 'cancelled') return
      const day = new Date(o.createdAtISO).getDay()
      const qty11kg = o.items
        .filter(item => item.productId === '11kg-roskas' || item.productId === '11kg-salpak')
        .reduce((sum, item) => sum + item.qty, 0)
      cylinderCounts[day] += qty11kg
    })
    
    // Compute averages
    const result = daysOfWeek.map((day, idx) => {
      const numDays = weekdayCounts[idx] || 1
      const avgCylinders = cylinderCounts[idx] / numDays
      return {
        name: day,
        average: parseFloat(avgCylinders.toFixed(1)),
        rawCount: cylinderCounts[idx],
        isWeak: false
      }
    })
    
    // Reorder from Mon - Sun for natural business view
    const reordered = [
      result[1], // Mon
      result[2], // Tue
      result[3], // Wed
      result[4], // Thu
      result[5], // Fri
      result[6], // Sat
      result[0], // Sun
    ]
    
    // Find the 2 weakest days (lowest averages) to highlight
    const sortedByAvg = [...reordered].sort((a, b) => a.average - b.average)
    const weakDays = sortedByAvg.slice(0, 2).map(d => d.name)
    
    reordered.forEach(d => {
      if (weakDays.includes(d.name)) {
        d.isWeak = true
      }
    })
    
    return reordered
  }, [filteredOrders, startDate, endDate])

  // Hourly counts (6 AM to 9 PM)
  const hourlyData = useMemo(() => {
    const data: { hourLabel: string; count: number }[] = []
    const hourlyCounts: Record<number, number> = {}
    for (let h = 6; h <= 21; h++) {
      hourlyCounts[h] = 0
    }
    
    filteredOrders.forEach(o => {
      if (o.status === 'cancelled') return
      const date = new Date(o.createdAtISO)
      const hour = date.getHours()
      if (hour >= 6 && hour <= 21) {
        hourlyCounts[hour] += 1
      }
    })
    
    for (let h = 6; h <= 21; h++) {
      const displayHour = h > 12 ? `${h - 12} PM` : h === 12 ? '12 PM' : `${h} AM`
      data.push({
        hourLabel: displayHour,
        count: hourlyCounts[h]
      })
    }
    return data
  }, [filteredOrders])

  // --- SECTION 3: Customer Reorder Insights ---
  const customerReorderStats = useMemo(() => {
    // 1. Group orders by customerName (case-insensitive) after applying filter settings
    const ordersByCustomer: Record<string, { createdAtISO: string; branchId: string; branchName: string }[]> = {}
    
    rawReportOrders.forEach(o => {
      if (o.status === 'cancelled') return
      
      // Exclude wholesale if checked
      if (reorderExcludeWholesale && o.isWholesale) return
      
      // Filter by product if selected
      if (reorderProductFilter !== 'all') {
        const hasProduct = o.items.some(item => item.productId === reorderProductFilter)
        if (!hasProduct) return
      }

      const nameKey = o.customerName.trim().toLowerCase()
      if (!nameKey) return
      if (!ordersByCustomer[nameKey]) {
        ordersByCustomer[nameKey] = []
      }
      ordersByCustomer[nameKey].push({
        createdAtISO: o.createdAtISO,
        branchId: o.branchId,
        branchName: o.branchName
      })
    })
    
    // 2. For repeat customers, calculate gaps in days
    const customerIntervals: { 
      customerName: string;
      originalName: string;
      avgIntervalDays: number;
      lastOrderDate: Date;
      lastBranchId: string;
      lastBranchName: string;
      ordersCount: number;
    }[] = []
    
    Object.entries(ordersByCustomer).forEach(([nameKey, customerOrders]) => {
      // Sort oldest to newest
      customerOrders.sort((a, b) => new Date(a.createdAtISO).getTime() - new Date(b.createdAtISO).getTime())
      
      const lastOrder = customerOrders[customerOrders.length - 1]
      const lastOrderDate = new Date(lastOrder.createdAtISO)
      const originalName = rawReportOrders.find(o => o.customerName.toLowerCase() === nameKey)?.customerName || nameKey
      
      if (customerOrders.length >= 2) {
        let totalGaps = 0
        for (let i = 1; i < customerOrders.length; i++) {
          const prev = new Date(customerOrders[i-1].createdAtISO)
          const curr = new Date(customerOrders[i].createdAtISO)
          const gapMs = curr.getTime() - prev.getTime()
          const gapDays = gapMs / (1000 * 60 * 60 * 24)
          totalGaps += gapDays
        }
        const avgIntervalDays = totalGaps / (customerOrders.length - 1)
        
        // Exclude if average gap is below threshold (daily/frequent orderers)
        if (avgIntervalDays < reorderMinDaysFilter) return

        customerIntervals.push({
          customerName: nameKey,
          originalName,
          avgIntervalDays: parseFloat(avgIntervalDays.toFixed(1)),
          lastOrderDate,
          lastBranchId: lastOrder.branchId,
          lastBranchName: lastOrder.branchName,
          ordersCount: customerOrders.length
        })
      }
    })
    
    // 3. Compute overall average interval
    const repeatCustomers = customerIntervals.filter(c => c.avgIntervalDays > 0)
    const overallAvg = repeatCustomers.length > 0
      ? repeatCustomers.reduce((sum, c) => sum + c.avgIntervalDays, 0) / repeatCustomers.length
      : 0
      
    // 4. Compute branch averages
    const branchAvgs: Record<string, { sum: number; count: number }> = {}
    repeatCustomers.forEach(c => {
      const bId = c.lastBranchId
      if (!branchAvgs[bId]) {
        branchAvgs[bId] = { sum: 0, count: 0 }
      }
      branchAvgs[bId].sum += c.avgIntervalDays
      branchAvgs[bId].count += 1
    })
    
    const branchIntervalBreakdown = BRANCHES.map(b => {
      const bData = branchAvgs[b.id]
      const avg = bData && bData.count > 0 ? (bData.sum / bData.count) : 0
      return {
        id: b.id,
        name: b.name,
        color: b.color,
        avg: parseFloat(avg.toFixed(1))
      }
    })
    
    // 5. Histogram distribution buckets (0-7d, 8-14d, 15-21d, 22-30d, 30d+)
    const histogram = [
      { name: '0-7d', count: 0 },
      { name: '8-14d', count: 0 },
      { name: '15-21d', count: 0 },
      { name: '22-30d', count: 0 },
      { name: '30d+', count: 0 }
    ]
    repeatCustomers.forEach(c => {
      const val = c.avgIntervalDays
      if (val <= 7) histogram[0].count += 1
      else if (val <= 14) histogram[1].count += 1
      else if (val <= 21) histogram[2].count += 1
      else if (val <= 30) histogram[3].count += 1
      else histogram[4].count += 1
    })
    
    // 6. Actionable "Overdue for Reorder" List
    const today = new Date()
    const overdueList = repeatCustomers.map(c => {
      const daysSinceLastOrder = (today.getTime() - c.lastOrderDate.getTime()) / (1000 * 60 * 60 * 24)
      const daysOverdue = daysSinceLastOrder - c.avgIntervalDays
      const phone = rawReportOrders.find(o => o.customerName.toLowerCase() === c.customerName && o.customerPhone)?.customerPhone || ''
      return {
        ...c,
        phone,
        daysSinceLast: parseFloat(daysSinceLastOrder.toFixed(1)),
        daysOverdue: Math.ceil(daysOverdue)
      }
    })
    .filter(c => c.daysOverdue > 0)
    .filter(c => branchFilter === 'all' || c.lastBranchId === branchFilter)
    .sort((a, b) => b.daysOverdue - a.daysOverdue)
    
    return {
      overallAvg: parseFloat(overallAvg.toFixed(1)),
      branchIntervalBreakdown,
      histogram,
      overdueList
    }
  }, [rawReportOrders, branchFilter, reorderProductFilter, reorderExcludeWholesale, reorderMinDaysFilter])

  // Overdue table paging
  const [overdueLimit, setOverdueLimit] = useState(10)

  if (!isMounted || loading) {
    return (
      <div className="min-h-[400px] flex flex-col items-center justify-center gap-3">
        <Loader2 className="animate-spin text-blue-600" size={32} />
        <p className="text-slate-400 font-black text-sm">Loading reports...</p>
      </div>
    )
  }

  return (
    <>
      {/* Mobile view placeholder */}
      <div className="block md:hidden text-center py-16 px-6 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center justify-center gap-4 my-6">
        <div className="w-16 h-16 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
          <BarChart3 size={32} />
        </div>
        <h3 className="text-xl font-extrabold text-slate-800">Desktop Only Page</h3>
        <p className="text-slate-500 text-sm max-w-xs font-semibold leading-relaxed">
          Business reports and charts are optimized for larger viewports. Please log in on your MacBook or PC to view.
        </p>
      </div>

      {/* Desktop reports view */}
      <div className="hidden md:block space-y-8 pb-12">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <BarChart3 className="text-blue-600" size={32} /> Business Reports
          </h1>
          <p className="text-slate-500 font-bold text-base mt-1">
            Analyze revenue growth, weak demand hours, and overdue repeat customers.
          </p>
        </div>

        {/* Global Controls: Branch & Time Filters */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Branch Select */}
          <div className="relative w-full sm:w-48">
            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="w-full appearance-none bg-white border border-slate-200 rounded-xl py-3 pl-4 pr-10 text-sm font-bold shadow-xs focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none cursor-pointer"
            >
              <option value="all">All Branches</option>
              {BRANCHES.map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
            <ChevronDown size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>

          {/* Preset Buttons */}
          <div className="bg-slate-100 p-1.5 rounded-xl flex gap-1 shadow-xs border border-slate-200/50 w-full sm:w-auto justify-around">
            <button
              onClick={() => handlePresetSelect('7d')}
              className={`px-4 py-2 text-xs font-black rounded-lg transition-colors cursor-pointer ${
                timeRange === '7d' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:bg-white/50'
              }`}
            >
              7 Days
            </button>
            <button
              onClick={() => handlePresetSelect('30d')}
              className={`px-4 py-2 text-xs font-black rounded-lg transition-colors cursor-pointer ${
                timeRange === '30d' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:bg-white/50'
              }`}
            >
              30 Days
            </button>
            <button
              onClick={() => handlePresetSelect('90d')}
              className={`px-4 py-2 text-xs font-black rounded-lg transition-colors cursor-pointer ${
                timeRange === '90d' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:bg-white/50'
              }`}
            >
              90 Days
            </button>
          </div>
        </div>
      </div>

      {/* Date Pickers for Custom Range (always visible but shows 'custom' active if custom picker selected) */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row gap-4 items-center justify-between text-sm">
        <span className="font-extrabold text-slate-600 flex items-center gap-2">
          <Calendar size={18} className="text-blue-500" /> Active Date Range
        </span>
        <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 w-full sm:w-auto">
          <input
            type="date"
            value={startDate}
            onChange={(e) => handleDateChange('start', e.target.value)}
            className="w-full sm:w-auto bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 font-bold focus:ring-2 focus:ring-blue-500/20 outline-none"
          />
          <span className="text-slate-400 font-bold">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => handleDateChange('end', e.target.value)}
            className="w-full sm:w-auto bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 font-bold focus:ring-2 focus:ring-blue-500/20 outline-none"
          />
        </div>
      </div>

      {/* STATS OVERVIEW CARDS (Always 4 columns on desktop, stacked on mobile) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total Revenue */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <p className="text-xs font-black text-slate-400 uppercase tracking-wider">Total Revenue</p>
            <h3 className="text-2xl font-black text-slate-900 mt-1">₱{stats.totalRevenue.toLocaleString()}</h3>
          </div>
          <div className="mt-3 flex items-center gap-1.5">
            {stats.revenueGrowthPercent !== 0 ? (
              <span className={`inline-flex items-center gap-0.5 text-xs font-extrabold px-2 py-0.5 rounded-full ${
                stats.revenueGrowthPercent >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
              }`}>
                {stats.revenueGrowthPercent >= 0 ? '↑' : '↓'} {Math.abs(stats.revenueGrowthPercent).toFixed(1)}%
              </span>
            ) : (
              <span className="text-xs font-bold text-slate-400 bg-slate-50 px-2 py-0.5 rounded-full">
                0% change
              </span>
            )}
            <span className="text-2xs font-bold text-slate-400">vs prev period</span>
          </div>
        </div>

        {/* Avg Daily Revenue */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <p className="text-xs font-black text-slate-400 uppercase tracking-wider">Avg Daily Revenue</p>
            <h3 className="text-2xl font-black text-slate-900 mt-1">₱{Math.round(stats.avgDailyRevenue).toLocaleString()}</h3>
          </div>
          <p className="text-2xs font-bold text-slate-400 mt-4">
            Spread across {daysInRange} active days
          </p>
        </div>

        {/* Total Volume */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <p className="text-xs font-black text-slate-400 uppercase tracking-wider">Tanks Sold</p>
            <h3 className="text-2xl font-black text-slate-900 mt-1">{stats.totalTanks.toLocaleString()} units</h3>
          </div>
          <p className="text-2xs font-bold text-slate-400 mt-4">
            Avg {parseFloat((stats.totalTanks / daysInRange).toFixed(1))} tanks per day
          </p>
        </div>

        {/* Growth vs Previous Period */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <p className="text-xs font-black text-slate-400 uppercase tracking-wider">Prev Period Revenue</p>
            <h3 className="text-2xl font-black text-slate-800 mt-1">₱{stats.prevRevenue.toLocaleString()}</h3>
          </div>
          <p className="text-2xs font-bold text-slate-400 mt-4">
            Same range ({daysInRange} days prior)
          </p>
        </div>
      </div>

      {/* SECTION 1: REVENUE AND VOLUME TRENDS (DESKTOP-FIRST FULL WIDTH CHART) */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="text-blue-600" size={22} />
            <h3 className="text-lg font-black text-slate-900">Revenue & Volume Trends</h3>
          </div>
          <span className="text-2xs font-extrabold text-slate-400 bg-slate-50 border border-slate-100 px-2 py-1 rounded-md md:hidden animate-pulse">
            Swipe horizontally to view ← →
          </span>
        </div>
        
        <div className="w-full overflow-x-auto pb-2 scrollbar-thin">
          <div style={{ minWidth: `${Math.max(500, chartData.length * 18)}px`, width: '100%' }}>
            <ResponsiveContainer width="100%" height={320} minWidth={0}>
              <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="dateLabel" stroke="#94a3b8" fontSize={10} fontWeight="bold" tickLine={false} />
                <YAxis yAxisId="left" stroke="#2563eb" fontSize={10} fontWeight="bold" tickLine={false} axisLine={false} tickFormatter={(v) => `₱${v >= 1000 ? v/1000 + 'k' : v}`} />
                <YAxis yAxisId="right" orientation="right" stroke="#059669" fontSize={10} fontWeight="bold" tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)' }} 
                  /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
                  formatter={(value: any, name: any) => {
                    if (name === 'revenue') {
                      const numVal = typeof value === 'number' ? value : parseFloat(String(value)) || 0
                      return [`₱${numVal.toLocaleString()}`, 'Revenue']
                    }
                    return [`${value} tanks`, 'Volume']
                  }}
                />
                <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '11px', fontWeight: 'bold' }} />
                <Bar yAxisId="left" dataKey="revenue" fill="#2563eb" name="revenue" radius={[6, 6, 0, 0]} maxBarSize={30} />
                <Line yAxisId="right" type="monotone" dataKey="volume" stroke="#059669" name="volume" strokeWidth={3} dot={{ r: 3, strokeWidth: 2 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* SECTION 2: PEAK AND WEAK DEMAND (SIDE BY SIDE ON DESKTOP, STACKED ON MOBILE) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Day of Week averages */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <CalendarDays className="text-purple-600" size={20} /> Average 11kg Cylinders by Day
            </h3>
            <span className="text-2xs font-extrabold text-slate-400 flex items-center gap-1">
              <Info size={12} /> Highlights slow days in red
            </span>
          </div>

          <div className="w-full">
            <ResponsiveContainer width="100%" height={260} minWidth={0}>
              <BarChart data={weekdayData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} fontWeight="black" tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}
                  formatter={(value) => [`${value} cylinders`, 'Average 11kg Cylinders']}
                />
                <Bar dataKey="average" radius={[4, 4, 0, 0]} maxBarSize={30}>
                  {weekdayData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={entry.isWeak ? '#e11d48' : '#7c3aed'} 
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          
          {/* Slow day warnings */}
          <div className="flex items-center gap-2 bg-rose-50 border border-rose-100 p-3.5 rounded-xl">
            <Sparkles className="text-rose-600 shrink-0" size={18} />
            <p className="text-xs font-bold text-rose-800 leading-tight">
              Slow periods detected on{' '}
              <span className="font-extrabold underline">
                {weekdayData.filter(d => d.isWeak).map(d => d.name).join(' and ')}
              </span>
              . Perfect days for marketing calling cards!
            </p>
          </div>
        </div>

        {/* Hourly distribution */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <Clock className="text-amber-500" size={20} /> Hourly Order Placement (6AM - 9PM)
          </h3>

          <div className="w-full">
            <ResponsiveContainer width="100%" height={260} minWidth={0}>
              <BarChart data={hourlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="hourLabel" stroke="#94a3b8" fontSize={8} fontWeight="bold" interval={1} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}
                  formatter={(value) => [`${value} total orders`, 'Orders Count']}
                />
                <Bar dataKey="count" fill="#d97706" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          
          <p className="text-xs font-bold text-slate-400 italic text-center">
            Helps optimize rider shift scheduling to cover peak ordering spikes.
          </p>
        </div>
      </div>

      {/* SECTION 3: CUSTOMER REORDER INSIGHTS (2 COLUMNS SIDE-BY-SIDE ON DESKTOP, STACKED ON MOBILE) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Interval statistics & histogram */}
        <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
          <div className="border-b pb-4">
            <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Users className="text-sky-600" size={20} /> Reorder Habits
            </h3>
            <p className="text-xs font-bold text-slate-400 mt-1">Analysis of repeat customer order gaps</p>
          </div>

          {/* Habits Filters Control Panel */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3 text-sm">
            <div className="font-extrabold text-slate-700 text-xs uppercase tracking-wider">Habits Filters</div>
            
            {/* Tank Filter */}
            <div className="space-y-1">
              <label className="block text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">Tank Type</label>
              <select
                value={reorderProductFilter}
                onChange={(e) => setReorderProductFilter(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-sm font-bold shadow-2xs outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer"
              >
                <option value="all">All Tanks</option>
                {activeProducts.map(prod => (
                  <option key={prod.id} value={prod.id}>{prod.name}</option>
                ))}
              </select>
            </div>

            {/* Exclude Wholesale Toggle */}
            <div className="flex items-center gap-2.5 pt-1">
              <input
                type="checkbox"
                id="excludeWholesale"
                checked={reorderExcludeWholesale}
                onChange={(e) => setReorderExcludeWholesale(e.target.checked)}
                className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500/20 cursor-pointer"
              />
              <label htmlFor="excludeWholesale" className="text-xs font-bold text-slate-600 cursor-pointer select-none">
                Exclude Wholesale Customers
              </label>
            </div>

            {/* Min Interval Threshold */}
            <div className="space-y-1 pt-1">
              <label className="block text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">Exclude Frequent Gaps</label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  max="30"
                  value={reorderMinDaysFilter || ''}
                  onChange={(e) => setReorderMinDaysFilter(Number(e.target.value))}
                  className="w-16 bg-white border border-slate-200 rounded-xl py-1.5 px-3 text-sm font-black shadow-2xs text-center outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
                <span className="text-xs font-bold text-slate-500">days or faster (daily users)</span>
              </div>
            </div>
          </div>

          {/* Average interval stats badge */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 flex flex-col items-center justify-center text-center shadow-xs">
            <span className="text-2xs font-black text-slate-500 uppercase tracking-widest">
              Repeat Customer Rhythm
            </span>
            <span className="text-4xl font-black text-slate-800 mt-2">
              ~{customerReorderStats.overallAvg || 0} days
            </span>
            <span className="text-xs font-bold text-slate-500 mt-1">
              average gap between orders
            </span>

            {/* Branch-specific averages */}
            <div className="w-full grid grid-cols-3 gap-2 mt-5 pt-5 border-t border-slate-200/60">
              {customerReorderStats.branchIntervalBreakdown.map((b) => (
                <div key={b.id} className="flex flex-col items-center">
                  <div className="flex items-center gap-1">
                    <div className={`w-2 h-2 rounded-full ${b.color}`}></div>
                    <span className="text-[10px] font-extrabold text-slate-500 truncate max-w-16">{b.name}</span>
                  </div>
                  <span className="text-xs font-black text-slate-800 mt-1">{b.avg ? `${b.avg}d` : 'N/A'}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Histogram distribution */}
          <div className="space-y-3">
            <h4 className="text-xs font-black text-slate-500 uppercase tracking-wider">
              Reorder Intervals Distribution
            </h4>
            <div className="w-full">
              <ResponsiveContainer width="100%" height={180} minWidth={0}>
                <BarChart data={customerReorderStats.histogram} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={9} fontWeight="bold" tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '10px' }} formatter={(val) => [`${val} customers`, 'Customers']} />
                  <Bar dataKey="count" fill="#0284c7" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Right Column: DUE FOR REORDER CALLING CARDS TABLE */}
        <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="border-b pb-4 flex justify-between items-center">
            <div>
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <Sparkles className="text-emerald-600" size={20} /> Due for Reorder List
              </h3>
              <p className="text-xs font-bold text-slate-400 mt-1">
                Repeat customers overdue based on average order gaps
              </p>
            </div>
            <span className="px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-black rounded-full shadow-xs shrink-0">
              {customerReorderStats.overdueList.length} Overdue
            </span>
          </div>

          {/* Desktop Table View / Mobile Card List */}
          {customerReorderStats.overdueList.length === 0 ? (
            <div className="p-8 text-center text-slate-500 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              <Users size={32} className="mx-auto mb-2 opacity-20" />
              <p className="font-extrabold">No overdue customers.</p>
              <p className="text-xs mt-0.5">All repeat customers are currently inside their normal intervals, or none match the active filters.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Desktop Table (Hidden on Mobile) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b text-xs font-black text-slate-400 uppercase tracking-wider">
                      <th className="py-2.5">Customer Name</th>
                      <th className="py-2.5">Branch</th>
                      <th className="py-2.5 text-center">Avg Gap</th>
                      <th className="py-2.5 text-center">Days Overdue</th>
                      <th className="py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {customerReorderStats.overdueList.slice(0, overdueLimit).map((c) => (
                      <tr key={c.customerName} className="hover:bg-slate-50/50 transition-colors">
                        <td className="py-3 font-extrabold text-slate-800">{c.originalName}</td>
                        <td className="py-3 font-bold text-slate-500 text-xs">{c.lastBranchName}</td>
                        <td className="py-3 font-bold text-slate-700 text-center">{c.avgIntervalDays}d</td>
                        <td className="py-3 text-center">
                          <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-black bg-rose-100 text-rose-800">
                            +{c.daysOverdue} days
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          {c.phone ? (
                            <a
                              href={`tel:${c.phone}`}
                              className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-600 text-xs font-black rounded-lg transition-colors cursor-pointer shadow-xs"
                            >
                              <Phone size={12} /> Call
                            </a>
                          ) : (
                            <span className="text-2xs font-bold text-slate-400 italic">No phone</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card List (Hidden on Desktop) */}
              <div className="md:hidden space-y-3">
                {customerReorderStats.overdueList.slice(0, overdueLimit).map((c) => (
                  <div key={c.customerName} className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3 shadow-xs">
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <h4 className="font-extrabold text-slate-900 text-base leading-snug">{c.originalName}</h4>
                        <p className="text-2xs font-bold text-slate-400 mt-0.5 uppercase tracking-wider">
                          Last Branch: {c.lastBranchName} • Avg Gap: {c.avgIntervalDays}d
                        </p>
                      </div>
                      <span className="px-2.5 py-1 bg-rose-100 text-rose-800 text-xs font-black rounded-full shadow-xs shrink-0 whitespace-nowrap">
                        +{c.daysOverdue} days late
                      </span>
                    </div>

                    <div className="flex justify-end pt-1.5 border-t border-slate-200/50">
                      {c.phone ? (
                        <a
                          href={`tel:${c.phone}`}
                          className="w-full flex items-center justify-center gap-2 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-black rounded-xl transition-colors cursor-pointer shadow-sm shadow-blue-200"
                        >
                          <Phone size={14} /> Call Customer ({c.phone})
                        </a>
                      ) : (
                        <span className="text-xs font-bold text-slate-400 italic">No phone number saved</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Show More Overdue List */}
              {customerReorderStats.overdueList.length > overdueLimit && (
                <button
                  onClick={() => setOverdueLimit(prev => prev + 10)}
                  className="w-full py-2.5 text-sm font-black text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-xl transition-all cursor-pointer text-center border-none outline-none"
                >
                  Show More Overdue ({customerReorderStats.overdueList.length - overdueLimit} remaining)
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      </div>
    </>
  )
}
