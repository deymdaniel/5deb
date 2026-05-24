import { useState, useRef, useEffect, useCallback } from 'react'
import { Tag, Store, Percent, ChevronDown, ChevronUp, User, Plus, Trash2 } from 'lucide-react'
import { BRANCHES } from '../lib/branches'
import { usePrices } from '../context/PricesContext'
import { useCustomers, type CustomerRecord } from '../context/CustomersContext'

// Stable input component — defined OUTSIDE to prevent remount on parent re-render
const PriceInput = ({ 
  value, 
  onSave,
  prefix = '₱',
  accentClass = 'text-blue-600',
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
    <div className="relative w-36 shrink-0">
      <span className={`absolute left-4 top-1/2 -translate-y-1/2 font-black text-lg ${accentClass}`}>{prefix}</span>
      <input
        type="number"
        inputMode="numeric"
        value={localValue}
        onChange={(e) => setLocalValue(e.target.value)}
        onBlur={handleBlur}
        className={`w-full pl-10 pr-3 py-3.5 ${bgClass} border border-slate-200 rounded-xl font-black text-lg text-right focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all`}
      />
    </div>
  )
}

const PriceSettings = () => {
  const { prices, wholesalePrices, updatePrice, updateWholesalePrice, activeProducts, customProducts, addCustomProduct, updateCustomProduct } = usePrices()
  const { fetchWholesaleCustomers, fetchDiscountedCustomers, updateCustomer } = useCustomers()
  
  const [openSections, setOpenSections] = useState<Set<string>>(new Set(['bahay']))
  
  const [newProdName, setNewProdName] = useState('')
  const [newProdPrice, setNewProdPrice] = useState('0')

  const [wholesaleCustomers, setWholesaleCustomers] = useState<CustomerRecord[]>([])
  const [discountedCustomers, setDiscountedCustomers] = useState<CustomerRecord[]>([])

  useEffect(() => {
    fetchWholesaleCustomers().then(setWholesaleCustomers)
  }, [fetchWholesaleCustomers])

  const loadDiscounted = useCallback(() => {
    fetchDiscountedCustomers().then(setDiscountedCustomers)
  }, [fetchDiscountedCustomers])

  useEffect(() => {
    loadDiscounted()
  }, [loadDiscounted])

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
      <div className="mb-4">
        <h1 className="text-3xl font-black tracking-tight text-slate-900">Price Settings</h1>
        <p className="text-slate-500 font-bold text-base mt-1">Tap a section to expand. Changes save when you tap out of a field.</p>
      </div>

      {/* Standard Prices — one accordion per branch */}
      {BRANCHES.map((branch) => (
        <div key={branch.id} className="space-y-1">
          <button
            onClick={() => toggleSection(branch.id)}
            className={`w-full flex items-center justify-between p-5 md:p-6 rounded-2xl bg-white shadow-sm border transition-all cursor-pointer ${
              openSections.has(branch.id) ? 'border-blue-300 ring-2 ring-blue-500/10' : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl ${branch.color} flex items-center justify-center shadow-sm shrink-0`}>
                <Tag size={22} className="text-white" />
              </div>
              <div className="text-left">
                <h3 className="text-xl font-black text-slate-900">{branch.name}</h3>
                <p className="text-sm font-bold text-slate-500 mt-0.5">Standard Prices</p>
              </div>
            </div>
            <div className="text-slate-500">
              {openSections.has(branch.id) ? <ChevronUp size={26} className="text-blue-600" /> : <ChevronDown size={26} />}
            </div>
          </button>
          {openSections.has(branch.id) && (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-1">
              {activeProducts.map((prod) => (
                <div key={prod.id} className="flex items-center justify-between gap-4 py-4 border-b border-slate-100 last:border-0">
                  <span className="text-lg font-bold text-slate-900 min-w-0">{prod.name}</span>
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
          className={`w-full flex items-center justify-between p-5 md:p-6 rounded-2xl bg-white shadow-sm border transition-all cursor-pointer ${
            openSections.has('wholesale') ? 'border-purple-300 ring-2 ring-purple-500/10' : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-purple-500 flex items-center justify-center shadow-sm shrink-0">
              <Store size={22} className="text-white" />
            </div>
            <div className="text-left">
              <h3 className="text-xl font-black text-slate-900">Wholesale Prices</h3>
              <p className="text-sm font-bold text-slate-500 mt-0.5">Bahay Branch Only</p>
            </div>
          </div>
          <div className="text-slate-500">
            {openSections.has('wholesale') ? <ChevronUp size={26} className="text-purple-600" /> : <ChevronDown size={26} />}
          </div>
        </button>
        {openSections.has('wholesale') && (
          <div className="mt-2 space-y-4">
            <div className="bg-white rounded-2xl shadow-sm border border-purple-200 p-6 space-y-1">
              {activeProducts.map((prod) => (
                <div key={prod.id} className="flex items-center justify-between gap-4 py-4 border-b border-slate-100 last:border-0">
                  <span className="text-lg font-bold text-slate-900 min-w-0">{prod.name}</span>
                  <PriceInput
                    value={wholesalePrices[prod.id] || 0}
                    onSave={(v) => updateWholesalePrice(prod.id, v)}
                    accentClass="text-purple-700"
                    bgClass="bg-purple-50/50"
                  />
                </div>
              ))}
            </div>

            {/* Wholesale Customer List */}
            <div className="bg-purple-50 rounded-2xl p-5 border border-purple-100 shadow-sm">
              <h4 className="text-sm font-black text-purple-700 uppercase tracking-wider mb-4 flex items-center gap-2">
                <User size={18} /> Wholesale Customers ({wholesaleCustomers.length})
              </h4>
              {wholesaleCustomers.length === 0 ? (
                <p className="text-base text-purple-600 font-bold">
                  No wholesale customers yet. Mark customers as wholesale from the Customer Database page.
                </p>
              ) : (
                <div className="space-y-3">
                  {wholesaleCustomers.map(c => (
                    <div key={c.id} className="flex items-center justify-between bg-white rounded-xl px-5 py-4 border border-purple-200 shadow-sm">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-black text-base shadow-sm">
                          {c.name.charAt(0).toUpperCase()}
                        </div>
                        <span className="font-extrabold text-slate-800 text-base">{c.name}</span>
                      </div>
                      <span className="text-xs font-black text-purple-700 bg-purple-100 border border-purple-200 px-3 py-1.5 rounded-full">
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
          className={`w-full flex items-center justify-between p-5 md:p-6 rounded-2xl bg-white shadow-sm border transition-all cursor-pointer ${
            openSections.has('customProducts') ? 'border-blue-300 ring-2 ring-blue-500/10' : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-500 flex items-center justify-center shadow-sm shrink-0">
              <Plus size={22} className="text-white" />
            </div>
            <div className="text-left">
              <h3 className="text-xl font-black text-slate-900">Custom Items</h3>
              <p className="text-sm font-bold text-slate-500 mt-0.5">Manage Extra Products</p>
            </div>
          </div>
          <div className="text-slate-500">
            {openSections.has('customProducts') ? <ChevronUp size={26} className="text-blue-600" /> : <ChevronDown size={26} />}
          </div>
        </button>
        {openSections.has('customProducts') && (
          <div className="mt-2 bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
            
            <div className="flex flex-col sm:flex-row gap-3 mb-4">
              <input
                className="flex-1 px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                placeholder="Item Name (e.g. Gasket)"
                value={newProdName}
                onChange={e => setNewProdName(e.target.value)}
              />
              <div className="flex gap-2">
                <div className="relative flex-1 sm:w-32">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400">₱</span>
                  <input
                    className="w-full pl-7 pr-3 py-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all text-right"
                    placeholder="Price"
                    type="number"
                    inputMode="numeric"
                    value={newProdPrice}
                    onChange={e => setNewProdPrice(e.target.value)}
                  />
                </div>
                <button
                  className="px-6 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-xl text-base shadow-md shadow-blue-500/20 cursor-pointer active:scale-95 transition-transform shrink-0"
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
                  Add Item
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {customProducts.filter(p => !p.isHidden).map((prod) => (
                <div key={prod.id} className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-slate-50 p-4 rounded-xl border border-slate-100 gap-3">
                  <div className="flex-1 w-full relative">
                    <input 
                      value={prod.name}
                      onChange={(e) => updateCustomProduct(prod.id, { name: e.target.value })}
                      className="w-full bg-transparent font-black text-lg text-slate-800 border-b-2 border-transparent focus:border-blue-500 focus:outline-none py-1 transition-colors"
                    />
                  </div>
                  <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-bold text-slate-500 text-base">Base ₱</span>
                      <input 
                        type="number"
                        inputMode="numeric"
                        value={prod.basePrice}
                        onChange={(e) => updateCustomProduct(prod.id, { basePrice: Number(e.target.value) })}
                        className="w-24 px-3 py-2 bg-white border border-slate-200 rounded-xl text-right font-black text-base focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 focus:outline-none"
                      />
                    </div>
                    <button 
                      onClick={() => updateCustomProduct(prod.id, { isHidden: true })}
                      className="w-11 h-11 flex items-center justify-center bg-white border-2 border-red-200 text-red-500 hover:bg-red-50 rounded-xl transition-all cursor-pointer shrink-0 shadow-sm"
                      title="Delete Product"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))}
              {customProducts.filter(p => !p.isHidden).length === 0 && (
                <div className="text-center text-slate-500 py-4 text-base font-bold italic">No custom items added yet.</div>
              )}
            </div>

          </div>
        )}
      </div>

      {/* Discount Settings */}
      <div>
        <button
          onClick={() => toggleSection('discounts')}
          className={`w-full flex items-center justify-between p-5 md:p-6 rounded-2xl bg-white shadow-sm border transition-all cursor-pointer ${
            openSections.has('discounts') ? 'border-emerald-300 ring-2 ring-emerald-500/10' : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-500 flex items-center justify-center shadow-sm shrink-0">
              <Percent size={22} className="text-white" />
            </div>
            <div className="text-left">
              <h3 className="text-xl font-black text-slate-900">Customer Discounts</h3>
              <p className="text-sm font-bold text-slate-500 mt-0.5">Active discount per unit per customer</p>
            </div>
          </div>
          <div className="text-slate-500">
            {openSections.has('discounts') ? <ChevronUp size={26} className="text-emerald-600" /> : <ChevronDown size={26} />}
          </div>
        </button>
        {openSections.has('discounts') && (
          <div className="mt-2 bg-white rounded-2xl shadow-sm border border-emerald-200 p-6 space-y-6">
            <p className="text-base text-slate-500 font-bold">
              Manage saved discounts for retail customers. Adjusting to ₱0 will remove the customer's default discount.
            </p>
            {discountedCustomers.length === 0 ? (
              <div className="text-center text-slate-500 py-4 text-base font-bold italic">
                No customers currently have saved discounts.
              </div>
            ) : (
              <div className="space-y-6">
                {/* Group by Branches */}
                {BRANCHES.map((branch) => {
                  const branchCustomers = discountedCustomers.filter(c => 
                    c.branchIds && c.branchIds.includes(branch.id)
                  )
                  if (branchCustomers.length === 0) return null
                  
                  return (
                    <div key={branch.id} className="space-y-3">
                      <h4 className="text-base font-black text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-2">
                        <span className={`w-3 h-3 rounded-full ${branch.color} inline-block`}></span>
                        {branch.name} Branch
                      </h4>
                      <div className="space-y-3 pl-4">
                        {branchCustomers.map((c) => (
                          <div key={c.id} className="flex items-center justify-between bg-white rounded-xl px-5 py-4 border border-emerald-105 shadow-sm">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-black text-base shadow-sm">
                                {c.name.charAt(0).toUpperCase()}
                              </div>
                              <div className="flex flex-col">
                                <span className="font-extrabold text-slate-800 text-base">{c.name}</span>
                                <span className="text-xs text-slate-500 font-semibold">{c.address || 'No address'}</span>
                              </div>
                            </div>
                            <PriceInput
                              value={c.defaultDiscount || 0}
                              onSave={async (v) => {
                                await updateCustomer(c.id, { defaultDiscount: v })
                                loadDiscounted()
                              }}
                              prefix="-₱"
                              accentClass="text-emerald-600"
                              bgClass="bg-emerald-50/50"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                })}

                {/* Legacy / Unassigned Customers */}
                {discountedCustomers.filter(c => !c.branchIds || c.branchIds.length === 0).length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-base font-black text-slate-500 flex items-center gap-2 border-b border-slate-100 pb-2">
                      <span className="w-3 h-3 rounded-full bg-slate-300 inline-block"></span>
                      Other / Legacy Customers
                    </h4>
                    <div className="space-y-3 pl-4">
                      {discountedCustomers.filter(c => !c.branchIds || c.branchIds.length === 0).map((c) => (
                        <div key={c.id} className="flex items-center justify-between bg-white rounded-xl px-5 py-4 border border-slate-100 shadow-sm">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-black text-base shadow-sm">
                              {c.name.charAt(0).toUpperCase()}
                            </div>
                            <div className="flex flex-col">
                              <span className="font-extrabold text-slate-800 text-base">{c.name}</span>
                              <span className="text-xs text-slate-500 font-semibold">{c.address || 'No address'}</span>
                            </div>
                          </div>
                          <PriceInput
                            value={c.defaultDiscount || 0}
                            onSave={async (v) => {
                              await updateCustomer(c.id, { defaultDiscount: v })
                              loadDiscounted()
                            }}
                            prefix="-₱"
                            accentClass="text-slate-600"
                            bgClass="bg-slate-50"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>


    </div>
  )
}

export default PriceSettings
