import { useState } from 'react'
import { Search, User, MapPin, Phone, History } from 'lucide-react'
import { useBranch } from '../context/BranchContext'
import { useOrders } from '../context/OrdersContext'

const CustomerSearch = () => {
  const { branch } = useBranch()
  const [query, setQuery] = useState('')
  const { searchCustomers } = useOrders()
  const results = searchCustomers(query) // Only search currently globally. Let's keep it simple.

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-2 gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-800">Customer DB</h1>
          <p className="text-slate-500 font-medium">Currently viewing <span className="font-bold">{branch.name}</span> context.</p>
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 sticky top-[72px] md:top-0 z-10">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input 
            className="w-full pl-12 pr-4 py-4 bg-slate-50 border-none rounded-xl font-medium text-lg focus:ring-2 focus:ring-blue-500 transition-shadow outline-none" 
            placeholder="Search by Name or Address..." 
            value={query} 
            onChange={(e) => setQuery(e.target.value)} 
          />
        </div>
      </div>

      <div className="space-y-4">
        {results.length === 0 && (
          <div className="p-8 text-center text-slate-500 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            <User size={48} className="mx-auto mb-3 opacity-20" />
            <p className="font-semibold">No customers found.</p>
            <p className="text-sm mt-1">Try a different name or address.</p>
          </div>
        )}
        
        {results.map((c) => (
          <div key={`${c.name}-${c.address}`} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow flex flex-col md:flex-row gap-4 justify-between">
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-lg shrink-0 mt-1">
                  {c.name.charAt(0)}
                </div>
                <div>
                  <h3 className="font-bold text-xl text-slate-800">{c.name}</h3>
                  <div className="flex items-start gap-1.5 text-slate-500 mt-1 text-sm">
                    <MapPin size={16} className="mt-0.5 shrink-0" />
                    <span>{c.address || 'No address'}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-500 mt-1 text-sm">
                    <Phone size={16} className="shrink-0" />
                    <span>{c.phone || 'No phone'}</span>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="bg-slate-50 rounded-xl p-4 md:w-48 shrink-0 flex flex-col justify-center">
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <History size={14} /> Order History
              </div>
              <div className="text-3xl font-black text-slate-800">{c.history.length}</div>
              <div className="text-sm font-semibold text-slate-500 mt-1">Total Orders</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default CustomerSearch
