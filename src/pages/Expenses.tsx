import { useState, useMemo } from 'react'
import { useExpenses } from '../context/ExpensesContext'
import { useOrders } from '../context/OrdersContext'
import { useBranch } from '../context/BranchContext'
import { BUSINESS_CONFIG } from '../config/business.config'
import type { ExpenseCategory, ExpensePaymentMethod } from '../types/expenses'
import { 
  Receipt, 
  Plus, 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Wallet, 
  CreditCard, 
  Building2, 
  Search, 
  Trash2, 
  AlertCircle, 
  X, 
  PieChart, 
  Banknote,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  Filter,
  RotateCcw,
  CheckCircle,
  Info,
  Wand2
} from 'lucide-react'

const CATEGORY_LABELS: Record<ExpenseCategory, { label: string; color: string; bg: string }> = {
  operations: { label: 'Store Operations', color: 'text-amber-700', bg: 'bg-amber-50 border-amber-200' },
  personal: { label: 'Personal Withdrawal', color: 'text-purple-700', bg: 'bg-purple-50 border-purple-200' },
  cogs: { label: 'Tank Refills / Stock', color: 'text-blue-700', bg: 'bg-blue-50 border-blue-200' },
  fixed: { label: 'Fixed Monthly Bills', color: 'text-rose-700', bg: 'bg-rose-50 border-rose-200' },
}

const PAYMENT_METHOD_LABELS: Record<ExpensePaymentMethod, { label: string; icon: typeof Wallet }> = {
  cash_register: { label: 'Cash Register', icon: Banknote },
  gcash: { label: 'GCash', icon: CreditCard },
  owner_pocket: { label: 'Owner Pocket', icon: Wallet },
}

const SUBCATEGORY_OPTIONS: Record<ExpenseCategory, string[]> = {
  operations: ['Store Supplies', 'Utility - Electric', 'Utility - Water', 'Gas & Fuel', 'Maintenance', 'Staff Meal', 'Transportation', 'Miscellaneous'],
  personal: ['Owner Withdrawal', 'Personal Expense', 'Family Allowance'],
  cogs: ['Supplier Tank Refill', 'Tank Valves & Parts', 'Packaging & Seals', 'Supplier Freight'],
  fixed: ['Store Rent', 'Electricity Bill', 'Water Bill', 'Internet/Phone', 'Staff Salaries', 'Permits & Licenses'],
}

