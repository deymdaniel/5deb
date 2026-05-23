import { useState, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Trash2, CheckCircle2, ShoppingBag, MapPin, Phone, User, CreditCard, Clock, Tag, FileText, X } from 'lucide-react'
import { useBranch } from '../context/BranchContext'
import { useOrders } from '../context/OrdersContext'
import { useCustomers } from '../context/CustomersContext'
import { usePrices } from '../context/PricesContext'

const OrderEntry = () => {
  const { branch } = useBranch()
  const { prices, wholesalePrices, discounts, activeProducts } = usePrices()
  const { createOrder } = useOrders()
  const { searchCustomerSuggestions, upsertCustomer } = useCustomers()
  const navigate = useNavigate()
  
  const [orderType, setOrderType] = useState<'delivery' | 'pickup'>('delivery')
  const [paymentType, setPaymentType] = useState<'cash' | 'gcash' | 'credit'>('cash')
  const [customerName, setCustomerName] = useState('')
  const [customerAddress, setCustomerAddress] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [notes, setNotes] = useState('')
  const [handledBy, setHandledBy] = useState('')
  const [items, setItems] = useState([{ productId: '11kg-roskas', qty: 1 }])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [applyDiscount, setApplyDiscount] = useState(false)

  const [suggestions, setSuggestions] = useState<any[]>([])
  const [selectedCustomerObj, setSelectedCustomerObj] = useState<any>(null)

  useEffect(() => {
    const fetchSugs = async () => {
      if (!customerName && !customerPhone) {
        setSuggestions([])
        return
      }
      const query = customerName || customerPhone
      if (query.length < 2) {
        setSuggestions([])
        return
      }
      const res = await searchCustomerSuggestions(query, branch.id)
      setSuggestions(res)
    }
    fetchSugs()
  }, [customerName, customerPhone, branch.id, searchCustomerSuggestions])

  // Detect wholesale customer
  const isWholesale = useMemo(() => {
    if (selectedCustomerObj && selectedCustomerObj.name.toLowerCase() === customerName.toLowerCase()) {
      return selectedCustomerObj.isWholesale === true && branch.id === 'bahay'
    }
    const match = suggestions.find(s => s.name.toLowerCase() === customerName.toLowerCase())
    if (match) return match.isWholesale === true && branch.id === 'bahay'
    return false
  }, [selectedCustomerObj, customerName, suggestions, branch.id])

  // Get the right price list
  const activePrices = useMemo(() => {
    if (isWholesale) return wholesalePrices
    return prices[branch.id] || {}
  }, [isWholesale, wholesalePrices, prices, branch.id])

  // Calculate totals
  const { subtotal, discountTotal, total } = useMemo(() => {
    let sub = 0
    let disc = 0
    for (const it of items) {
      const p = activeProducts.find((d) => d.id === it.productId)
      const unitPrice = activePrices[it.productId] ?? p?.basePrice ?? 0
      const lineSubtotal = unitPrice * it.qty
      sub += lineSubtotal
      if (applyDiscount && !isWholesale) {
        const d = (discounts[it.productId] || 0) * it.qty
        disc += d
      }
    }
    return { subtotal: sub, discountTotal: disc, total: sub - disc }
  }, [items, activePrices, applyDiscount, isWholesale, discounts, activeProducts])

  const saveOrder = async () => {
    const normalizedItems = items
      .map((it) => {
        const p = activeProducts.find((d) => d.id === it.productId)
        const unitPrice = activePrices[it.productId] ?? p?.basePrice ?? 0
        if (!p || it.qty <= 0) return null
        const discountPerUnit = (applyDiscount && !isWholesale) ? (discounts[it.productId] || 0) : 0
        return {
          productId: p.id,
          productName: p.name,
          qty: it.qty,
          unitPriceSnapshot: unitPrice,
          discountPerUnit,
          lineTotal: (unitPrice - discountPerUnit) * it.qty,
        }
      })
      .filter((it): it is NonNullable<typeof it> => it !== null)

    const finalCustomerName = (orderType === 'pickup' && !customerName.trim()) ? 'Walk-in' : customerName.trim()

    if (!finalCustomerName || (orderType === 'delivery' && !customerAddress.trim()) || normalizedItems.length === 0) {
      alert('Please fill customer details and at least one valid item.')
      return
    }

    try {
      const newOrderId = await createOrder({
        branchId: branch.id,
        branchName: branch.name,
        customerName: finalCustomerName,
        customerAddress: customerAddress.trim(),
        customerPhone: customerPhone.trim(),
        orderType,
        paymentType,
        isWholesale,
        notes: notes.trim(),
        handledBy: handledBy.trim(),
        items: normalizedItems,
        discountTotal,
        total,
      })

      setCustomerName('')
      setCustomerAddress('')
      setCustomerPhone('')
      setNotes('')
      setHandledBy('')
      setItems([{ productId: '11kg-roskas', qty: 1 }])
      setApplyDiscount(false)

      navigate(`/receipt/${newOrderId}`)
      if (orderType === 'delivery') {
        upsertCustomer(customerName.trim(), customerAddress.trim(), customerPhone.trim(), branch.id)
      }
    } catch (error: any) {
      console.error('Failed to create order:', error)
      alert(`Failed to save order: ${error.message || 'Unknown error'}. Check console for details.`)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">New Order</h1>
        <div className="flex items-center gap-2">
          {isWholesale && (
            <div className="px-3 py-1 rounded-full text-xs font-bold text-purple-700 bg-purple-100 shadow-sm">
              Wholesale
            </div>
          )}
          <div className={`px-3 py-1 rounded-full text-xs font-bold text-white ${branch.color} shadow-sm`}>
            {branch.name}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Customer Details Card */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <User className="text-blue-500" size={20} /> Customer Details
            </h2>
            <div className="space-y-4">
              <div className="relative">
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input 
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border-none rounded-xl font-medium focus:ring-2 focus:ring-blue-500 transition-shadow" 
                    placeholder="Customer Name" 
                    value={customerName} 
                    onChange={(e) => {
                      setCustomerName(e.target.value)
                      setShowSuggestions(true)
                    }} 
                    onFocus={() => setShowSuggestions(true)}
                  />
                </div>

                {/* Auto-suggest Dropdown */}
                {showSuggestions && suggestions.length > 0 && (
                  <div className="absolute z-20 left-0 right-0 mt-2 bg-white rounded-xl shadow-lg border border-slate-100 overflow-hidden flex flex-col">
                    <div className="px-3 py-2 bg-slate-50 border-b border-slate-100 text-xs font-bold text-slate-400 uppercase flex justify-between items-center shrink-0">
                      <span>Suggested Customers</span>
                      <button
                        type="button"
                        onClick={() => setShowSuggestions(false)}
                        className="flex items-center gap-1 text-slate-400 hover:text-slate-600 bg-white hover:bg-slate-200 border border-slate-200 px-2 py-0.5 rounded-md transition-colors cursor-pointer"
                      >
                        <X size={12} /> Close
                      </button>
                    </div>
                    <div className="max-h-64 overflow-y-auto">
                      {suggestions.map((sug, i) => (
                        <button
                          key={i}
                          type="button"
                          className="w-full text-left px-4 py-3 hover:bg-blue-50 focus:bg-blue-50 transition-colors border-b border-slate-50 last:border-0"
                          onClick={() => {
                          setCustomerName(sug.name)
                          setCustomerAddress(sug.address)
                          if (sug.phone) setCustomerPhone(sug.phone)
                          setSelectedCustomerObj(sug)
                          setShowSuggestions(false)
                        }}
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-800">{sug.name}</span>
                            {sug.isWholesale && (
                              <span className="text-[10px] font-bold text-purple-600 bg-purple-100 px-1.5 py-0.5 rounded-full">WHOLESALE</span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 flex gap-2 mt-0.5">
                            {sug.phone && <span className="flex items-center gap-0.5"><Phone size={10} /> {sug.phone}</span>}
                            {sug.address && <span className="flex items-center gap-0.5 truncate"><MapPin size={10} /> {sug.address}</span>}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input 
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border-none rounded-xl font-medium focus:ring-2 focus:ring-blue-500 transition-shadow" 
                    placeholder="Phone Number (Optional)" 
                    value={customerPhone} 
                    onChange={(e) => setCustomerPhone(e.target.value)} 
                  />
                </div>
              </div>
              {orderType === 'pickup' && (
                <div>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input 
                      className="w-full pl-10 pr-4 py-3 bg-slate-50 border-none rounded-xl font-medium focus:ring-2 focus:ring-blue-500 transition-shadow" 
                      placeholder="Courier / Handled By (Optional)" 
                      value={handledBy} 
                      onChange={(e) => setHandledBy(e.target.value)} 
                    />
                  </div>
                </div>
              )}
              {orderType === 'delivery' && (
                <div>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3 text-slate-400" size={18} />
                    <textarea 
                      className="w-full pl-10 pr-4 py-3 bg-slate-50 border-none rounded-xl font-medium focus:ring-2 focus:ring-blue-500 transition-shadow min-h-[100px] resize-none" 
                      placeholder="Delivery Address" 
                      value={customerAddress} 
                      onChange={(e) => setCustomerAddress(e.target.value)} 
                    />
                  </div>
                </div>
              )}
              <div>
                <div className="relative">
                  <FileText className="absolute left-3 top-3 text-slate-400" size={18} />
                  <textarea 
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border-none rounded-xl font-medium focus:ring-2 focus:ring-blue-500 transition-shadow min-h-[80px] resize-none" 
                    placeholder="Order Notes (Optional)" 
                    value={notes} 
                    onChange={(e) => setNotes(e.target.value)} 
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Items Card */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <ShoppingBag className="text-blue-500" size={20} /> Ordered Items
            </h2>
            
            <div className="space-y-3">
              {items.map((it, idx) => {
                const pInfo = activeProducts.find((d) => d.id === it.productId)
                const unitPrice = activePrices[it.productId] ?? pInfo?.basePrice ?? 0
                const discAmt = (applyDiscount && !isWholesale) ? (discounts[it.productId] || 0) : 0
                return (
                  <div key={idx} className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <div className="flex-1 min-w-0">
                      <select
                        className="w-full bg-white border border-slate-200 rounded-lg py-3 px-3 font-bold text-base text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none"
                        value={it.productId}
                        onChange={(e) => {
                          const newItems = [...items]
                          newItems[idx].productId = e.target.value
                          setItems(newItems)
                        }}
                      >
                        {activeProducts.map((p) => {
                          const price = activePrices[p.id] ?? p.basePrice ?? 0
                          return (
                            <option key={p.id} value={p.id}>{p.name} (₱{price})</option>
                          )
                        })}
                      </select>
                      {discAmt > 0 && (
                        <div className="text-sm font-bold text-emerald-600 mt-1.5 ml-1">
                          -₱{discAmt} discount per unit
                        </div>
                      )}
                    </div>
                    
                    <div className="flex items-center justify-between w-full sm:w-auto gap-3">
                      <div className="w-full sm:w-24 bg-white border border-slate-200 rounded-lg flex items-center overflow-hidden h-[42px]">
                        <input 
                          type="number" 
                          value={it.qty} 
                          min={1} 
                          onChange={(e) => {
                            const newItems = [...items]
                            newItems[idx].qty = Number(e.target.value)
                            setItems(newItems)
                          }} 
                          className="w-full text-center font-bold text-lg border-none focus:ring-0 p-0" 
                        />
                      </div>

                      <div className="text-right font-bold text-slate-800 w-20 shrink-0">
                        ₱{((unitPrice - discAmt) * it.qty).toLocaleString()}
                      </div>

                      <button 
                        onClick={() => {
                          if (items.length > 1) {
                            setItems(items.filter((_, i) => i !== idx))
                          }
                        }} 
                        className="p-2.5 text-red-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors shrink-0"
                      >
                        <Trash2 size={20} />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>

            <button 
              onClick={() => setItems([...items, { productId: '11kg-roskas', qty: 1 }])} 
              className="mt-4 w-full py-3 border-2 border-dashed border-slate-300 text-slate-500 font-bold rounded-xl hover:border-blue-400 hover:text-blue-600 transition-colors flex items-center justify-center gap-2 bg-slate-50"
            >
              <Plus size={20} /> Add Another Item
            </button>
          </div>
        </div>

        {/* Sidebar Summary */}
        <div className="lg:col-span-1">
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 lg:sticky lg:top-24 space-y-6">
            
            <div>
              <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">Order Type</h3>
              <div className="flex bg-slate-100 p-1 rounded-xl">
                <button 
                  onClick={() => setOrderType('delivery')}
                  className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${orderType === 'delivery' ? 'bg-white shadow text-blue-700' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Delivery
                </button>
                <button 
                  onClick={() => setOrderType('pickup')}
                  className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${orderType === 'pickup' ? 'bg-white shadow text-blue-700' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Pickup
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">Payment Method</h3>
              <div className="flex flex-col gap-2">
                <div className="flex bg-slate-100 p-1 rounded-xl">
                  <button 
                    onClick={() => setPaymentType('cash')}
                    className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${paymentType === 'cash' ? 'bg-white shadow text-emerald-600' : 'text-slate-500'}`}
                  >
                    <CreditCard size={16} /> Cash
                  </button>
                  <button 
                    onClick={() => setPaymentType('gcash')}
                    className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${paymentType === 'gcash' ? 'bg-blue-500 shadow text-white' : 'text-slate-500'}`}
                  >
                    <img src="https://upload.wikimedia.org/wikipedia/commons/f/fa/GCash_logo.svg" alt="GCash" className="h-3.5 opacity-80" />
                  </button>
                </div>
                <button
                  onClick={() => setPaymentType('credit')}
                  className={`w-full py-2 px-3 text-sm font-bold rounded-xl border-2 transition-all flex items-center justify-center gap-1.5 ${paymentType === 'credit' ? 'border-orange-500 bg-orange-50 text-orange-600' : 'border-slate-200 text-slate-500 hover:border-slate-300'}`}
                >
                  <Clock size={16} /> Credit / Unpaid
                </button>
              </div>
            </div>

            {/* Discount Toggle — hidden for wholesale */}
            {!isWholesale && (
              <div>
                <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">Discount</h3>
                <button
                  onClick={() => setApplyDiscount(!applyDiscount)}
                  className={`w-full py-3 px-4 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-2 transition-all ${
                    applyDiscount
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                      : 'border-slate-200 text-slate-500 hover:border-slate-300'
                  }`}
                >
                  <Tag size={16} />
                  {applyDiscount ? '✓ Discount Applied' : 'Apply Discount'}
                </button>
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 space-y-2">
              {discountTotal > 0 && (
                <>
                  <div className="flex justify-between text-sm font-medium text-slate-500">
                    <span>Subtotal</span>
                    <span>₱{subtotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-emerald-600">
                    <span>Discount</span>
                    <span>-₱{discountTotal.toLocaleString()}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between items-end">
                <div className="text-slate-500 font-medium">Total to Collect</div>
                <div className="text-4xl font-black text-slate-800">₱{total.toLocaleString()}</div>
              </div>
            </div>

            <button 
              onClick={saveOrder} 
              className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold text-lg shadow-lg shadow-emerald-500/30 transition-transform active:scale-95 flex items-center justify-center gap-2"
            >
              <CheckCircle2 size={24} /> Confirm & Save
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default OrderEntry
