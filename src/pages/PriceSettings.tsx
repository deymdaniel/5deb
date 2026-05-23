import { useState, useRef, useEffect } from 'react'
import { Tag, Store, Percent, ChevronDown, ChevronUp, User, Plus, Trash2 } from 'lucide-react'
import { BRANCHES } from '../lib/branches'
import { usePrices } from '../context/PricesContext'
import { useCustomers, type CustomerRecord } from '../context/CustomersContext'

// Stable input component — defined OUTSIDE to prevent remount on parent re-render
const PriceInput = ({ 
  value, 
  onSave,
  prefix = '₱',
  accentClass = 'text-blue-400',
  bgClass = 'bg-slate-50',
}: { 
  value: number
  onSave: (v: number) => void
  prefix?: string
  accentClass?: string
  bgClass?: string
}) => {
  const [localValue, setLocalValue] = useState(String(value || ''))
  const prevValue = useRef(value)

  // Sync from parent only when the actual upstream value changes
  useEffect(() => {
    if (value !== prevValue.current) {
      setLocalValue(String(value || ''))
      prevValue.current = value
    }
  }, [value])

  const handleBlur = () => {
    const num = Number(localValue)
    if (!isNaN(num) && num >= 0 && num !== value) {
      onSave(num)
    }
  }

  return (
    <div className="relative w-28 shrink-0">
      <span className={`absolute left-3 top-1/2 -translate-y-1/2 font-bold text-sm ${accentClass}`}>{prefix}</span>
      <input
        type="number"
        inputMode="numeric"
        value={localValue}
        onChange={(e) => setLocalValue(e.target.value)}
        onBlur={handleBlur}
        className={`w-full pl-8 pr-2 py-2.5 ${bgClass} border-none rounded-xl font-bold text-base text-right focus:ring-2 focus:ring-blue-500 transition-shadow`}
      />
    </div>
  )
}

