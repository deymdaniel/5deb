import { useState } from 'react'
import { Tag, Store, Percent, ChevronDown, ChevronUp, User } from 'lucide-react'
import { BRANCHES } from '../lib/branches'
import { DEFAULT_PRODUCTS } from '../lib/prices'
import { usePrices } from '../context/PricesContext'
import { useCustomers } from '../context/CustomersContext'

const PriceSettings = () => {
  const { prices, wholesalePrices, discounts, updatePrice, updateWholesalePrice, updateDiscount } = usePrices()
  const { customers } = useCustomers()
  
  // Accordion state — on desktop, all open by default
  const [openSections, setOpenSections] = useState<Set<string>>(new Set(['bahay']))

  const wholesaleCustomers = customers.filter(c => c.isWholesale)

  const toggleSection = (id: string) => {
    setOpenSections(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const SectionHeader = ({ id, icon, iconColor, title, subtitle }: { id: string, icon: React.ReactNode, iconColor: string, title: string, subtitle?: string }) => (
    <button
      onClick={() => toggleSection(id)}
      className={`w-full flex items-center justify-between p-4 md:p-5 rounded-2xl transition-all ${
        openSections.has(id) 
          ? `bg-white shadow-sm border border-slate-200` 
          : 'bg-white shadow-sm border border-slate-100 hover:border-slate-200'
      }`}
    >
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-xl ${iconColor}`}>
          {icon}
        </div>
        <div className="text-left">
          <h3 className="text-lg font-bold text-slate-800">{title}</h3>
          {subtitle && <p className="text-xs font-medium text-slate-400 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      <div className="text-slate-400">
        {openSections.has(id) ? <ChevronUp size={22} /> : <ChevronDown size={22} />}
      </div>
    </button>
  )

  const ProductPriceInput = ({ 
    prod, 
    value, 
    onChange, 
    accentColor = 'blue' 
  }: { 
    prod: typeof DEFAULT_PRODUCTS[0], 
    value: number, 
    onChange: (v: number) => void,
    accentColor?: string 
  }) => (
    <div className="flex items-center justify-between gap-4 py-3 border-b border-slate-50 last:border-0">
      <span className="text-base font-bold text-slate-800 min-w-0">{prod.name}</span>
      <div className="relative w-28 shrink-0">
        <span className={`absolute left-3 top-1/2 -translate-y-1/2 font-bold text-${accentColor}-400 text-sm`}>₱</span>
        <input 
          type="number" 
          value={value || ''}
          onChange={(e) => {
            const v = Number(e.target.value)
            if (!isNaN(v) && v >= 0) onChange(v)
          }}
          className={`w-full pl-8 pr-2 py-2.5 bg-slate-50 border-none rounded-xl font-bold text-base text-right focus:ring-2 focus:ring-${accentColor}-500 transition-shadow`}
        />
      </div>
    </div>
  )

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <div className="mb-2">
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-800">Price Settings</h1>
        <p className="text-slate-500 font-medium">Tap a section to expand. Changes sync in real-time to all devices.</p>
      </div>

      {/* Standard Prices — one accordion per branch */}
      {BRANCHES.map((branch) => (
        <div key={branch.id}>
          <SectionHeader 
            id={branch.id}
            icon={<Tag size={20} className="text-white" />}
            iconColor={`${branch.color}`}
            title={branch.name}
            subtitle="Standard Prices"
          />
          {openSections.has(branch.id) && (
            <div className="mt-1 bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
              {DEFAULT_PRODUCTS.map((prod) => (
                <ProductPriceInput
                  key={prod.id}
                  prod={prod}
                  value={prices[branch.id]?.[prod.id] || 0}
                  onChange={(v) => updatePrice(branch.id, prod.id, v)}
                />
              ))}
            </div>
          )}
        </div>
      ))}

      {/* Wholesale Prices */}
      <div>
        <SectionHeader 
          id="wholesale"
          icon={<Store size={20} className="text-white" />}
          iconColor="bg-purple-500"
          title="Wholesale Prices"
          subtitle="Bahay Branch Only"
        />
        {openSections.has('wholesale') && (
          <div className="mt-1 space-y-3">
            <div className="bg-white rounded-2xl shadow-sm border border-purple-100 p-5">
              {DEFAULT_PRODUCTS.map((prod) => (
                <ProductPriceInput
                  key={prod.id}
                  prod={prod}
                  value={wholesalePrices[prod.id] || 0}
                  onChange={(v) => updateWholesalePrice(prod.id, v)}
                  accentColor="purple"
                />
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

      {/* Discount Settings */}
      <div>
        <SectionHeader 
          id="discounts"
          icon={<Percent size={20} className="text-white" />}
          iconColor="bg-emerald-500"
          title="Discounts"
          subtitle="Per unit, in pesos"
        />
        {openSections.has('discounts') && (
          <div className="mt-1 bg-white rounded-2xl shadow-sm border border-emerald-100 p-5">
            <p className="text-sm text-slate-500 font-medium mb-4">
              Set the peso discount per tank. Staff can toggle this on/off per order. Does not apply to wholesale customers.
            </p>
            {DEFAULT_PRODUCTS.map((prod) => (
              <div key={prod.id} className="flex items-center justify-between gap-4 py-3 border-b border-slate-50 last:border-0">
                <span className="text-base font-bold text-slate-800 min-w-0">{prod.name}</span>
                <div className="relative w-28 shrink-0">
                  <span className="absolute left-2 top-1/2 -translate-y-1/2 font-bold text-emerald-500 text-sm">-₱</span>
                  <input 
                    type="number" 
                    value={discounts[prod.id] || 0}
                    onChange={(e) => {
                      const v = Number(e.target.value)
                      if (!isNaN(v) && v >= 0) updateDiscount(prod.id, v)
                    }}
                    className="w-full pl-9 pr-2 py-2.5 bg-emerald-50/50 border-none rounded-xl font-bold text-base text-right focus:ring-2 focus:ring-emerald-500 transition-shadow" 
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default PriceSettings
