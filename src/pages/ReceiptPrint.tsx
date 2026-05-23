import { useParams, Link } from 'react-router-dom'
import { useOrders, type OrderRecord } from '../context/OrdersContext'
import { Printer, AlertCircle, ArrowLeft, Loader2 } from 'lucide-react'
import { useState, useEffect } from 'react'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../lib/firebase'

const ReceiptPrint = () => {
  const { orderId } = useParams<{ orderId: string }>()
  const { getOrderById } = useOrders()
  const [localOrder, setLocalOrder] = useState<OrderRecord | null>(null)
  const [loading, setLoading] = useState(false)

  const contextOrder = orderId ? getOrderById(orderId) : null
  const order = contextOrder || localOrder

  useEffect(() => {
    if (orderId && !contextOrder && !localOrder && !loading) {
      setLoading(true)
      getDoc(doc(db, 'orders', orderId))
        .then(snap => {
          if (snap.exists()) {
            setLocalOrder({ id: snap.id, ...snap.data() } as OrderRecord)
          }
          setLoading(false)
        })
        .catch((err) => {
          console.error('Error fetching order directly:', err)
          setLoading(false)
        })
    }
  }, [orderId, contextOrder, localOrder, loading])

  const handlePrint = () => {
    window.print()
  }

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto text-center mt-20 flex flex-col items-center justify-center space-y-4 print:hidden">
        <Loader2 size={48} className="animate-spin text-blue-500" />
        <div className="font-bold text-slate-500">Loading receipt details...</div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="max-w-2xl mx-auto text-center mt-10 print:hidden">
        <div className="bg-amber-50 text-amber-800 p-8 rounded-2xl flex flex-col items-center">
          <AlertCircle size={48} className="mb-4 opacity-50" />
          <h2 className="text-2xl font-bold mb-2">Order Not Found</h2>
          <p className="font-medium opacity-80 mb-4">Please return to the order history and select an order to print.</p>
          <Link to="/history" className="px-6 py-3 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl shadow-md transition-colors flex items-center justify-center gap-2">
            <ArrowLeft size={20} /> Back to History
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="mb-6 print:hidden flex flex-col sm:flex-row justify-between items-center gap-4">
         <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">Thermal Receipt</h1>
          <p className="text-slate-500 font-bold text-base mt-1">Ready to print for 80mm thermal printers.</p>
         </div>
         <div className="flex gap-3 w-full sm:w-auto">
           <Link 
             to="/history" 
             className="flex-1 sm:flex-initial px-5 py-4 border border-slate-200 hover:bg-slate-50 font-black rounded-xl text-slate-700 text-base transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm bg-white active:scale-95"
           >
             <ArrowLeft size={20} /> History
           </Link>
           <button 
             onClick={handlePrint} 
             className="flex-1 sm:flex-initial px-6 py-4 bg-blue-600 hover:bg-blue-700 border border-blue-700 text-white font-black rounded-xl shadow-md shadow-blue-500/20 transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer text-base"
           >
             <Printer size={20} /> Print Receipt
           </button>
         </div>
      </div>

      {/* 80mm Print Container */}
      <div className="bg-white p-6 md:p-10 shadow-sm border border-slate-200 rounded-3xl flex justify-center print:p-0 print:border-none print:shadow-none print:bg-transparent">
        <div 
          className="receipt-print-container font-mono text-black" 
          style={{ width: '302px', fontSize: '14px', lineHeight: '1.4' }}
        >
          <div className="text-center mb-4">
            <h2 className="font-bold text-[20px] uppercase tracking-widest">5DEB MARKETING</h2>
            <div className="text-[12px] mt-1 space-y-0.5">
              <div>Telephone number : 87136562</div>
              <div className="flex justify-center gap-1">
                <span>CP No.</span>
                <div className="text-left">
                  <div>09297805490</div>
                  <div>09281533973</div>
                  <div>09281534337</div>
                </div>
              </div>
              <div>{new Date(order.createdAtISO).toLocaleString()}</div>
              <div>ID: {order.id.slice(0, 8)}</div>
            </div>
          </div>
          
          <div className="border-t border-dashed border-black py-2 mb-2 space-y-1">
            <div className="font-bold uppercase">Customer Info</div>
            <div>{order.customerName}{order.isWholesale ? ' (Wholesale)' : ''}</div>
            {order.customerPhone && <div>{order.customerPhone}</div>}
            <div className="whitespace-pre-wrap">{order.customerAddress}</div>
            {order.notes && (
              <div className="mt-1 pt-1 border-t border-dotted border-black/30">
                <div className="font-bold uppercase text-[10px]">Notes:</div>
                <div className="whitespace-pre-wrap italic">{order.notes}</div>
              </div>
            )}
          </div>
          
          <div className="border-t border-dashed border-black py-2 mb-2">
            <div className="font-bold uppercase mb-1">Order Items</div>
            {order.items.map((item) => (
              <div key={`${item.productId}-${item.qty}`} className="mb-1">
                <div className="flex justify-between items-start">
                  <div className="flex-1 pr-2">
                    <div>{item.productName}</div>
                    <div className="text-[10px]">{item.qty} x ₱{item.unitPriceSnapshot}</div>
                  </div>
                  <div className="font-bold">₱{item.lineTotal + (item.discountPerUnit || 0) * item.qty}</div>
                </div>
                {(item.discountPerUnit || 0) > 0 && (
                  <div className="flex justify-between text-[10px]">
                    <span>Disc: ₱{item.discountPerUnit} × {item.qty}</span>
                    <span>-₱{item.discountPerUnit * item.qty}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
          
          <div className="border-t-2 border-black pt-2 mb-4">
             {(order.discountTotal || 0) > 0 && (
               <>
                 <div className="flex justify-between items-center text-[12px]">
                   <span>Subtotal</span>
                   <span>₱{order.total + order.discountTotal}</span>
                 </div>
                 <div className="flex justify-between items-center text-[12px]">
                   <span>Discount</span>
                   <span>-₱{order.discountTotal}</span>
                 </div>
               </>
             )}
             <div className="flex justify-between items-center font-bold text-[14px]">
               <span>TOTAL</span>
               <span>₱{order.total}</span>
             </div>
             <div className="flex justify-between items-center text-[10px] mt-1">
               <span className="uppercase">Payment</span>
               <span className="uppercase">{order.paymentType}</span>
             </div>
             <div className="flex justify-between items-center text-[10px] mt-0.5">
               <span className="uppercase">Type</span>
               <span className="uppercase">{order.orderType}</span>
             </div>
             {order.handledBy && (
              <div className="flex justify-between items-center text-[10px] mt-0.5">
                <span className="uppercase">Handled By</span>
                <span className="uppercase">{order.handledBy}</span>
              </div>
             )}
          </div>

          <div className="text-center text-[10px] pb-8 mb-4 border-b-0">
            <div>THIS SERVES AS YOUR SALES INVOICE</div>
            <div className="mt-2 text-[9px]">Thank you for your trust!</div>
            <div className="mt-1">--- END ---</div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ReceiptPrint
