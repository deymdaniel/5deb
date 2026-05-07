import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Trash2, CheckCircle2, ShoppingBag, MapPin, Phone, User, CreditCard, Clock } from 'lucide-react'
import { useBranch } from '../context/BranchContext'
import { useOrders } from '../context/OrdersContext'
import { DEFAULT_PRODUCTS, getPricesForBranch } from '../lib/prices'

const OrderEntry = () => {
  const { branch } = useBranch()
  const branchPrices = getPricesForBranch(branch.id)
  const { createOrder, searchCustomers } = useOrders()
  const navigate = useNavigate()
  
  const [orderType, setOrderType] = useState<'delivery' | 'pickup'>('delivery')
  const [paymentType, setPaymentType] = useState<'cash' | 'gcash' | 'credit'>('cash')
  const [gcashRef, setGcashRef] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [customerAddress, setCustomerAddress] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [items, setItems] = useState([{ productId: '11kg', qty: 1 }])
  const [showSuggestions, setShowSuggestions] = useState(false)

  const suggestions = useMemo(() => {
    if (!customerName && !customerPhone) return []
    // Search mostly by name, but also phone if provided
    const query = customerName || customerPhone
    if (query.length < 2) return []
    return searchCustomers(query).slice(0, 4) // Show top 4
  }, [customerName, customerPhone])

  const total = items.reduce((acc, it) => {
    const currentPrice = branchPrices[it.productId] || 0
    return acc + currentPrice * it.qty
  }, 0)

  const saveOrder = async () => {
    const normalizedItems = items
      .map((it) => {
        const p = DEFAULT_PRODUCTS.find((d) => d.id === it.productId)
        const currentPrice = branchPrices[it.productId] || 0
        if (!p || it.qty <= 0) return null
        return {
          productId: p.id,
          productName: p.name,
          qty: it.qty,
          unitPriceSnapshot: currentPrice, // Price snapshot!
          lineTotal: currentPrice * it.qty,
        }
      })
      .filter((it): it is { productId: string; productName: string; qty: number; unitPriceSnapshot: number; lineTotal: number } => it !== null)

    if (!customerName.trim() || (orderType === 'delivery' && !customerAddress.trim()) || normalizedItems.length === 0) {
      alert('Please fill customer details and at least one valid item.')
      return
    }

    if (paymentType === 'gcash' && !gcashRef.trim()) {
      alert('Please enter the GCash Reference Number.')
      return
    }

    try {
      const newOrderId = await createOrder({
        branchId: branch.id,
        branchName: branch.name,
        customerName: customerName.trim(),
        customerAddress: customerAddress.trim(),
        customerPhone: customerPhone.trim(),
        orderType,
        paymentType,
        gcashRef: paymentType === 'gcash' ? gcashRef.trim() : undefined,
        items: normalizedItems,
        total,
      })

      // Reset state just in case, though we navigate away
      setCustomerName('')
      setCustomerAddress('')
      setCustomerPhone('')
      setItems([{ productId: '11kg', qty: 1 }])
      setGcashRef('')

      // Immediately redirect to print receipt
      navigate(`/receipt/${newOrderId}`)
    } catch (error: any) {
      console.error('Failed to create order:', error)
      alert(`Failed to save order: ${error.message || 'Unknown error'}. Check console for details.`)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">New Order</h1>
        <div className={`px-3 py-1 rounded-full text-xs font-bold text-white ${branch.color} shadow-sm`}>
          {branch.name}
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
                  <div className="absolute z-20 left-0 right-0 mt-2 bg-white rounded-xl shadow-lg border border-slate-100 overflow-hidden">
                    <div className="px-3 py-2 bg-slate-50 border-b border-slate-100 text-xs font-bold text-slate-400 uppercase">
                      Suggested Customers
                    </div>
                    {suggestions.map((sug, i) => (
                      <button
                        key={i}
                        className="w-full text-left px-4 py-3 hover:bg-blue-50 focus:bg-blue-50 transition-colors border-b border-slate-50 last:border-0"
                        onClick={() => {
                          setCustomerName(sug.name)
                          setCustomerAddress(sug.address)
                          if (sug.phone) setCustomerPhone(sug.phone)
                          setShowSuggestions(false)
                        }}
                      >
                        <div className="font-bold text-slate-800">{sug.name}</div>
                        <div className="text-xs text-slate-500 flex gap-2 mt-0.5">
                          {sug.phone && <span className="flex items-center gap-0.5"><Phone size={10} /> {sug.phone}</span>}
                          {sug.address && <span className="flex items-center gap-0.5 truncate"><MapPin size={10} /> {sug.address}</span>}
                        </div>
                      </button>
                    ))}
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
            </div>
          </div>

          {/* Items Card */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <ShoppingBag className="text-blue-500" size={20} /> Ordered Items
            </h2>
            
            <div className="space-y-3">
              {items.map((it, idx) => (
                <div key={idx} className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <select
                    className="w-full sm:flex-1 bg-white border border-slate-200 rounded-lg py-2.5 px-3 font-semibold text-slate-700 focus:ring-2 focus:ring-blue-500 outline-none"
                    value={it.productId}
                    onChange={(e) => {
                      const newItems = [...items]
                      newItems[idx].productId = e.target.value
                      setItems(newItems)
                    }}
                  >
                    {DEFAULT_PRODUCTS.map((p) => {
                      const currentPrice = branchPrices[p.id] || 0
                      return (
                        <option key={p.id} value={p.id}>{p.name} (₱{currentPrice})</option>
                      )
                    })}
                  </select>
                  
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
              ))}
            </div>

            <button 
              onClick={() => setItems([...items, { productId: '11kg', qty: 1 }])} 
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

            {paymentType === 'gcash' && (
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 block">GCash Ref No.</label>
                <input 
                  type="text"
                  placeholder="e.g. 100239482..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 font-medium focus:ring-2 focus:ring-blue-500 outline-none"
                  value={gcashRef}
                  onChange={(e) => setGcashRef(e.target.value)}
                />
              </div>
            )}

            <div className="pt-4 border-t border-slate-100">
              <div className="text-slate-500 font-medium mb-1">Total to Collect</div>
              <div className="text-4xl font-black text-slate-800">₱{total.toLocaleString()}</div>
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