export default function Expenses() {
  const { branch } = useBranch()
  const { expenses, remittances, loading: expensesLoading, addExpense, deleteExpense, saveRemittance } = useExpenses()
  const { orders } = useOrders()

  // UI State
  const [activeTab, setActiveTab] = useState<'remittances' | 'expenses' | 'fixed' | 'overview'>('expenses')
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  })

  // Modals
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false)
  const [isRemittanceModalOpen, setIsRemittanceModalOpen] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // Add Expense Form State
  const [expAmount, setExpAmount] = useState('')
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('operations')
  const [expSubcategory, setExpSubcategory] = useState('Store Supplies')
  const [expCustomSubcategory, setExpCustomSubcategory] = useState('')
  const [expDescription, setExpDescription] = useState('')
  const [expPaymentMethod, setExpPaymentMethod] = useState<ExpensePaymentMethod>('cash_register')
  const [expDate, setExpDate] = useState(() => new Date().toISOString().split('T')[0])
  const [submittingExpense, setSubmittingExpense] = useState(false)

  // Add Remittance Form State
  const [remDate, setRemDate] = useState(() => new Date().toISOString().split('T')[0])
  const [remGrossSales, setRemGrossSales] = useState('')
  const [remTotalExpenses, setRemTotalExpenses] = useState('')
  const [remActualCash, setRemActualCash] = useState('')
  const [remStatus, setRemStatus] = useState<'pending' | 'approved'>('approved')
  const [remNotes, setRemNotes] = useState('')
  const [submittingRemittance, setSubmittingRemittance] = useState(false)

  // Filter Data by Branch & Month
  const filteredExpenses = useMemo(() => {
    return expenses.filter(e => {
      const matchBranch = branch.id === 'all' || e.branchId === branch.id
      const matchMonth = e.date ? e.date.startsWith(selectedMonth) : true
      const matchCategory = categoryFilter === 'all' || e.category === categoryFilter
      const matchSearch = searchQuery.trim() === '' || 
        e.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.subcategory.toLowerCase().includes(searchQuery.toLowerCase())
      return matchBranch && matchMonth && matchCategory && matchSearch
    })
  }, [expenses, branch.id, selectedMonth, categoryFilter, searchQuery])

  const filteredRemittances = useMemo(() => {
    return remittances.filter(r => {
      const matchBranch = branch.id === 'all' || r.branchId === branch.id
      const matchMonth = r.date ? r.date.startsWith(selectedMonth) : true
      return matchBranch && matchMonth
    })
  }, [remittances, branch.id, selectedMonth])

  // Calculate Branch Sales for Selected Month
  const totalGrossSales = useMemo(() => {
    return orders
      .filter(o => {
        const matchBranch = branch.id === 'all' || o.branchId === branch.id
        const matchMonth = o.createdAtISO ? o.createdAtISO.startsWith(selectedMonth) : true
        return matchBranch && matchMonth && o.status === 'completed'
      })
      .reduce((sum, o) => sum + (o.total || 0), 0)
  }, [orders, branch.id, selectedMonth])

  // Calculate Expenses Breakdown
  const totalExpensesAmount = useMemo(() => {
    return filteredExpenses.reduce((sum, e) => sum + (e.amount || 0), 0)
  }, [filteredExpenses])

  const expectedNetCash = totalGrossSales - totalExpensesAmount
  const netMarginPercent = totalGrossSales > 0 ? ((totalGrossSales - totalExpensesAmount) / totalGrossSales) * 100 : 0

  // Category Breakdown for Overview
  const categoryTotals = useMemo(() => {
    const totals: Record<ExpenseCategory, number> = {
      operations: 0,
      personal: 0,
      cogs: 0,
      fixed: 0,
    }
    filteredExpenses.forEach(e => {
      if (totals[e.category] !== undefined) {
        totals[e.category] += e.amount || 0
      }
    })
    return totals
  }, [filteredExpenses])

  // Payment Method Breakdown
  const paymentMethodTotals = useMemo(() => {
    const totals: Record<ExpensePaymentMethod, number> = {
      cash_register: 0,
      gcash: 0,
      owner_pocket: 0,
    }
    filteredExpenses.forEach(e => {
      if (totals[e.paymentMethod] !== undefined) {
        totals[e.paymentMethod] += e.amount || 0
      }
    })
    return totals
  }, [filteredExpenses])

  // Open Remittance Modal & auto-fill today's estimates
  const openRemittanceModal = () => {
    const todayStr = new Date().toISOString().split('T')[0]
    setRemDate(todayStr)

    // Calculate today's sales & cash register expenses
    const todaySales = orders
      .filter(o => {
        const matchBranch = branch.id === 'all' || o.branchId === branch.id
        const isToday = o.createdAtISO && o.createdAtISO.startsWith(todayStr)
        return matchBranch && isToday && o.status === 'completed'
      })
      .reduce((sum, o) => sum + (o.total || 0), 0)

    const todayCashExpenses = expenses
      .filter(e => {
        const matchBranch = branch.id === 'all' || e.branchId === branch.id
        const isToday = e.date === todayStr
        return matchBranch && isToday && !e.isDeleted && e.paymentMethod === 'cash_register'
      })
      .reduce((sum, e) => sum + (e.amount || 0), 0)

    setRemGrossSales(todaySales > 0 ? todaySales.toString() : '')
    setRemTotalExpenses(todayCashExpenses > 0 ? todayCashExpenses.toString() : '0')
    const expNet = Math.max(0, todaySales - todayCashExpenses)
    setRemActualCash(expNet > 0 ? expNet.toString() : '')
    setRemStatus('approved')
    setRemNotes('')
    setIsRemittanceModalOpen(true)
  }

  // Handle Add Expense
  const handleAddExpenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const amt = parseFloat(expAmount)
    if (isNaN(amt) || amt <= 0) return

    setSubmittingExpense(true)
    try {
      const finalSubcategory = expSubcategory === 'Other' ? expCustomSubcategory.trim() || 'Other' : expSubcategory
      await addExpense({
        branchId: branch.id === 'all' ? 'main' : branch.id,
        amount: amt,
        category: expCategory,
        subcategory: finalSubcategory,
        description: expDescription.trim() || finalSubcategory,
        paymentMethod: expPaymentMethod,
        date: expDate,
      })
      setIsExpenseModalOpen(false)
      setExpAmount('')
      setExpDescription('')
      setExpCustomSubcategory('')
    } catch (err) {
      console.error(err)
      alert('Failed to save expense. Please try again.')
    } finally {
      setSubmittingExpense(false)
    }
  }

  // Handle Log Remittance
  const handleSaveRemittanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const gross = parseFloat(remGrossSales) || 0
    const exp = parseFloat(remTotalExpenses) || 0
    const actual = parseFloat(remActualCash) || 0

    setSubmittingRemittance(true)
    try {
      const expectedNet = gross - exp
      await saveRemittance({
        branchId: branch.id === 'all' ? 'main' : branch.id,
        date: remDate,
        grossSales: gross,
        totalExpenses: exp,
        expectedNetCash: expectedNet,
        actualCashRemitted: actual,
        status: remStatus,
        notes: remNotes.trim(),
      })
      setIsRemittanceModalOpen(false)
    } catch (err) {
      console.error(err)
      alert('Failed to log remittance. Please try again.')
    } finally {
      setSubmittingRemittance(false)
    }
  }

  // Handle Soft Delete Expense
  const confirmDeleteExpense = async (id: string) => {
    try {
      await deleteExpense(id)
      setDeletingId(null)
    } catch (err) {
      console.error(err)
      alert('Failed to delete expense.')
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <Receipt size={24} />
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Expenses & Financials</h1>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Track daily operating costs, fixed bills, cash register remittances, and net profit margins.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
          />

          <button
            onClick={() => setIsExpenseModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold rounded-xl shadow-md shadow-blue-500/20 transition-all text-sm"
          >
            <Plus size={18} />
            <span>Add Expense</span>
          </button>

          <button
            onClick={openRemittanceModal}
            className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold rounded-xl shadow-md shadow-emerald-500/20 transition-all text-sm"
          >
            <Banknote size={18} />
            <span>Log Remittance</span>
          </button>
        </div>
      </div>

      {/* Financial Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Gross Sales */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Gross Sales</span>
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
              <TrendingUp size={18} />
            </div>
          </div>
          <div className="text-2xl md:text-3xl font-black text-slate-900">
            ₱{totalGrossSales.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <p className="text-xs text-slate-400 mt-1">Completed orders ({selectedMonth})</p>
        </div>

        {/* Total Expenses */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Total Expenses</span>
            <div className="p-2 bg-rose-50 text-rose-600 rounded-lg">
              <TrendingDown size={18} />
            </div>
          </div>
          <div className="text-2xl md:text-3xl font-black text-rose-600">
            ₱{totalExpensesAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <p className="text-xs text-slate-400 mt-1">Logged expenses ({selectedMonth})</p>
        </div>

        {/* Expected Net Cash */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Expected Net Cash</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <DollarSign size={18} />
            </div>
          </div>
          <div className={`text-2xl md:text-3xl font-black ${expectedNetCash >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
            ₱{expectedNetCash.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <p className="text-xs text-slate-400 mt-1">Sales minus Expenses</p>
        </div>

        {/* Net Margin % */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Net Margin</span>
            <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
              <PieChart size={18} />
            </div>
          </div>
          <div className={`text-2xl md:text-3xl font-black ${netMarginPercent >= 0 ? 'text-purple-600' : 'text-rose-600'}`}>
            {netMarginPercent.toFixed(1)}%
          </div>
          <p className="text-xs text-slate-400 mt-1">Net profit margin ratio</p>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveTab('expenses')}
          className={`flex items-center gap-2 px-4 py-2.5 font-bold text-sm rounded-t-xl transition-all border-b-2 whitespace-nowrap ${
            activeTab === 'expenses'
              ? 'border-blue-600 text-blue-600 bg-blue-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/50'
          }`}
        >
          <Receipt size={18} />
          <span>Expenses Log ({filteredExpenses.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('remittances')}
          className={`flex items-center gap-2 px-4 py-2.5 font-bold text-sm rounded-t-xl transition-all border-b-2 whitespace-nowrap ${
            activeTab === 'remittances'
              ? 'border-emerald-600 text-emerald-600 bg-emerald-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/50'
          }`}
        >
          <Banknote size={18} />
          <span>Remittances ({filteredRemittances.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('fixed')}
          className={`flex items-center gap-2 px-4 py-2.5 font-bold text-sm rounded-t-xl transition-all border-b-2 whitespace-nowrap ${
            activeTab === 'fixed'
              ? 'border-rose-600 text-rose-600 bg-rose-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/50'
          }`}
        >
          <Building2 size={18} />
          <span>Monthly Bills & Fixed</span>
        </button>

        <button
          onClick={() => setActiveTab('overview')}
          className={`flex items-center gap-2 px-4 py-2.5 font-bold text-sm rounded-t-xl transition-all border-b-2 whitespace-nowrap ${
            activeTab === 'overview'
              ? 'border-purple-600 text-purple-600 bg-purple-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/50'
          }`}
        >
          <PieChart size={18} />
          <span>Net Profit Overview</span>
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'expenses' && (
        <div className="space-y-4">
          {/* Search & Category Filter Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                type="text"
                placeholder="Search description or subcategory..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Filter className="text-slate-400 shrink-0" size={18} />
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full sm:w-auto px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Categories</option>
                <option value="operations">Store Operations</option>
                <option value="personal">Personal Withdrawal</option>
                <option value="cogs">Tank Refills / Stock</option>
                <option value="fixed">Fixed Monthly Bills</option>
              </select>
            </div>
          </div>

          {/* Expenses Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            {expensesLoading ? (
              <div className="p-12 text-center text-slate-400 font-medium">Loading expenses...</div>
            ) : filteredExpenses.length === 0 ? (
              <div className="p-12 text-center">
                <Receipt className="mx-auto text-slate-300 mb-3" size={40} />
                <h3 className="text-base font-bold text-slate-700">No expenses recorded</h3>
                <p className="text-sm text-slate-400 mt-1">Add your first expense or clear filters.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-700">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wider">
                    <tr>
                      <th className="px-5 py-3.5">Date</th>
                      <th className="px-5 py-3.5">Category & Subcategory</th>
                      <th className="px-5 py-3.5">Description</th>
                      <th className="px-5 py-3.5">Payment Method</th>
                      <th className="px-5 py-3.5 text-right">Amount</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredExpenses.map((exp) => {
                      const catInfo = CATEGORY_LABELS[exp.category] || CATEGORY_LABELS.operations
                      const pmInfo = PAYMENT_METHOD_LABELS[exp.paymentMethod] || PAYMENT_METHOD_LABELS.cash_register
                      const PmIcon = pmInfo.icon

                      return (
                        <tr key={exp.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-5 py-4 whitespace-nowrap font-medium text-slate-900">
                            {exp.date}
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap">
                            <div className="flex flex-col gap-1 items-start">
                              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${catInfo.bg} ${catInfo.color}`}>
                                {catInfo.label}
                              </span>
                              <span className="text-xs font-semibold text-slate-500">{exp.subcategory}</span>
                            </div>
                          </td>
                          <td className="px-5 py-4 font-medium text-slate-800">
                            {exp.description}
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg w-fit">
                              <PmIcon size={14} className="text-slate-500" />
                              <span>{pmInfo.label}</span>
                            </div>
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap text-right font-black text-rose-600 text-base">
                            ₱{exp.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap text-right">
                            <button
                              onClick={() => setDeletingId(exp.id)}
                              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                              title="Delete expense"
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Remittances */}
      {activeTab === 'remittances' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            {filteredRemittances.length === 0 ? (
              <div className="p-12 text-center">
                <Banknote className="mx-auto text-slate-300 mb-3" size={40} />
                <h3 className="text-base font-bold text-slate-700">No remittances logged for {selectedMonth}</h3>
                <p className="text-sm text-slate-400 mt-1">Log daily end-of-day register cash counts here.</p>
                <button
                  onClick={openRemittanceModal}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white font-bold rounded-xl text-sm shadow-md"
                >
                  <Plus size={16} />
                  <span>Log Remittance</span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-700">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wider">
                    <tr>
                      <th className="px-5 py-3.5">Date</th>
                      <th className="px-5 py-3.5">Gross Sales</th>
                      <th className="px-5 py-3.5">Expenses</th>
                      <th className="px-5 py-3.5">Expected Net Cash</th>
                      <th className="px-5 py-3.5">Actual Remitted</th>
                      <th className="px-5 py-3.5">Variance</th>
                      <th className="px-5 py-3.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRemittances.map((rem) => {
                      const variance = rem.actualCashRemitted - rem.expectedNetCash
                      return (
                        <tr key={rem.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-5 py-4 whitespace-nowrap font-medium text-slate-900">
                            {rem.date}
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap font-bold text-slate-800">
                            ₱{rem.grossSales.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap font-semibold text-rose-600">
                            ₱{rem.totalExpenses.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap font-bold text-blue-700">
                            ₱{rem.expectedNetCash.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap font-black text-emerald-600 text-base">
                            ₱{rem.actualCashRemitted.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap font-bold">
                            {variance === 0 ? (
                              <span className="text-slate-400">₱0.00</span>
                            ) : variance > 0 ? (
                              <span className="text-emerald-600 flex items-center gap-1">
                                <ArrowUpRight size={14} /> +₱{variance.toFixed(2)}
                              </span>
                            ) : (
                              <span className="text-rose-600 flex items-center gap-1">
                                <ArrowDownRight size={14} /> -₱{Math.abs(variance).toFixed(2)}
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap">
                            <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                              rem.status === 'approved' 
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}>
                              {rem.status === 'approved' ? 'Approved' : 'Pending'}
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Monthly Bills & Fixed Expenses */}
      {activeTab === 'fixed' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center gap-2 text-rose-600 font-bold text-base mb-4">
                <Building2 size={20} />
                <h3>Fixed Bills Breakdown ({selectedMonth})</h3>
              </div>

              <div className="space-y-3">
                {SUBCATEGORY_OPTIONS.fixed.map((sub) => {
                  const items = filteredExpenses.filter(e => e.category === 'fixed' && e.subcategory === sub)
                  const total = items.reduce((sum, e) => sum + e.amount, 0)
                  return (
                    <div key={sub} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <span className="text-sm font-semibold text-slate-700">{sub}</span>
                      <span className="text-sm font-black text-rose-600">
                        ₱{total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-blue-600 font-bold text-base mb-4">
                  <Sparkles size={20} />
                  <h3>Fixed vs Variable Costs</h3>
                </div>

                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm font-bold mb-1">
                      <span className="text-slate-600">Fixed Monthly Bills</span>
                      <span className="text-rose-600">₱{categoryTotals.fixed.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div 
                        className="bg-rose-500 h-full rounded-full transition-all"
                        style={{ width: `${totalExpensesAmount > 0 ? (categoryTotals.fixed / totalExpensesAmount) * 100 : 0}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-sm font-bold mb-1">
                      <span className="text-slate-600">Store Operations & COGS</span>
                      <span className="text-blue-600">₱{(categoryTotals.operations + categoryTotals.cogs).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div 
                        className="bg-blue-500 h-full rounded-full transition-all"
                        style={{ width: `${totalExpensesAmount > 0 ? ((categoryTotals.operations + categoryTotals.cogs) / totalExpensesAmount) * 100 : 0}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-sm font-bold mb-1">
                      <span className="text-slate-600">Owner / Personal Withdrawals</span>
                      <span className="text-purple-600">₱{categoryTotals.personal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div 
                        className="bg-purple-500 h-full rounded-full transition-all"
                        style={{ width: `${totalExpensesAmount > 0 ? (categoryTotals.personal / totalExpensesAmount) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
                <strong>Tip:</strong> Keep fixed costs (rent, electric, salaries) updated every month to calculate real net profit margins accurately.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Overview */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Quick Refill Batch Cost Calculator */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/80 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-slate-100">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 border border-blue-200/80 rounded-full text-xs font-bold text-blue-700">
                  <Sparkles size={14} className="text-blue-600" />
                  <span>Tank Refill Cost Calculator</span>
                </div>
                <h3 className="text-xl font-black tracking-tight text-slate-900">Mixed Batch Refill Estimator</h3>
                <p className="text-xs font-medium text-slate-500">
                  Calculate total cash needed for supplier refill based on mixed tank quantities & per-size refill rates.
                </p>
              </div>
            </div>

            <RefillCalculatorWidget onApplyCost={(calculatedAmount, _tankCount, summaryText) => {
              setExpAmount(calculatedAmount.toString())
              setExpCategory('cogs')
              setExpSubcategory('Supplier Refill Batch')
              setExpDescription(summaryText)
              setIsExpenseModalOpen(true)
            }} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Category Distribution */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <PieChart size={20} className="text-purple-600" />
              Expenses by Category ({selectedMonth})
            </h3>

            <div className="space-y-3">
              {(Object.keys(CATEGORY_LABELS) as ExpenseCategory[]).map((cat) => {
                const info = CATEGORY_LABELS[cat]
                const amount = categoryTotals[cat]
                const percent = totalExpensesAmount > 0 ? (amount / totalExpensesAmount) * 100 : 0

                return (
                  <div key={cat} className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1.5">
                    <div className="flex items-center justify-between text-sm font-bold">
                      <span className={info.color}>{info.label}</span>
                      <span className="text-slate-900">₱{amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ({percent.toFixed(1)}%)</span>
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div className={`h-full ${info.bg.replace('bg-', 'bg-').split(' ')[0]} transition-all`} style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Payment Method Distribution */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <Wallet size={20} className="text-blue-600" />
              Expenses by Funding Source ({selectedMonth})
            </h3>

            <div className="space-y-3">
              {(Object.keys(PAYMENT_METHOD_LABELS) as ExpensePaymentMethod[]).map((pm) => {
                const info = PAYMENT_METHOD_LABELS[pm]
                const amount = paymentMethodTotals[pm]
                const percent = totalExpensesAmount > 0 ? (amount / totalExpensesAmount) * 100 : 0
                const PmIcon = info.icon

                return (
                  <div key={pm} className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1.5">
                    <div className="flex items-center justify-between text-sm font-bold">
                      <div className="flex items-center gap-2 text-slate-700">
                        <PmIcon size={16} />
                        <span>{info.label}</span>
                      </div>
                      <span className="text-slate-900">₱{amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ({percent.toFixed(1)}%)</span>
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-600 transition-all" style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
      )}

      {/* Modal 1: Add Expense */}
      {isExpenseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <Receipt className="text-blue-600" size={20} />
                Add Business Expense
              </h3>
              <button
                onClick={() => setIsExpenseModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAddExpenseSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                    Amount (₱) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-base font-bold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                    Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={expDate}
                    onChange={(e) => setExpDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                  Category *
                </label>
                <select
                  value={expCategory}
                  onChange={(e) => {
                    const cat = e.target.value as ExpenseCategory
                    setExpCategory(cat)
                    setExpSubcategory(SUBCATEGORY_OPTIONS[cat][0] || '')
                  }}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="operations">Store Operations / Supplies</option>
                  <option value="personal">Personal Withdrawal / Owner</option>
                  <option value="cogs">Tank Refills / Stock Purchase</option>
                  <option value="fixed">Fixed Monthly Bills</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                  Subcategory *
                </label>
                <select
                  value={expSubcategory}
                  onChange={(e) => setExpSubcategory(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {SUBCATEGORY_OPTIONS[expCategory].map((sub) => (
                    <option key={sub} value={sub}>{sub}</option>
                  ))}
                  <option value="Other">Other (Custom)</option>
                </select>
              </div>

              {expSubcategory === 'Other' && (
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                    Custom Subcategory *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Equipment repair"
                    value={expCustomSubcategory}
                    onChange={(e) => setExpCustomSubcategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                  Funding Source (Payment Method) *
                </label>
                <select
                  value={expPaymentMethod}
                  onChange={(e) => setExpPaymentMethod(e.target.value as ExpensePaymentMethod)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="cash_register">Cash Register (Store Cash)</option>
                  <option value="gcash">GCash Account</option>
                  <option value="owner_pocket">Owner Pocket / Personal</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                  Description / Notes
                </label>
                <input
                  type="text"
                  placeholder="e.g. Bought 2 containers of dishwashing liquid"
                  value={expDescription}
                  onChange={(e) => setExpDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsExpenseModalOpen(false)}
                  className="px-4 py-2.5 text-sm font-bold text-slate-500 hover:text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingExpense}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm shadow-md disabled:opacity-50"
                >
                  {submittingExpense ? 'Saving...' : 'Save Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Log Remittance */}
      {isRemittanceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <Banknote className="text-emerald-600" size={20} />
                Log Daily Cash Remittance
              </h3>
              <button
                onClick={() => setIsRemittanceModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveRemittanceSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                  Date *
                </label>
                <input
                  type="date"
                  required
                  value={remDate}
                  onChange={(e) => setRemDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                    Gross Register Sales (₱)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={remGrossSales}
                    onChange={(e) => setRemGrossSales(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                    Cash Expenses (₱)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={remTotalExpenses}
                    onChange={(e) => setRemTotalExpenses(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-rose-600 outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center text-sm font-bold">
                <span className="text-slate-600">Expected Net Cash in Drawer:</span>
                <span className="text-blue-700 text-base">
                  ₱{Math.max(0, (parseFloat(remGrossSales) || 0) - (parseFloat(remTotalExpenses) || 0)).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                  Actual Cash Remitted / Counted (₱) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="0.00"
                  value={remActualCash}
                  onChange={(e) => setRemActualCash(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-emerald-50/50 border border-emerald-200 rounded-xl text-lg font-black text-emerald-700 outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                  Status
                </label>
                <select
                  value={remStatus}
                  onChange={(e) => setRemStatus(e.target.value as 'pending' | 'approved')}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="approved font-bold text-emerald-700">Approved</option>
                  <option value="pending">Pending Audit</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                  Notes / Variance Reason
                </label>
                <input
                  type="text"
                  placeholder="e.g. Shortage of ₱20 due to missing change"
                  value={remNotes}
                  onChange={(e) => setRemNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsRemittanceModalOpen(false)}
                  className="px-4 py-2.5 text-sm font-bold text-slate-500 hover:text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingRemittance}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm shadow-md disabled:opacity-50"
                >
                  {submittingRemittance ? 'Saving...' : 'Save Remittance'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-100 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertCircle size={24} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Delete Expense Record?</h3>
              <p className="text-xs text-slate-500 mt-1">This will soft-delete the expense entry safely.</p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={() => setDeletingId(null)}
                className="px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={() => confirmDeleteExpense(deletingId)}
                className="px-4 py-2 text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-md"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const DEFAULT_REFILL_PRICES: Record<string, number> = {
  '11kg-roskas': 550,
  '11kg-salpak': 550,
  '2.7kg': 210,
  '5kg': 320,
  '22kg': 1200,
  '50kg': 2500,
}

const PRODUCT_SHORT_NAMES: Record<string, string> = {
  '11kg-roskas': '11kg Roskas',
  '11kg-salpak': '11kg Salpak',
  '2.7kg': '2.7kg',
  '5kg': '5kg',
  '22kg': '22kg',
  '50kg': '50kg',
}

function RefillCalculatorWidget({ 
  onApplyCost 
}: { 
  onApplyCost: (calculatedAmount: number, tankCount: number, summaryText: string) => void 
}) {
  const { expenses } = useExpenses()
  const { orders } = useOrders()

  // Find timestamp of the most recent supplier refill batch expense
  const lastRefillExpense = useMemo(() => {
    return expenses.find(e => 
      !e.isDeleted && 
      (e.subcategory === 'Supplier Refill Batch' || e.description?.toLowerCase().includes('refilled'))
    )
  }, [expenses])

  const lastRefillDate = useMemo(() => {
    if (lastRefillExpense?.date || lastRefillExpense?.createdAt) {
      return new Date(lastRefillExpense.date || lastRefillExpense.createdAt)
    }
    // Default fallback: start of current month
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  }, [lastRefillExpense])

  // Calculate expected empty tanks collected from COMPLETED orders across ALL branches since last refill
  const expectedEmpties = useMemo(() => {
    const map: Record<string, number> = {}
    BUSINESS_CONFIG.defaultProducts.forEach(p => { map[p.id] = 0 })

    orders.forEach(o => {
      if (o.status !== 'completed') return
      const orderDate = new Date(o.createdAtISO)
      if (orderDate > lastRefillDate) {
        o.items.forEach(item => {
          if (typeof map[item.productId] === 'number') {
            map[item.productId] += item.qty
          }
        })
      }
    })

    return map
  }, [orders, lastRefillDate])

  const totalExpectedTanks = useMemo(() => {
    return Object.values(expectedEmpties).reduce((sum, n) => sum + n, 0)
  }, [expectedEmpties])

  const [quantities, setQuantities] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {}
    BUSINESS_CONFIG.defaultProducts.forEach(p => { initial[p.id] = '0' })
    return initial
  })

  const [unitPrices, setUnitPrices] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem('deb_supplier_refill_prices')
      if (saved) {
        const parsed = JSON.parse(saved)
        const initial: Record<string, string> = {}
        BUSINESS_CONFIG.defaultProducts.forEach(p => {
          initial[p.id] = String(parsed[p.id] ?? DEFAULT_REFILL_PRICES[p.id] ?? 500)
        })
        return initial
      }
    } catch (e) {
      console.error('Failed to parse saved refill prices', e)
    }

    const initial: Record<string, string> = {}
    BUSINESS_CONFIG.defaultProducts.forEach(p => {
      initial[p.id] = String(DEFAULT_REFILL_PRICES[p.id] ?? 500)
    })
    return initial
  })

  const handleUnitPriceChange = (productId: string, val: string) => {
    setUnitPrices(prev => {
      const next = { ...prev, [productId]: val }
      try {
        const numericMap: Record<string, number> = {}
        Object.entries(next).forEach(([k, v]) => {
          numericMap[k] = parseFloat(v) || 0
        })
        localStorage.setItem('deb_supplier_refill_prices', JSON.stringify(numericMap))
      } catch (e) {
        console.error('Failed to save refill prices', e)
      }
      return next
    })
  }

  const handleQtyChange = (productId: string, val: string) => {
    setQuantities(prev => ({ ...prev, [productId]: val }))
  }

  const handleResetQuantities = () => {
    const reset: Record<string, string> = {}
    BUSINESS_CONFIG.defaultProducts.forEach(p => { reset[p.id] = '0' })
    setQuantities(reset)
  }

  const handleAutoFillExpected = () => {
    const autoFilled: Record<string, string> = {}
    BUSINESS_CONFIG.defaultProducts.forEach(p => {
      autoFilled[p.id] = String(expectedEmpties[p.id] || 0)
    })
    setQuantities(autoFilled)
  }

  const { totalCost, totalTanks, summaryText } = useMemo(() => {
    let costSum = 0
    let countSum = 0
    const breakdownItems: string[] = []

    BUSINESS_CONFIG.defaultProducts.forEach(prod => {
      const q = parseFloat(quantities[prod.id]) || 0
      const p = parseFloat(unitPrices[prod.id]) || 0
      if (q > 0) {
        const subtotal = q * p
        costSum += subtotal
        countSum += q
        const label = PRODUCT_SHORT_NAMES[prod.id] || prod.name
        breakdownItems.push(`${q}x ${label}`)
      }
    })

    const summary = countSum > 0
      ? `Refilled ${countSum} tanks (${breakdownItems.join(', ')})`
      : 'Refilled empty tanks'

    return { totalCost: costSum, totalTanks: countSum, summaryText: summary }
  }, [quantities, unitPrices])

  return (
    <div className="space-y-4 w-full">
      {/* Sales Baseline Indicator Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-blue-50/80 border border-blue-200/90 rounded-xl text-xs">
        <div className="flex items-start sm:items-center gap-2.5 text-blue-900">
          <div className="p-1.5 bg-blue-600 text-white rounded-lg shrink-0 mt-0.5 sm:mt-0">
            <Sparkles size={14} />
          </div>
          <div>
            <span className="font-black block sm:inline mr-1 text-slate-900">Expected Sales Baseline:</span>
            <span className="font-medium text-slate-600">
              Completed sales across all branches since {lastRefillDate.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
          <span className="text-[11px] font-black uppercase tracking-wider px-2.5 py-1 bg-blue-100 text-blue-800 rounded-full border border-blue-200">
            {totalExpectedTanks} expected empties
          </span>
        </div>
      </div>

      {/* Tank Breakdown Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {BUSINESS_CONFIG.defaultProducts.map((product) => {
          const qty = quantities[product.id] || '0'
          const price = unitPrices[product.id] || '0'
          const qNum = parseFloat(qty) || 0
          const pNum = parseFloat(price) || 0
          const subtotal = qNum * pNum
          const expQty = expectedEmpties[product.id] || 0

          return (
            <div 
              key={product.id}
              className={`p-3.5 rounded-xl border transition-all ${
                qNum > 0 
                  ? 'bg-blue-50/50 border-blue-200 shadow-sm' 
                  : 'bg-slate-50/60 border-slate-200/80 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-black text-slate-800 tracking-tight">
                  {product.name}
                </span>
                <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200" title="Expected from completed sales">
                  Exp: <strong className="text-slate-700">{expQty}</strong>
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    Physical Qty
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={qty}
                    onChange={(e) => handleQtyChange(product.id, e.target.value)}
                    placeholder="0"
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-200 focus:ring-2 focus:ring-blue-500 rounded-lg text-slate-900 font-bold text-xs outline-none transition-all shadow-sm"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    Refill Rate (₱)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={price}
                    onChange={(e) => handleUnitPriceChange(product.id, e.target.value)}
                    placeholder="0"
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-200 focus:ring-2 focus:ring-blue-500 rounded-lg text-slate-900 font-bold text-xs outline-none transition-all shadow-sm"
                  />
                </div>
              </div>

              {/* Status / Reconciliation Discrepancy Indicator */}
              <div className="mt-2.5 pt-2 border-t border-slate-200/60 flex items-center justify-between text-xs">
                <div>
                  {qNum === expQty && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-600">
                      <CheckCircle size={11} /> Matched
                    </span>
                  )}
                  {qNum < expQty && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200" title={`${expQty - qNum} empty tanks missing based on sales`}>
                      <AlertCircle size={11} /> {expQty - qNum} missing
                    </span>
                  )}
                  {qNum > expQty && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200" title={`${qNum - expQty} extra empty tanks counted`}>
                      <Info size={11} /> +{qNum - expQty} extra
                    </span>
                  )}
                </div>

                <span className={`font-black ${qNum > 0 ? 'text-blue-700' : 'text-slate-400'}`}>
                  ₱{subtotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          )
        })}
      </div>

      {/* Summary & Action Bar */}
      <div className="bg-slate-900 text-white p-4 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4 shadow-md">
        <div className="flex items-center gap-6 text-center sm:text-left">
          <div>
            <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">
              Physical Empty Count
            </span>
            <span className="text-xl font-black text-white tracking-tight">
              {totalTanks} {totalTanks === 1 ? 'tank' : 'tanks'}
            </span>
          </div>

          <div className="h-8 w-px bg-slate-800 hidden sm:block" />

          <div>
            <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">
              Total Batch Refill Cost
            </span>
            <span className="text-2xl font-black text-emerald-400 tracking-tight">
              ₱{totalCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
          <button
            type="button"
            onClick={handleAutoFillExpected}
            disabled={totalExpectedTanks === 0}
            className="px-3 py-2 bg-blue-600 hover:bg-blue-500 active:scale-95 text-white font-bold rounded-lg text-xs disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
            title="Auto-fill quantities from expected sales"
          >
            <Wand2 size={14} />
            <span>Auto-Fill Expected</span>
          </button>

          <button
            type="button"
            onClick={handleResetQuantities}
            disabled={totalTanks === 0}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-300 font-bold rounded-lg text-xs disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer flex items-center gap-1.5"
            title="Reset physical quantities to zero"
          >
            <RotateCcw size={14} />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={() => onApplyCost(totalCost, totalTanks, summaryText)}
            disabled={totalCost <= 0}
            className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-slate-950 font-black rounded-lg text-xs shadow-md shadow-emerald-500/20 disabled:opacity-40 disabled:pointer-events-none transition-all cursor-pointer flex items-center gap-2"
          >
            <Plus size={16} className="stroke-[3]" />
            <span>Apply to New Expense</span>
          </button>
        </div>
      </div>
    </div>
  )
}

