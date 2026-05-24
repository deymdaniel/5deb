import { useState, useEffect, useMemo, useCallback } from 'react'
import { Search, User, MapPin, Phone, History, Pencil, Check, X, Store, Plus, Trash2, ChevronLeft, ChevronRight, Loader2, ChevronDown, ChevronUp, Tag } from 'lucide-react'
import { useCustomers, type CustomerRecord } from '../context/CustomersContext'
import { useAuth } from '../context/AuthContext'
import { useBranch } from '../context/BranchContext'
import { type OrderRecord } from '../context/OrdersContext'
import { collection, query, where, getDocs } from 'firebase/firestore'
import { db } from '../lib/firebase'

type HistoryPanelProps = {
  customerName: string
}

const CustomerOrderHistoryPanel = ({ customerName }: HistoryPanelProps) => {
  const [customerOrders, setCustomerOrders] = useState<OrderRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [visibleCount, setVisibleCount] = useState(10)

  useEffect(() => {
    let active = true
    setLoading(true)
    
    const fetchHistory = async () => {
      try {
        const q = query(
          collection(db, 'orders'),
          where('customerName', '==', customerName)
        )
        const snap = await getDocs(q)
        if (!active) return
        
        const list: OrderRecord[] = []
        snap.forEach(d => {
          list.push({ id: d.id, ...d.data() } as OrderRecord)
        })
        // Sort by date descending locally to avoid requiring composite indexes
        list.sort((a, b) => b.createdAtISO.localeCompare(a.createdAtISO))
        setCustomerOrders(list)
      } catch (err) {
        console.error("Error fetching customer history:", err)
      } finally {
        if (active) setLoading(false)
      }
    }
    
    fetchHistory()
    return () => { active = false }
  }, [customerName])

  const stats = useMemo(() => {
    if (customerOrders.length === 0) {
      return { totalCount: 0, lastOrder: null, firstOrder: null, usualBranch: 'N/A' }
    }
    const lastOrder = customerOrders[0]
    const firstOrder = customerOrders[customerOrders.length - 1]

    const branchCounts: Record<string, number> = {}
    customerOrders.forEach((o) => {
      branchCounts[o.branchName] = (branchCounts[o.branchName] || 0) + 1
    })
    let usualBranch = 'N/A'
    let maxCount = 0
    Object.entries(branchCounts).forEach(([name, count]) => {
      if (count > maxCount) {
        maxCount = count
        usualBranch = name
      }
    })

    return {
      totalCount: customerOrders.length,
      lastOrder,
      firstOrder,
      usualBranch
    }
  }, [customerOrders])

  if (loading) {
    return (
      <div className="mt-5 pt-5 border-t border-slate-100 flex items-center justify-center gap-2 py-4">
        <Loader2 className="animate-spin text-blue-600" size={20} />
        <span className="text-sm font-semibold text-slate-400">Loading order history...</span>
      </div>
    )
  }

  return (
    <div className="mt-5 pt-5 border-t border-slate-100 animate-in fade-in duration-200 space-y-4 text-left">
      <h4 className="font-extrabold text-slate-900 text-lg flex items-center gap-2">
        <History size={18} className="text-blue-600" /> Complete Order History
      </h4>
      
      {/* Quick Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-slate-50 border border-slate-100 p-3 rounded-xl shadow-xs">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Orders</p>
          <p className="text-lg font-black text-slate-800">{stats.totalCount}</p>
        </div>
        <div className="bg-slate-50 border border-slate-100 p-3 rounded-xl shadow-xs">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Usual Branch</p>
          <p className="text-lg font-black text-slate-800 truncate" title={stats.usualBranch}>{stats.usualBranch}</p>
        </div>
        <div className="bg-slate-50 border border-slate-100 p-3 rounded-xl shadow-xs">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Last Order</p>
          <p className="text-sm font-extrabold text-slate-800">
            {stats.lastOrder ? new Date(stats.lastOrder.createdAtISO).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A'}
          </p>
        </div>
        <div className="bg-slate-50 border border-slate-100 p-3 rounded-xl shadow-xs">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">First Order</p>
          <p className="text-sm font-extrabold text-slate-800">
            {stats.firstOrder ? new Date(stats.firstOrder.createdAtISO).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A'}
          </p>
        </div>
      </div>

      {/* Orders List / Table */}
      {customerOrders.length === 0 ? (
        <p className="text-sm font-semibold text-slate-400 italic py-2">No orders found in database matching this name.</p>
      ) : (
        <div className="space-y-2">
          <div className="hidden sm:grid grid-cols-12 gap-2 px-3 py-1.5 text-xs font-black text-slate-400 uppercase tracking-wider border-b">
            <div className="col-span-3">Date</div>
            <div className="col-span-2">Branch</div>
            <div className="col-span-3">Items</div>
            <div className="col-span-2 text-right">Total</div>
            <div className="col-span-2 text-right">Status</div>
          </div>

          <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto pr-1">
            {customerOrders.slice(0, visibleCount).map((ord) => (
              <div key={ord.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 py-3 px-3 sm:items-center text-sm hover:bg-slate-50 rounded-lg transition-colors">
                {/* Date */}
                <div className="col-span-3 font-extrabold text-slate-700">
                  {new Date(ord.createdAtISO).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </div>
                
                {/* Branch */}
                <div className="col-span-2 flex items-center gap-1.5 font-bold text-slate-600 sm:text-xs">
                  <span className="sm:hidden text-xs text-slate-400">Branch:</span>
                  {ord.branchName}
                </div>
                
                {/* Items */}
                <div className="col-span-3 font-medium text-slate-800 break-words">
                  <span className="sm:hidden text-xs text-slate-400 block font-bold">Items:</span>
                  {ord.items.map((it) => `${it.qty}x ${it.productName}`).join(', ')}
                </div>
                
                {/* Total */}
                <div className="col-span-2 sm:text-right font-black text-slate-900">
                  <span className="sm:hidden text-xs text-slate-400 font-bold">Total:</span> ₱{ord.total.toLocaleString()}
                </div>
                
                {/* Status Badge */}
                <div className="col-span-2 sm:text-right flex items-center justify-start sm:justify-end gap-1">
                  <span className="sm:hidden text-xs text-slate-400 font-bold">Status:</span>
                  <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-black ${
                    ord.status === 'completed' 
                      ? 'bg-emerald-100 text-emerald-800' 
                      : ord.status === 'cancelled'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-800'
                  }`}>
                    {ord.status.toUpperCase()}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {customerOrders.length > visibleCount && (
            <button
              onClick={() => setVisibleCount(prev => prev + 20)}
              className="w-full mt-2 py-2.5 text-sm font-black text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-xl transition-all cursor-pointer text-center border-none outline-none"
            >
              Show More Orders ({customerOrders.length - visibleCount} remaining)
            </button>
          )}
        </div>
      )}
    </div>
  )
}

const CustomerSearch = () => {
  const [query, setQuery] = useState('')
  const { updateCustomer, toggleWholesale, createCustomer, deleteCustomer, fetchCustomersPaginated } = useCustomers()
  const { user } = useAuth()
  const { branch } = useBranch()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState({ name: '', address: '', phone: '', defaultDiscount: 0 })
  const [showAddForm, setShowAddForm] = useState(false)
  const [addForm, setAddForm] = useState({ name: '', address: '', phone: '', isWholesale: false, defaultDiscount: 0 })
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [expandedCustomerId, setExpandedCustomerId] = useState<string | null>(null)

  const [results, setResults] = useState<CustomerRecord[]>([])
  const [lastDoc, setLastDoc] = useState<unknown | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [pageHistory, setPageHistory] = useState<unknown[]>([null])
  const [currentPage, setCurrentPage] = useState(0)
  const [isLoading, setIsLoading] = useState(false)

  const loadCustomers = useCallback(async (startDoc: unknown = null, isNewSearch = false) => {
    setIsLoading(true)
    try {
      const res = await fetchCustomersPaginated(10, startDoc, query)
      setResults(res.data)
      setLastDoc(res.lastDoc)
      setHasMore(res.hasMore)
      if (!isNewSearch) {
        setPageHistory(prev => {
          if (!prev.includes(startDoc)) {
            return [...prev, startDoc]
          }
          return prev
        })
      }
    } catch (e) {
      console.error(e)
    } finally {
      setIsLoading(false)
    }
  }, [fetchCustomersPaginated, query])

  useEffect(() => {
    // Debounce search
    const timer = setTimeout(() => {
      setPageHistory([null])
      setCurrentPage(0)
      loadCustomers(null, true)
    }, 400)
    return () => clearTimeout(timer)
  }, [query, loadCustomers])

  const nextPage = () => {
    if (!hasMore) return
    setCurrentPage(prev => prev + 1)
    loadCustomers(lastDoc)
  }

  const prevPage = () => {
    if (currentPage === 0) return
    const prevIndex = currentPage - 1
    setCurrentPage(prevIndex)
    loadCustomers(pageHistory[prevIndex])
  }

  const startEdit = (c: CustomerRecord) => {
    setEditingId(c.id)
    setEditForm({ name: c.name, address: c.address, phone: c.phone, defaultDiscount: c.defaultDiscount || 0 })
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditForm({ name: '', address: '', phone: '', defaultDiscount: 0 })
  }

  const saveEdit = async () => {
    if (!editingId || !editForm.name.trim()) return
    await updateCustomer(editingId, {
      name: editForm.name.trim(),
      address: editForm.address.trim(),
      phone: editForm.phone.trim(),
      defaultDiscount: Number(editForm.defaultDiscount) || 0,
    })
    setEditingId(null)
    // Refresh current page
    loadCustomers(pageHistory[currentPage])
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-2 gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">Customer Database</h1>
          <p className="text-slate-500 font-bold text-base mt-1">
            Search, edit, and manage store customers.
          </p>
        </div>
        {user?.role === 'admin' && (
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className={`px-5 py-3.5 font-black rounded-xl text-base flex items-center justify-center gap-2 transition-all shrink-0 cursor-pointer shadow-sm ${
              showAddForm
                ? 'bg-slate-100 border border-slate-300 text-slate-700 hover:bg-slate-200'
                : 'bg-blue-600 border border-blue-700 text-white hover:bg-blue-700 shadow-blue-500/20'
            }`}
          >
            {showAddForm ? <X size={20} /> : <Plus size={20} />}
            {showAddForm ? 'Cancel' : 'Add Customer'}
          </button>
        )}
      </div>

      {/* Add Customer Form */}
      {showAddForm && (
        <div className="bg-white rounded-2xl shadow-md border border-blue-200 p-6 space-y-4 animate-in slide-in-from-top-4 duration-250">
          <h3 className="font-black text-slate-900 text-xl">New Customer</h3>
          <div className="space-y-3">
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                value={addForm.name}
                onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                placeholder="Customer Name (Required)"
              />
            </div>
            <div className="relative">
              <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                value={addForm.address}
                onChange={(e) => setAddForm({ ...addForm, address: e.target.value })}
                placeholder="Address (Optional)"
              />
            </div>
            <div className="relative">
              <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                value={addForm.phone}
                onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })}
                placeholder="Phone Number (Optional)"
              />
            </div>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400">₱</span>
              <input
                type="number"
                min="0"
                className="w-full pl-8 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                value={addForm.defaultDiscount || ''}
                onChange={(e) => setAddForm({ ...addForm, defaultDiscount: Number(e.target.value) || 0 })}
                placeholder="Default Discount per Tank (₱) (Optional)"
              />
            </div>
          </div>
          <button
            onClick={() => setAddForm({ ...addForm, isWholesale: !addForm.isWholesale })}
            className={`w-full py-3.5 px-4 rounded-xl border-2 font-black text-sm flex items-center justify-center gap-2 transition-all cursor-pointer ${
              addForm.isWholesale
                ? 'border-purple-500 bg-purple-50 text-purple-700'
                : 'border-slate-200 text-slate-500 hover:border-slate-300'
            }`}
          >
            <Store size={18} />
            {addForm.isWholesale ? '✓ Wholesale Customer' : 'Mark as Wholesale'}
          </button>
          <button
            onClick={async () => {
              if (!addForm.name.trim()) return alert('Please enter a customer name.')
              await createCustomer(addForm.name, addForm.address, addForm.phone, branch.id, addForm.isWholesale, addForm.defaultDiscount || 0)
              setAddForm({ name: '', address: '', phone: '', isWholesale: false, defaultDiscount: 0 })
              setShowAddForm(false)
              loadCustomers(null, true)
            }}
            className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 text-white font-black rounded-xl flex items-center justify-center gap-2 transition-colors shadow-md shadow-emerald-500/20 text-base cursor-pointer"
          >
            <Check size={20} /> Save Customer
          </button>
        </div>
      )}

      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 sticky top-[72px] md:top-0 z-10">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={22} />
          <input 
            className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-xl font-bold text-lg text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none" 
            placeholder="Search by customer name or phone..." 
            value={query} 
            onChange={(e) => setQuery(e.target.value)} 
          />
        </div>
        {isLoading && (
          <div className="absolute right-8 top-1/2 -translate-y-1/2">
            <Loader2 className="animate-spin text-blue-500" size={22} />
          </div>
        )}
      </div>

      <div className="space-y-4">
        {!isLoading && results.length === 0 && (
          <div className="p-8 text-center text-slate-500 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            <User size={48} className="mx-auto mb-3 opacity-20" />
            <p className="font-semibold">No customers found.</p>
            <p className="text-sm mt-1">Customers are automatically added when you create orders.</p>
          </div>
        )}
        
        {results.map((c) => (
          <div key={c.id} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
            {editingId === c.id ? (
              /* Editing Mode */
              <div className="space-y-4">
                <h3 className="font-black text-slate-800 text-lg">Edit Customer Details</h3>
                <div className="space-y-3">
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input
                      className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                      placeholder="Customer Name"
                    />
                  </div>
                  <div className="relative">
                    <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input
                      className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                      value={editForm.address}
                      onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                      placeholder="Address"
                    />
                  </div>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input
                      className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                      value={editForm.phone}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                      placeholder="Phone Number"
                    />
                  </div>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400">₱</span>
                    <input
                      type="number"
                      min="0"
                      className="w-full pl-8 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                      value={editForm.defaultDiscount || ''}
                      onChange={(e) => setEditForm({ ...editForm, defaultDiscount: Number(e.target.value) || 0 })}
                      placeholder="Default Discount per Tank (₱)"
                    />
                  </div>
                </div>
                <div className="flex gap-3 pt-2">
                  <button 
                    onClick={saveEdit}
                    className="flex-1 py-3.5 bg-emerald-500 hover:bg-emerald-600 text-white font-black rounded-xl flex items-center justify-center gap-2 transition-all shadow-md shadow-emerald-100 text-base cursor-pointer"
                  >
                    <Check size={20} /> Save Changes
                  </button>
                  <button 
                    onClick={cancelEdit}
                    className="py-3.5 px-6 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl flex items-center justify-center gap-2 transition-all text-base cursor-pointer"
                  >
                    <X size={20} /> Cancel
                  </button>
                </div>
              </div>
            ) : (
              /* Display Mode */
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-4 flex-1 min-w-0">
                  <div className="w-14 h-14 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center font-black text-2xl shrink-0 mt-1 shadow-sm">
                    {c.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="font-extrabold text-xl text-slate-900 break-words">{c.name}</h3>
                      {c.isWholesale && (
                        <span className="text-xs font-black text-purple-700 bg-purple-100 border border-purple-200 px-3 py-1 rounded-full flex items-center gap-1 shadow-sm">
                          <Store size={12} /> WHOLESALE
                        </span>
                      )}
                      {c.defaultDiscount && c.defaultDiscount > 0 ? (
                        <span className="text-xs font-black text-emerald-700 bg-emerald-100 border border-emerald-200 px-3 py-1 rounded-full flex items-center gap-1 shadow-sm">
                          <Tag size={12} /> ₱{c.defaultDiscount} OFF/UNIT
                        </span>
                      ) : null}
                    </div>
                    
                    <div className="space-y-2 mt-2">
                      <div className="flex items-start gap-2 text-slate-700 font-bold text-base">
                        <MapPin size={20} className="mt-0.5 text-blue-600 shrink-0" />
                        <span className="break-words">{c.address || <span className="text-slate-400 font-medium italic">No address added</span>}</span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-700 font-bold text-base">
                        <Phone size={20} className="text-blue-600 shrink-0" />
                        <span>{c.phone || <span className="text-slate-400 font-medium italic">No phone added</span>}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-3 pt-3 sm:pt-0 border-t border-slate-100 sm:border-0 shrink-0">
                  <button
                    onClick={() => setExpandedCustomerId(expandedCustomerId === c.id ? null : c.id)}
                    className={`border rounded-2xl px-4 py-3 flex sm:flex-col items-center sm:items-center gap-2 sm:gap-0.5 min-w-[120px] sm:w-36 justify-center shadow-sm transition-all cursor-pointer active:scale-95 group ${
                      expandedCustomerId === c.id
                        ? 'bg-blue-50 border-blue-200 text-blue-700 font-black'
                        : 'bg-slate-50 border-slate-100 hover:bg-blue-50 hover:border-blue-200 text-slate-800'
                    }`}
                    title="View Order History"
                  >
                    <span className="text-xs font-black text-slate-500 uppercase tracking-wider flex items-center gap-1 shrink-0 group-hover:text-blue-600">
                      <History size={14} className="text-slate-400 group-hover:text-blue-500" /> Orders
                    </span>
                    <div className="flex items-center gap-1">
                      <span className="text-2xl font-black text-slate-800 group-hover:text-blue-700">{c.orderCount}</span>
                      {expandedCustomerId === c.id ? (
                        <ChevronUp size={16} className="text-blue-600" />
                      ) : (
                        <ChevronDown size={16} className="text-slate-400 group-hover:text-blue-500" />
                      )}
                    </div>
                  </button>
                  
                  <div className="flex gap-2">
                    {user?.role === 'admin' && (
                      <button
                        onClick={() => {
                          toggleWholesale(c.id, !c.isWholesale)
                          setResults(results.map(res => res.id === c.id ? { ...res, isWholesale: !c.isWholesale } : res))
                        }}
                        className={`w-12 h-12 rounded-xl flex items-center justify-center border-2 transition-all shrink-0 cursor-pointer ${
                          c.isWholesale
                            ? 'text-purple-700 bg-purple-50 border-purple-300 hover:bg-purple-100 hover:border-purple-400 shadow-sm'
                            : 'text-slate-400 bg-white border-slate-200 hover:text-purple-700 hover:bg-purple-50 hover:border-purple-300'
                        }`}
                        title={c.isWholesale ? 'Remove Wholesale' : 'Mark as Wholesale'}
                      >
                        <Store size={20} />
                      </button>
                    )}
                    <button
                      onClick={() => startEdit(c)}
                      className="w-12 h-12 rounded-xl flex items-center justify-center bg-white border-2 border-slate-200 text-slate-600 hover:text-blue-600 hover:bg-blue-50 hover:border-blue-300 transition-all shrink-0 cursor-pointer"
                      title="Edit Customer"
                    >
                      <Pencil size={20} />
                    </button>
                    {user?.role === 'admin' && (
                      <button
                        onClick={() => setConfirmDeleteId(c.id)}
                        className="w-12 h-12 rounded-xl flex items-center justify-center bg-white border-2 border-slate-200 text-slate-600 hover:text-red-600 hover:bg-red-50 hover:border-red-300 transition-all shrink-0 cursor-pointer"
                        title="Delete Customer"
                      >
                        <Trash2 size={20} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Delete Confirmation Modal */}
                {confirmDeleteId === c.id && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl flex flex-col items-center text-center animate-in fade-in zoom-in duration-200">
                      <div className="w-16 h-16 rounded-full bg-red-100 text-red-500 flex items-center justify-center mb-4">
                        <Trash2 size={32} />
                      </div>
                      <h3 className="text-xl font-bold text-slate-800 mb-2">Delete Customer?</h3>
                      <p className="text-slate-500 mb-6">
                        Are you sure you want to completely delete <strong>"{c.name}"</strong>? This action cannot be undone.
                      </p>
                      <div className="flex gap-3 w-full">
                        <button
                          onClick={() => setConfirmDeleteId(null)}
                          className="flex-1 py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={async () => {
                            await deleteCustomer(c.id)
                            setConfirmDeleteId(null)
                            loadCustomers(pageHistory[currentPage])
                          }}
                          className="flex-1 py-3 px-4 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-colors shadow-md shadow-red-200 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Expanded Order History Accordion */}
            {expandedCustomerId === c.id && (
              <CustomerOrderHistoryPanel customerName={c.name} />
            )}
          </div>
        ))}
      </div>

      {/* Pagination Controls */}
      {results.length > 0 && (
        <div className="flex items-center justify-center gap-6 py-4">
          <button 
            onClick={prevPage}
            disabled={currentPage === 0 || isLoading}
            className={`py-3.5 px-6 rounded-xl flex items-center gap-2 font-black transition-all text-base cursor-pointer ${
              currentPage === 0 
                ? 'text-slate-300 bg-slate-50 border border-slate-100' 
                : 'text-slate-800 bg-white shadow-sm border border-slate-200 hover:bg-slate-50 hover:border-slate-300 active:scale-95'
            }`}
          >
            <ChevronLeft size={22} /> Prev
          </button>
          <span className="text-base font-black text-slate-700">Page {currentPage + 1}</span>
          <button 
            onClick={nextPage}
            disabled={!hasMore || isLoading}
            className={`py-3.5 px-6 rounded-xl flex items-center gap-2 font-black transition-all text-base cursor-pointer ${
              !hasMore 
                ? 'text-slate-300 bg-slate-50 border border-slate-100' 
                : 'text-slate-800 bg-white shadow-sm border border-slate-200 hover:bg-slate-50 hover:border-slate-300 active:scale-95'
            }`}
          >
            Next <ChevronRight size={22} />
          </button>
        </div>
      )}
    </div>
  )
}

export default CustomerSearch
