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
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-800">Customer DB</h1>
          <p className="text-slate-500 font-medium">
            Search, edit, and manage your customers.
          </p>
        </div>
        {user?.role === 'admin' && (
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className={`px-4 py-2.5 font-bold rounded-xl text-sm flex items-center gap-2 transition-all shrink-0 ${
              showAddForm
                ? 'bg-slate-200 text-slate-600'
                : 'bg-blue-600 text-white shadow-md hover:bg-blue-700'
            }`}
          >
            {showAddForm ? <X size={18} /> : <Plus size={18} />}
            {showAddForm ? 'Cancel' : 'Add Customer'}
          </button>
        )}
      </div>

      {/* Add Customer Form */}
      {showAddForm && (
        <div className="bg-white rounded-2xl shadow-sm border border-blue-100 p-5 space-y-3">
          <h3 className="font-bold text-slate-800 text-lg">New Customer</h3>
          <div className="flex items-center gap-2">
            <User className="text-slate-400 shrink-0" size={18} />
            <input
              className="flex-1 bg-slate-50 border border-slate-200 rounded-lg py-2.5 px-3 font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none"
              value={addForm.name}
              onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
              placeholder="Customer Name"
            />
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="text-slate-400 shrink-0" size={18} />
            <input
              className="flex-1 bg-slate-50 border border-slate-200 rounded-lg py-2.5 px-3 font-medium text-slate-700 focus:ring-2 focus:ring-blue-500 outline-none"
              value={addForm.address}
              onChange={(e) => setAddForm({ ...addForm, address: e.target.value })}
              placeholder="Address (optional)"
            />
          </div>
          <div className="flex items-center gap-2">
            <Phone className="text-slate-400 shrink-0" size={18} />
            <input
              className="flex-1 bg-slate-50 border border-slate-200 rounded-lg py-2.5 px-3 font-medium text-slate-700 focus:ring-2 focus:ring-blue-500 outline-none"
              value={addForm.phone}
              onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })}
              placeholder="Phone (optional)"
            />
          </div>
          <button
            onClick={() => setAddForm({ ...addForm, isWholesale: !addForm.isWholesale })}
            className={`w-full py-3 px-4 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-2 transition-all ${
              addForm.isWholesale
                ? 'border-purple-500 bg-purple-50 text-purple-700'
                : 'border-slate-200 text-slate-500 hover:border-slate-300'
            }`}
          >
            <Store size={16} />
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
            className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-colors shadow-md"
          >
            <Check size={18} /> Save Customer
          </button>
        </div>
      )}

      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 sticky top-[72px] md:top-0 z-10">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input 
            className="w-full pl-12 pr-4 py-4 bg-slate-50 border-none rounded-xl font-medium text-lg focus:ring-2 focus:ring-blue-500 transition-shadow outline-none" 
            placeholder="Search exactly by starting Name..." 
            value={query} 
            onChange={(e) => setQuery(e.target.value)} 
          />
        </div>
        {isLoading && (
          <div className="absolute right-8 top-1/2 -translate-y-1/2">
            <Loader2 className="animate-spin text-blue-500" size={20} />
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
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <User className="text-slate-400 shrink-0" size={18} />
                  <input
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-lg py-2 px-3 font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none"
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    placeholder="Customer Name"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="text-slate-400 shrink-0" size={18} />
                  <input
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-lg py-2 px-3 font-medium text-slate-700 focus:ring-2 focus:ring-blue-500 outline-none"
                    value={editForm.address}
                    onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                    placeholder="Address"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="text-slate-400 shrink-0" size={18} />
                  <input
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-lg py-2 px-3 font-medium text-slate-700 focus:ring-2 focus:ring-blue-500 outline-none"
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    placeholder="Phone Number"
                  />
                </div>
                <div className="flex gap-2 pt-1">
                  <button 
                    onClick={saveEdit}
                    className="flex-1 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-colors text-sm"
                  >
                    <Check size={16} /> Save
                  </button>
                  <button 
                    onClick={cancelEdit}
                    className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl flex items-center justify-center gap-2 transition-colors text-sm"
                  >
                    <X size={16} /> Cancel
                  </button>
                </div>
              </div>
            ) : (
              /* Display Mode */
              <div className="flex flex-col md:flex-row gap-4 justify-between">
                <div className="space-y-3 flex-1 min-w-0">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-lg shrink-0 mt-1">
                      {c.name.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-xl text-slate-800">{c.name}</h3>
                        {c.isWholesale && (
                          <span className="text-[10px] font-bold text-purple-600 bg-purple-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                            <Store size={10} /> WHOLESALE
                          </span>
                        )}
                      </div>
                      <div className="flex items-start gap-1.5 text-slate-500 mt-1 text-sm">
                        <MapPin size={16} className="mt-0.5 shrink-0" />
                        <span className="truncate">{c.address || 'No address'}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-500 mt-1 text-sm">
                        <Phone size={16} className="shrink-0" />
                        <span>{c.phone || 'No phone'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 md:flex-col md:items-end">
                  <div className="flex items-center gap-3 md:flex-col md:items-end">
                    <div className="bg-slate-50 rounded-xl p-4 md:w-40 shrink-0 flex flex-col justify-center">
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                        <History size={14} /> Orders
                      </div>
                      <div className="text-2xl font-black text-slate-800">{c.orderCount}</div>
                    </div>
                    <div className="flex gap-1">
                      {user?.role === 'admin' && (
                        <button
                          onClick={() => {
                            toggleWholesale(c.id, !c.isWholesale)
                            // optimistically update local state
                            setResults(results.map(res => res.id === c.id ? { ...res, isWholesale: !c.isWholesale } : res))
                          }}
                          className={`p-3 rounded-xl transition-colors shrink-0 ${
                            c.isWholesale
                              ? 'text-purple-600 bg-purple-50 hover:bg-purple-100'
                              : 'text-slate-400 hover:text-purple-600 hover:bg-purple-50'
                          }`}
                          title={c.isWholesale ? 'Remove Wholesale' : 'Mark as Wholesale'}
                        >
                          <Store size={18} />
                        </button>
                      )}
                      <button
                        onClick={() => startEdit(c)}
                        className="p-3 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors shrink-0"
                        title="Edit Customer"
                      >
                        <Pencil size={18} />
                      </button>
                      {user?.role === 'admin' && (
                        <button
                          onClick={() => setConfirmDeleteId(c.id)}
                          className="p-3 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors shrink-0"
                          title="Delete Customer"
                        >
                          <Trash2 size={18} />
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
                            className="flex-1 py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={async () => {
                              await deleteCustomer(c.id)
                              setConfirmDeleteId(null)
                              loadCustomers(pageHistory[currentPage])
                            }}
                            className="flex-1 py-3 px-4 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-colors shadow-md shadow-red-200"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Pagination Controls */}
      {results.length > 0 && (
        <div className="flex items-center justify-center gap-4 py-4">
          <button 
            onClick={prevPage}
            disabled={currentPage === 0 || isLoading}
            className={`p-3 rounded-xl flex items-center gap-2 font-bold transition-all ${currentPage === 0 ? 'text-slate-300 bg-slate-50' : 'text-slate-700 bg-white shadow-sm border border-slate-200 hover:bg-slate-50'}`}
          >
            <ChevronLeft size={20} /> Prev
          </button>
          <span className="text-sm font-bold text-slate-500">Page {currentPage + 1}</span>
          <button 
            onClick={nextPage}
            disabled={!hasMore || isLoading}
            className={`p-3 rounded-xl flex items-center gap-2 font-bold transition-all ${!hasMore ? 'text-slate-300 bg-slate-50' : 'text-slate-700 bg-white shadow-sm border border-slate-200 hover:bg-slate-50'}`}
          >
            Next <ChevronRight size={20} />
          </button>
        </div>
      )}
    </div>
  )
}

export default CustomerSearch
