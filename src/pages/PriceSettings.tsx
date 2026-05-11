import { useState } from 'react'
import { Save, Tag, AlertCircle, Store, Percent } from 'lucide-react'
import { BRANCHES } from '../lib/branches'
import { DEFAULT_PRODUCTS } from '../lib/prices'
import { usePrices } from '../context/PricesContext'

const PriceSettings = () => {
  const { prices, wholesalePrices, discounts, updatePrice, updateWholesalePrice, updateDiscount } = usePrices()
  const [isSaved, setIsSaved] = useState(false)

  const handleSave = () => {
    setIsSaved(true)
    setTimeout(() => setIsSaved(false), 3000)
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-2 gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-800">Price Settings</h1>
          <p className="text-slate-500 font-medium">Configure prices, wholesale rates, and discounts. Changes sync in real-time.</p>
        </div>
        <button 
          onClick={handleSave}
          className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 shrink-0"
        >
          {isSaved ? <AlertCircle size={20} /> : <Save size={20} />}
          {isSaved ? 'Saved!' : 'Confirm Settings'}
        </button>
      </div>

      {/* Standard Prices */}
      <div>
        <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
          <Tag className="text-blue-500" size={20} /> Standard Prices (per branch)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {BRANCHES.map((branch) => (
            <div key={branch.id} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-slate-800">
                <div className={`w-3 h-3 rounded-full ${branch.color}`} />
                {branch.name}
              </h3>
              <div className="space-y-3">
                {DEFAULT_PRODUCTS.map((prod) => (
                  <div key={prod.id}>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 block">
                      {prod.name}
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-sm">₱</span>
                      <input 
                        type="number" 
                        value={prices[branch.id]?.[prod.id] || ''}
                        onChange={(e) => {
                          const v = Number(e.target.value)
                          if (!isNaN(v) && v >= 0) updatePrice(branch.id, prod.id, v)
                        }}
                        className="w-full pl-8 pr-3 py-2.5 bg-slate-50 border-none rounded-xl font-bold text-base focus:ring-2 focus:ring-blue-500 transition-shadow" 
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Wholesale Prices (Bahay only) */}
      <div>
        <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
          <Store className="text-purple-500" size={20} /> Wholesale Prices (Bahay Branch Only)
        </h2>
        <p className="text-slate-500 text-sm mb-4 -mt-2">
          These prices apply to customers marked as "Wholesale" in the Customer DB.
        </p>
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-purple-100 max-w-md">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <h3 className="text-lg font-bold text-slate-800">Bahay — Wholesale</h3>
          </div>
          <div className="space-y-3">
            {DEFAULT_PRODUCTS.map((prod) => (
              <div key={prod.id}>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 block">
                  {prod.name}
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-purple-400 text-sm">₱</span>
                  <input 
                    type="number" 
                    value={wholesalePrices[prod.id] || ''}
                    onChange={(e) => {
                      const v = Number(e.target.value)
                      if (!isNaN(v) && v >= 0) updateWholesalePrice(prod.id, v)
                    }}
                    className="w-full pl-8 pr-3 py-2.5 bg-purple-50/50 border-none rounded-xl font-bold text-base focus:ring-2 focus:ring-purple-500 transition-shadow" 
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Discount Settings */}
      <div>
        <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
          <Percent className="text-emerald-500" size={20} /> Discount per Unit (₱)
        </h2>
        <p className="text-slate-500 text-sm mb-4 -mt-2">
          Set the peso discount per tank. Staff can toggle this on/off per order. Does not apply to wholesale customers.
        </p>
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-emerald-100 max-w-md">
          <div className="space-y-3">
            {DEFAULT_PRODUCTS.map((prod) => (
              <div key={prod.id}>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 block">
                  {prod.name}
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-emerald-500 text-sm">-₱</span>
                  <input 
                    type="number" 
                    value={discounts[prod.id] || 0}
                    onChange={(e) => {
                      const v = Number(e.target.value)
                      if (!isNaN(v) && v >= 0) updateDiscount(prod.id, v)
                    }}
                    className="w-full pl-10 pr-3 py-2.5 bg-emerald-50/50 border-none rounded-xl font-bold text-base focus:ring-2 focus:ring-emerald-500 transition-shadow" 
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default PriceSettings
