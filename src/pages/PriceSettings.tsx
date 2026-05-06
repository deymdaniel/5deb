import { useState } from 'react'
import { Save, Tag, AlertCircle } from 'lucide-react'
import { BRANCHES } from '../lib/branches'
import { getPrices, updatePrice, DEFAULT_PRODUCTS } from '../lib/prices'

const PriceSettings = () => {
  const [prices, setPrices] = useState(getPrices())
  const [isSaved, setIsSaved] = useState(false)

  const handlePriceChange = (branchId: string, productId: string, value: string) => {
    const newPrice = Number(value)
    if (isNaN(newPrice) || newPrice < 0) return
    setIsSaved(false)
    const next = { ...prices }
    if (!next[branchId]) next[branchId] = {}
    next[branchId][productId] = newPrice
    setPrices(next)
    updatePrice(branchId, productId, newPrice)
  }

  const handleSave = () => {
    setIsSaved(true)
    setTimeout(() => setIsSaved(false), 3000)
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-2 gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-800">Price Settings</h1>
          <p className="text-slate-500 font-medium">Configure product prices per branch. Auto-saves locally.</p>
        </div>
        <button 
          onClick={handleSave}
          className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl shadow-md transition-colors flex items-center justify-center gap-2"
        >
          {isSaved ? <AlertCircle size={20} /> : <Save size={20} />}
          {isSaved ? 'Saved!' : 'Confirm Settings'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {BRANCHES.map((branch) => (
          <div key={branch.id} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-slate-800">
              <div className={`w-3 h-3 rounded-full ${branch.color}`} />
              {branch.name}
            </h2>
            
            <div className="space-y-4">
              {DEFAULT_PRODUCTS.map((prod) => (
                <div key={prod.id}>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Tag size={14} /> {prod.name}
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-slate-400">₱</span>
                    <input 
                      type="number" 
                      value={prices[branch.id]?.[prod.id] || ''}
                      onChange={(e) => handlePriceChange(branch.id, prod.id, e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-slate-50 border-none rounded-xl font-bold text-lg focus:ring-2 focus:ring-blue-500 transition-shadow" 
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default PriceSettings