const PriceSettings = () => {
  const { prices, wholesalePrices, discounts, updatePrice, updateWholesalePrice, updateDiscount, activeProducts, customProducts, addCustomProduct, updateCustomProduct } = usePrices()
  const { migrateCustomersToBahay, fetchWholesaleCustomers } = useCustomers()
  
  const [openSections, setOpenSections] = useState<Set<string>>(new Set(['bahay']))
  
  const [newProdName, setNewProdName] = useState('')
  const [newProdPrice, setNewProdPrice] = useState('0')

  const [wholesaleCustomers, setWholesaleCustomers] = useState<CustomerRecord[]>([])

  useEffect(() => {
    fetchWholesaleCustomers().then(setWholesaleCustomers)
  }, [])

  const toggleSection = (id: string) => {
    setOpenSections(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <div className="mb-2">
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-800">Price Settings</h1>
        <p className="text-slate-500 font-medium">Tap a section to expand. Changes save when you tap out of a field.</p>
      </div>

      {/* Standard Prices — one accordion per branch */}
      {BRANCHES.map((branch) => (
        <div key={branch.id}>
          <button
            onClick={() => toggleSection(branch.id)}
            className="w-full flex items-center justify-between p-4 md:p-5 rounded-2xl bg-white shadow-sm border border-slate-100 hover:border-slate-200 transition-all"
          >
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-xl ${branch.color}`}>
                <Tag size={20} className="text-white" />
              </div>
              <div className="text-left">
                <h3 className="text-lg font-bold text-slate-800">{branch.name}</h3>
                <p className="text-xs font-medium text-slate-400 mt-0.5">Standard Prices</p>
              </div>
            </div>
            <div className="text-slate-400">
              {openSections.has(branch.id) ? <ChevronUp size={22} /> : <ChevronDown size={22} />}
            </div>
          </button>
          {openSections.has(branch.id) && (
            <div className="mt-1 bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
              {activeProducts.map((prod) => (
                <div key={prod.id} className="flex items-center justify-between gap-4 py-3 border-b border-slate-50 last:border-0">
                  <span className="text-base font-bold text-slate-800 min-w-0">{prod.name}</span>
                  <PriceInput
                    value={prices[branch.id]?.[prod.id] || 0}
                    onSave={(v) => updatePrice(branch.id, prod.id, v)}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      ))}

      {/* Wholesale Prices */}
      <div>
        <button
          onClick={() => toggleSection('wholesale')}
          className="w-full flex items-center justify-between p-4 md:p-5 rounded-2xl bg-white shadow-sm border border-slate-100 hover:border-slate-200 transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-purple-500">
              <Store size={20} className="text-white" />
            </div>
            <div className="text-left">
              <h3 className="text-lg font-bold text-slate-800">Wholesale Prices</h3>
              <p className="text-xs font-medium text-slate-400 mt-0.5">Bahay Branch Only</p>
            </div>
          </div>
          <div className="text-slate-400">
            {openSections.has('wholesale') ? <ChevronUp size={22} /> : <ChevronDown size={22} />}
          </div>
        </button>
        {openSections.has('wholesale') && (
          <div className="mt-1 space-y-3">
            <div className="bg-white rounded-2xl shadow-sm border border-purple-100 p-5">
              {activeProducts.map((prod) => (
                <div key={prod.id} className="flex items-center justify-between gap-4 py-3 border-b border-slate-50 last:border-0">
                  <span className="text-base font-bold text-slate-800 min-w-0">{prod.name}</span>
                  <PriceInput
                    value={wholesalePrices[prod.id] || 0}
                    onSave={(v) => updateWholesalePrice(prod.id, v)}
                    accentClass="text-purple-400"
                    bgClass="bg-purple-50/50"
                  />
                </div>
              ))}
            </div>

            {/* Wholesale Customer List */}
            <div className="bg-purple-50 rounded-2xl p-4 border border-purple-100">
              <h4 className="text-sm font-bold text-purple-700 uppercase tracking-wider mb-3 flex items-center gap-2">
                <User size={16} /> Wholesale Customers ({wholesaleCustomers.length})
              </h4>
              {wholesaleCustomers.length === 0 ? (
                <p className="text-sm text-purple-400 font-medium">
                  No wholesale customers yet. Mark customers as wholesale from the Customer DB page.
                </p>
              ) : (
                <div className="space-y-2">
                  {wholesaleCustomers.map(c => (
                    <div key={c.id} className="flex items-center justify-between bg-white rounded-xl px-4 py-3 border border-purple-100">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-sm">
                          {c.name.charAt(0)}
                        </div>
                        <span className="font-bold text-slate-800">{c.name}</span>
                      </div>
                      <span className="text-xs font-bold text-purple-600 bg-purple-100 px-2 py-1 rounded-full">
                        {c.orderCount} orders
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Custom Products Settings */}
      <div>
        <button
          onClick={() => toggleSection('customProducts')}
          className="w-full flex items-center justify-between p-4 md:p-5 rounded-2xl bg-white shadow-sm border border-slate-100 hover:border-slate-200 transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-blue-500">
              <Plus size={20} className="text-white" />
            </div>
            <div className="text-left">
              <h3 className="text-lg font-bold text-slate-800">Custom Items</h3>
              <p className="text-xs font-medium text-slate-400 mt-0.5">Manage Extra Products</p>
            </div>
          </div>
          <div className="text-slate-400">
            {openSections.has('customProducts') ? <ChevronUp size={22} /> : <ChevronDown size={22} />}
          </div>
        </button>
        {openSections.has('customProducts') && (
          <div className="mt-1 bg-white rounded-2xl shadow-sm border border-blue-100 p-5 space-y-4">
            
            <div className="flex gap-2 mb-4">
              <input
                className="flex-1 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500"
                placeholder="Item Name (e.g. Gasket)"
                value={newProdName}
                onChange={e => setNewProdName(e.target.value)}
              />
              <input
                className="w-24 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold focus:ring-2 focus:ring-blue-500 text-right"
                placeholder="Price"
                type="number"
                inputMode="numeric"
                value={newProdPrice}
                onChange={e => setNewProdPrice(e.target.value)}
              />
              <button
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl"
                onClick={() => {
                  if(newProdName.trim() && !isNaN(Number(newProdPrice))) {
                    addCustomProduct({
                      id: `custom-${Date.now()}`,
                      name: newProdName.trim(),
                      basePrice: Number(newProdPrice),
                      isCustom: true,
                      isHidden: false
                    })
                    setNewProdName('')
                    setNewProdPrice('0')
                  }
                }}
              >
                Add
              </button>
            </div>

            <div className="space-y-2">
              {customProducts.filter(p => !p.isHidden).map((prod) => (
                <div key={prod.id} className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-slate-50 p-3 rounded-xl border border-slate-100 gap-3">
                  <div className="flex-1 w-full relative">
                    <input 
                      value={prod.name}
                      onChange={(e) => updateCustomProduct(prod.id, { name: e.target.value })}
                      className="w-full bg-transparent font-bold text-slate-800 border-b border-transparent focus:border-blue-300 focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="font-bold text-slate-500 text-sm">Base ₱</span>
                      <input 
                        type="number"
                        inputMode="numeric"
                        value={prod.basePrice}
                        onChange={(e) => updateCustomProduct(prod.id, { basePrice: Number(e.target.value) })}
                        className="w-20 px-2 py-1 bg-white border border-slate-200 rounded-lg text-right font-bold focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                    <button 
                      onClick={() => updateCustomProduct(prod.id, { isHidden: true })}
                      className="p-2 bg-white border border-red-200 text-red-500 hover:bg-red-50 rounded-lg transition-colors ml-auto"
                      title="Delete Product"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
              {customProducts.filter(p => !p.isHidden).length === 0 && (
                <div className="text-center text-slate-400 py-2 text-sm font-medium">No custom items added yet.</div>
              )}
            </div>

          </div>
        )}
      </div>

      {/* Discount Settings */}
      <div>
        <button
          onClick={() => toggleSection('discounts')}
          className="w-full flex items-center justify-between p-4 md:p-5 rounded-2xl bg-white shadow-sm border border-slate-100 hover:border-slate-200 transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-500">
              <Percent size={20} className="text-white" />
            </div>
            <div className="text-left">
              <h3 className="text-lg font-bold text-slate-800">Discounts</h3>
              <p className="text-xs font-medium text-slate-400 mt-0.5">Per unit, in pesos</p>
            </div>
          </div>
          <div className="text-slate-400">
            {openSections.has('discounts') ? <ChevronUp size={22} /> : <ChevronDown size={22} />}
          </div>
        </button>
        {openSections.has('discounts') && (
          <div className="mt-1 bg-white rounded-2xl shadow-sm border border-emerald-100 p-5">
            <p className="text-sm text-slate-500 font-medium mb-4">
              Set the peso discount per tank. Staff can toggle this on/off per order. Does not apply to wholesale customers.
            </p>
            {activeProducts.map((prod) => (
              <div key={prod.id} className="flex items-center justify-between gap-4 py-3 border-b border-slate-50 last:border-0">
                <span className="text-base font-bold text-slate-800 min-w-0">{prod.name}</span>
                <PriceInput
                  value={discounts[prod.id] || 0}
                  onSave={(v) => updateDiscount(prod.id, v)}
                  prefix="-₱"
                  accentClass="text-emerald-500"
                  bgClass="bg-emerald-50/50"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Database Tools */}
      <div>
        <button
          onClick={() => toggleSection('dbTools')}
          className="w-full flex items-center justify-between p-4 md:p-5 rounded-2xl bg-white shadow-sm border border-slate-100 hover:border-slate-200 transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-orange-500">
              <Store size={20} className="text-white" />
            </div>
            <div className="text-left">
              <h3 className="text-lg font-bold text-slate-800">Database Tools</h3>
              <p className="text-xs font-medium text-slate-400 mt-0.5">Admin Maintenance</p>
            </div>
          </div>
          <div className="text-slate-400">
            {openSections.has('dbTools') ? <ChevronUp size={22} /> : <ChevronDown size={22} />}
          </div>
        </button>
        {openSections.has('dbTools') && (
          <div className="mt-1 bg-white rounded-2xl shadow-sm border border-orange-100 p-5">
            <p className="text-sm text-slate-500 font-medium mb-4">
              Use these tools to fix data if necessary.
            </p>
            <button
              onClick={async () => {
                if (confirm('Migrate all customers to Bahay branch and add lowercase names for search? This cannot be undone.')) {
                  try {
                    await migrateCustomersToBahay()
                    alert('Migration complete.')
                  } catch (e) {
                    alert('Migration failed. Check console.')
                    console.error(e)
                  }
                }
              }}
              className="px-4 py-2 bg-orange-100 text-orange-700 font-bold rounded-xl hover:bg-orange-200 transition-colors"
            >
              Run Customer Migration Script
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default PriceSettings
