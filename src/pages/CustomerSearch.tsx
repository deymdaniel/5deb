import { useState, useEffect } from 'react'
import { Search, User, MapPin, Phone, History, Pencil, Check, X, Store, Plus, Trash2, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react'
import { useCustomers, type CustomerRecord } from '../context/CustomersContext'
import { useAuth } from '../context/AuthContext'
import { useBranch } from '../context/BranchContext'

const CustomerSearch = () => {
  const [query, setQuery] = useState('')
  const { updateCustomer, toggleWholesale, createCustomer, deleteCustomer, fetchCustomersPaginated } = useCustomers()
  const { user } = useAuth()
  const { branch } = useBranch()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState({ name: '', address: '', phone: '' })
  const [showAddForm, setShowAddForm] = useState(false)
  const [addForm, setAddForm] = useState({ name: '', address: '', phone: '', isWholesale: false })
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const [results, setResults] = useState<CustomerRecord[]>([])
  const [lastDoc, setLastDoc] = useState<any | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [pageHistory, setPageHistory] = useState<any[]>([null])
  const [currentPage, setCurrentPage] = useState(0)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    // Debounce search
    const timer = setTimeout(() => {
      setPageHistory([null])
      setCurrentPage(0)
      loadCustomers(null, true)
    }, 400)
    return () => clearTimeout(timer)
  }, [query])

  const loadCustomers = async (startDoc: any = null, isNewSearch = false) => {
    setIsLoading(true)
    try {
      const res = await fetchCustomersPaginated(10, startDoc, query)
      setResults(res.data)
      setLastDoc(res.lastDoc)
      setHasMore(res.hasMore)
      if (!isNewSearch) {
        if (!pageHistory.includes(startDoc)) {
          setPageHistory([...pageHistory, startDoc])
        }
      }
    } catch (e) {
      console.error(e)
    } finally {
      setIsLoading(false)
    }
  }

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
    setEditForm({ name: c.name, address: c.address, phone: c.phone })
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditForm({ name: '', address: '', phone: '' })
  }

  const saveEdit = async () => {
    if (!editingId || !editForm.name.trim()) return
    await updateCustomer(editingId, {
      name: editForm.name.trim(),
      address: editForm.address.trim(),
      phone: editForm.phone.trim(),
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
        <div className="bg-white rounded-2xl shadow-md border border-blue-150 p-6 space-y-4 animate-in slide-in-from-top-4 duration-250">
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
              await createCustomer(addForm.name, addForm.address, addForm.phone, branch.id, addForm.isWholesale)
              setAddForm({ name: '', address: '', phone: '', isWholesale: false })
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
                  <div className="bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3 flex sm:flex-col items-center sm:items-center gap-2 sm:gap-0.5 min-w-[120px] sm:w-36 justify-center shadow-sm">
                    <span className="text-xs font-black text-slate-500 uppercase tracking-wider flex items-center gap-1 shrink-0">
                      <History size={14} className="text-slate-400" /> Orders
                    </span>
                    <span className="text-2xl font-black text-slate-800">{c.orderCount}</span>
                  </div>
                  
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
