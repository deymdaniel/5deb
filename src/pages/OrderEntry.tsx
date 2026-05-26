import { useState, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Trash2, CheckCircle2, ShoppingBag, MapPin, Phone, User, CreditCard, Clock, FileText, X } from 'lucide-react'
import { useBranch } from '../context/BranchContext'
import { useOrders } from '../context/OrdersContext'
import { useCustomers } from '../context/CustomersContext'
import { usePrices } from '../context/PricesContext'

const OrderEntry = () => {
  const { branch } = useBranch()
  const { prices, wholesalePrices, activeProducts } = usePrices()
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
  const [discountPerUnit, setDiscountPerUnit] = useState<number>(0)

  const [suggestions, setSuggestions] = useState<any[]>([])
  const [selectedCustomerObj, setSelectedCustomerObj] = useState<any>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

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
      if (!isWholesale && discountPerUnit > 0) {
        disc += discountPerUnit * it.qty
      }
    }
    return { subtotal: sub, discountTotal: disc, total: sub - disc }
  }, [items, activePrices, discountPerUnit, isWholesale, activeProducts])

  const saveOrder = async () => {
    if (isSubmitting) return

    const normalizedItems = items
      .map((it) => {
        const p = activeProducts.find((d) => d.id === it.productId)
        const unitPrice = activePrices[it.productId] ?? p?.basePrice ?? 0
        if (!p || it.qty <= 0) return null
        const discPerUnitVal = !isWholesale ? discountPerUnit : 0
        return {
          productId: p.id,
          productName: p.name,
          qty: it.qty,
          unitPriceSnapshot: unitPrice,
          discountPerUnit: discPerUnitVal,
          lineTotal: (unitPrice - discPerUnitVal) * it.qty,
        }
      })
      .filter((it): it is NonNullable<typeof it> => it !== null)

    const finalCustomerName = (orderType === 'pickup' && !customerName.trim()) ? 'Walk-in' : customerName.trim()

    if (!finalCustomerName || (orderType === 'delivery' && !customerAddress.trim()) || normalizedItems.length === 0) {
      alert('Please fill customer details and at least one valid item.')
      return
    }

    setIsSubmitting(true)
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
      setDiscountPerUnit(0)

      navigate(`/receipt/${newOrderId}`)
      if (finalCustomerName.toLowerCase() !== 'walk-in') {
        await upsertCustomer(finalCustomerName, customerAddress.trim(), customerPhone.trim(), branch.id, discountPerUnit)
      }
    } catch (error: any) {
      console.error('Failed to create order:', error)
      alert(`Failed to save order: ${error.message || 'Unknown error'}. Check console for details.`)
    } finally {
      setIsSubmitting(false)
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
                    className="w-full pl-10 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all" 
                    placeholder="Customer Name" 
                    value={customerName} 
                    onChange={(e) => {
                      setCustomerName(e.target.value)
                      setShowSuggestions(true)
                      if (selectedCustomerObj && e.target.value !== selectedCustomerObj.name) {
                        setSelectedCustomerObj(null)
                        setDiscountPerUnit(0)
                      }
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
                          className="w-full text-left px-4 py-4 hover:bg-blue-50 focus:bg-blue-50 transition-colors border-b border-slate-100 last:border-0 cursor-pointer"
                          onClick={() => {
                          setCustomerName(sug.name)
                          setCustomerAddress(sug.address)
                          if (sug.phone) setCustomerPhone(sug.phone)
                          setSelectedCustomerObj(sug)
                          setDiscountPerUnit(sug.defaultDiscount || 0)
                          setShowSuggestions(false)
                        }}
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-base text-slate-800">{sug.name}</span>
                            {sug.isWholesale && (
                              <span className="text-[10px] font-black text-purple-700 bg-purple-100 px-2 py-0.5 rounded-full">WHOLESALE</span>
                            )}
                          </div>
                          <div className="text-xs text-slate-600 font-bold flex flex-wrap gap-x-3 gap-y-1 mt-1">
                            {sug.phone && <span className="flex items-center gap-1"><Phone size={12} /> {sug.phone}</span>}
                            {sug.address && <span className="flex items-center gap-1"><MapPin size={12} /> {sug.address}</span>}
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
                    className="w-full pl-10 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all" 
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
                      className="w-full pl-10 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all" 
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
                      className="w-full pl-10 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all min-h-[100px] resize-none" 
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
                    className="w-full pl-10 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all min-h-[80px] resize-none" 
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
                const discAmt = (!isWholesale && discountPerUnit > 0) ? discountPerUnit : 0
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
                      <div className="flex items-center bg-white border-2 border-slate-200 rounded-xl overflow-hidden h-12 shadow-sm shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            const newItems = [...items]
                            const currentQty = newItems[idx].qty
                            if (currentQty > 1) {
                              newItems[idx].qty = currentQty - 1
                              setItems(newItems)
                            }
                          }}
                          className="w-12 h-full flex items-center justify-center font-black text-xl text-slate-600 hover:bg-slate-50 border-r border-slate-200 active:bg-slate-100 transition-colors"
                        >
                          −
                        </button>
                        <input 
                          type="number" 
                          value={it.qty} 
                          min={1} 
                          onChange={(e) => {
                            const val = Number(e.target.value)
                            if (!isNaN(val) && val >= 1) {
                              const newItems = [...items]
                              newItems[idx].qty = val
                              setItems(newItems)
                            }
                          }} 
                          className="w-12 text-center font-black text-lg border-none focus:ring-0 p-0 bg-transparent" 
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const newItems = [...items]
                            newItems[idx].qty = newItems[idx].qty + 1
                            setItems(newItems)
                          }}
                          className="w-12 h-full flex items-center justify-center font-black text-xl text-slate-600 hover:bg-slate-50 border-l border-slate-200 active:bg-slate-100 transition-colors"
                        >
                          +
                        </button>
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
              <h3 className="text-sm font-black text-slate-600 uppercase tracking-wider mb-3">Order Type</h3>
              <div className="flex bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
                <button 
                  type="button"
                  onClick={() => setOrderType('delivery')}
                  className={`flex-1 py-3 text-base font-black rounded-xl transition-all cursor-pointer ${orderType === 'delivery' ? 'bg-white shadow text-primary' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Delivery
                </button>
                <button 
                  type="button"
                  onClick={() => setOrderType('pickup')}
                  className={`flex-1 py-3 text-base font-black rounded-xl transition-all cursor-pointer ${orderType === 'pickup' ? 'bg-white shadow text-primary' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Pickup
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-black text-slate-600 uppercase tracking-wider mb-3">Payment Method</h3>
              <div className="grid grid-cols-3 gap-2">
                <button 
                  type="button"
                  onClick={() => setPaymentType('cash')}
                  className={`flex flex-col items-center justify-center py-4 px-2 rounded-2xl border-2 transition-all gap-1.5 cursor-pointer ${
                    paymentType === 'cash' 
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800 shadow' 
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <CreditCard size={20} className={paymentType === 'cash' ? 'text-emerald-600' : 'text-slate-400'} />
                  <span className="text-sm font-black">Cash</span>
                </button>
                
                <button 
                  type="button"
                  onClick={() => setPaymentType('gcash')}
                  className={`flex flex-col items-center justify-center py-4 px-2 rounded-2xl border-2 transition-all gap-1.5 cursor-pointer ${
                    paymentType === 'gcash' 
                      ? 'border-blue-600 bg-blue-50 text-blue-905 shadow' 
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <svg viewBox="0 0 515 422" className={`h-5 w-auto shrink-0 ${paymentType === 'gcash' ? 'text-blue-600' : 'text-slate-400'}`} fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path fill="currentColor" opacity="1.00" d="M 148.8 12.6 C 173.9 4.4 200.6 1.0 227.0 2.7 C 265.7 4.8 303.5 18.5 335.0 41.0 C 338.4 43.5 342.1 45.8 345.0 49.0 C 350.0 54.7 352.0 62.8 350.2 70.2 C 348.4 78.2 342.1 85.0 334.3 87.4 C 326.7 89.8 318.0 88.2 311.9 83.1 C 288.4 65.0 259.8 53.6 230.3 50.8 C 219.5 49.6 208.5 49.6 197.7 50.8 C 166.6 53.9 136.5 66.4 112.3 86.3 C 85.0 108.6 65.1 140.0 57.3 174.4 C 50.1 205.6 52.3 239.0 63.9 268.9 C 76.1 300.7 98.8 328.2 127.4 346.6 C 148.8 360.3 173.5 368.8 198.7 371.2 C 208.5 372.4 218.5 372.4 228.2 371.3 C 258.7 368.7 288.2 357.0 312.4 338.3 C 318.5 333.5 327.2 332.1 334.6 334.6 C 344.8 338.1 352.1 349.0 350.8 359.8 C 350.2 366.1 346.9 372.1 341.9 375.9 C 322.7 390.9 300.9 402.4 277.7 409.8 C 247.8 419.4 215.6 421.9 184.5 417.6 C 150.0 412.8 116.8 399.0 89.0 378.0 C 62.0 357.8 40.0 330.9 25.5 300.4 C 11.3 270.5 4.4 237.1 5.6 204.0 C 6.7 163.3 20.2 123.1 44.0 90.0 C 69.6 54.0 106.7 26.3 148.8 12.6 Z" />
                    <path fill="currentColor" opacity="0.40" d="M 197.7 50.8 C 208.5 49.6 219.5 49.6 230.3 50.8 C 219.4 50.5 208.6 50.5 197.7 50.8 Z" />
                    <path fill="currentColor" opacity="1.00" d="M 441.4 69.4 C 451.8 66.3 464.0 71.2 469.0 81.0 C 493.0 127.9 503.5 181.5 499.2 234.0 C 496.2 271.4 485.9 308.3 468.6 341.6 C 462.3 353.5 445.4 357.3 434.5 349.5 C 424.4 343.0 421.1 328.5 427.1 318.0 C 460.5 252.4 460.8 171.1 427.8 105.3 C 424.8 99.9 423.2 93.5 424.7 87.4 C 426.4 78.9 433.1 71.7 441.4 69.4 Z" />
                    <path fill="currentColor" opacity="1.00" d="M 145.6 97.5 C 188.0 71.9 245.3 72.6 286.5 100.5 C 296.7 108.0 298.8 124.0 290.9 133.9 C 283.8 143.6 269.1 146.5 259.0 140.0 C 243.0 129.8 223.6 125.4 204.8 127.6 C 186.0 129.6 168.0 138.3 154.8 151.8 C 141.6 164.9 133.0 182.5 130.9 201.0 C 129.0 216.0 131.5 231.5 137.7 245.3 C 145.9 263.5 160.8 278.6 179.0 287.0 C 197.6 295.8 219.4 297.2 239.0 291.1 C 265.2 283.1 286.9 261.4 294.4 235.1 C 275.6 235.2 256.8 235.1 238.0 235.1 C 229.0 235.1 220.3 229.5 216.6 221.4 C 212.0 212.1 214.4 200.0 222.2 193.2 C 226.2 189.6 231.5 187.2 236.9 187.0 C 265.3 186.8 293.6 186.9 322.0 186.9 C 331.3 186.6 340.3 192.4 344.0 200.9 C 347.2 207.5 346.2 215.0 345.8 222.1 C 343.3 252.9 329.4 282.6 307.4 304.4 C 286.3 325.6 257.8 339.3 228.0 342.3 C 198.7 345.5 168.4 338.4 143.5 322.5 C 118.4 306.6 98.8 281.9 89.2 253.7 C 79.4 225.2 79.9 193.3 90.1 165.0 C 100.1 137.0 120.1 112.8 145.6 97.5 Z" />
                    <path fill="currentColor" opacity="1.00" d="M 376.4 110.6 C 386.7 107.9 398.4 113.2 403.2 122.7 C 429.2 177.7 429.2 244.3 403.2 299.3 C 399.9 305.8 393.3 310.6 386.0 311.8 C 377.5 313.3 368.4 309.7 363.1 302.9 C 357.6 295.8 356.6 285.6 360.6 277.6 C 380.0 235.5 379.7 185.0 360.1 143.0 C 354.2 130.1 362.6 113.6 376.4 110.6 Z" />
                  </svg>
                  <span className="text-sm font-black">GCash</span>
                </button>
                
                <button 
                  type="button"
                  onClick={() => setPaymentType('credit')}
                  className={`flex flex-col items-center justify-center py-4 px-2 rounded-2xl border-2 transition-all gap-1.5 cursor-pointer ${
                    paymentType === 'credit' 
                      ? 'border-orange-600 bg-orange-50 text-orange-800 shadow' 
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <Clock size={20} className={paymentType === 'credit' ? 'text-orange-600' : 'text-slate-400'} />
                  <span className="text-sm font-black">Credit</span>
                </button>
              </div>
            </div>

            {/* Discount per Unit Input — hidden for wholesale */}
            {!isWholesale && (
              <div>
                <h3 className="text-sm font-black text-slate-600 uppercase tracking-wider mb-3">Discount per Unit (₱)</h3>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-lg text-slate-500">₱</span>
                  <input
                    type="number"
                    min="0"
                    className="w-full pl-10 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                    placeholder="0"
                    value={discountPerUnit || ''}
                    onChange={(e) => {
                      const val = Number(e.target.value)
                      setDiscountPerUnit(isNaN(val) ? 0 : val)
                    }}
                  />
                </div>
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
              disabled={isSubmitting}
              className={`w-full py-4 text-white rounded-xl font-bold text-lg transition-all flex items-center justify-center gap-2 ${
                isSubmitting 
                  ? 'bg-emerald-400 cursor-not-allowed opacity-80' 
                  : 'bg-emerald-500 hover:bg-emerald-600 shadow-lg shadow-emerald-500/30 active:scale-95'
              }`}
            >
              {isSubmitting ? (
                'Saving...'
              ) : (
                <><CheckCircle2 size={24} /> Confirm & Save</>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default OrderEntry
