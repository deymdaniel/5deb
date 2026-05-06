import { BRANCHES } from './branches';
import type { OrderRecord } from './orders';
import { getPricesForBranch, DEFAULT_PRODUCTS } from './prices';

export const seedOrders = () => {
  // If the user already has seed data but with '50kg', we will just override it 
  // to clean up the bad test records. Otherwise we generate fresh.
  
  const mockOrders: OrderRecord[] = [];
  
  // Create a pool of repeating customers
  const customers = Array.from({ length: 15 }, (_, i) => ({
    name: `Customer ${i + 1}`,
    address: `Street ${i + 1}, Barangay ${i % 5}`,
    phone: `091234567${i.toString().padStart(2, '0')}`
  }));

  let baseId = 1;

  const addOrdersForDate = (dateInfo: Date, count: number) => {
    for(let i=0; i<count; i++) {
        const cust = customers[Math.floor(Math.random() * customers.length)];
        const branch = BRANCHES[Math.floor(Math.random() * BRANCHES.length)];
        const prices = getPricesForBranch(branch.id);
        
        // Randomly pick a product
        const prod = DEFAULT_PRODUCTS[Math.floor(Math.random() * DEFAULT_PRODUCTS.length)];
        const unitPriceSnapshot = prices[prod.id] || prod.basePrice;
        const qty = Math.floor(Math.random() * 2) + 1; // 1 or 2 tanks

        // randomize time inside the day for realism
        const orderDate = new Date(dateInfo);
        orderDate.setHours(8 + Math.floor(Math.random() * 10), Math.floor(Math.random() * 60));

        mockOrders.push({
          id: `MOCK-${baseId++}-${crypto.randomUUID().slice(0, 8)}`,
          branchId: branch.id,
          branchName: branch.name,
          customerName: cust.name,
          customerAddress: cust.address,
          customerPhone: cust.phone,
          orderType: Math.random() > 0.5 ? 'delivery' : 'pickup',
          paymentType: Math.random() > 0.3 ? 'cash' : 'gcash',
          status: 'completed',
          items: [{
            productId: prod.id,
            productName: prod.name,
            qty,
            unitPriceSnapshot,
            lineTotal: qty * unitPriceSnapshot
          }],
          total: qty * unitPriceSnapshot,
          createdAtISO: orderDate.toISOString()
        });
    }
  }

  // 25 for today
  addOrdersForDate(new Date(), 20 + Math.floor(Math.random() * 10));

  // Past 7 days
  for (let i = 1; i <= 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    addOrdersForDate(d, 20 + Math.floor(Math.random() * 10));
  }

  // Past months (generate about 20 orders randomly placed in each of the past 12 months)
  for (let i = 1; i <= 12; i++) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    d.setDate(Math.floor(Math.random() * 28) + 1); // random day
    addOrdersForDate(d, 20 + Math.floor(Math.random() * 10));
  }

  // Past years (generate random day per month for the last 3 years)
  for (let y = 1; y <= 3; y++) {
    for (let m = 0; m < 12; m++) {
        const d = new Date();
        d.setFullYear(d.getFullYear() - y);
        d.setMonth(m);
        d.setDate(Math.floor(Math.random() * 28) + 1); // random day
        addOrdersForDate(d, 10 + Math.floor(Math.random() * 5));
    }
  }

  // Override explicitly to clean up the bad 50kg ones
  localStorage.setItem('lpg-orders', JSON.stringify(mockOrders));
  window.location.reload();
};
