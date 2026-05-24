# Design Specification: Customer-Based Discounts

This document outlines the design and implementation details for making discounts customer-specific rather than branch/product-specific.

## 1. Problem & Context
Previously, discounts were defined globally per branch and per product type. However, discounts in the business are highly customer-specific (e.g., one customer gets a ₱50 discount per unit, while another gets ₱20).

We need a system that:
1. Stores a default discount per unit (per tank) on a per-customer basis.
2. Allows staff to enter a discount during order entry, which is then automatically saved as that customer's default discount.
3. Automatically pre-fills the discount field when that customer is selected for future orders.
4. Allows viewing and editing these default discounts in both the Customer Database and the Prices tab (where a list of discounted customers is maintained).

## 2. Database Schema Changes
We will add a new field to documents in the `customers` collection:
- `defaultDiscount?: number` (Optional, defaults to `0` or `undefined` in existing records to preserve backward compatibility).

## 3. Component & State Changes

### A. Customers Context (`src/context/CustomersContext.tsx`)
- Update `CustomerRecord` type definition to include `defaultDiscount?: number`.
- Update `upsertCustomer` to accept `defaultDiscount?: number`. If an existing customer is updated or a new customer is created, the `defaultDiscount` is saved.
- Update `createCustomer` and `updateCustomer` functions to support adding and modifying the `defaultDiscount` field.
- Implement `fetchDiscountedCustomers()` to query and return all customers where `defaultDiscount > 0`.

### B. Order Entry Page (`src/pages/OrderEntry.tsx`)
- Replace the boolean `applyDiscount` state with `discountPerUnit` (number).
- Replace the "Apply Discount" button in the sidebar with a numerical input field labeled **Discount per Unit (₱)**.
- When a customer is selected from the auto-suggest dropdown, pre-fill `discountPerUnit` with the customer's `defaultDiscount` (if available, else `0`).
- If the customer name is changed/cleared, reset the selected customer object.
- Update order total calculation:
  - If `isWholesale` is true, discounts do not apply (`discountPerUnit = 0` and input is hidden).
  - Otherwise, for each item in the cart, calculate `lineTotal = (unitPrice - discountPerUnit) * qty`.
  - Calculate `discountTotal = discountPerUnit * totalQty`.
- Upon saving the order, call `upsertCustomer` with `discountPerUnit` to save it as the customer's default discount.

### C. Customer Database (`src/pages/CustomerSearch.tsx`)
- **Add Customer Form:** Add a "Default Discount (₱)" input field.
- **Edit Customer Form:** Add a "Default Discount (₱)" input field.
- **Customer List Item:** If a customer has a `defaultDiscount > 0`, display a badge next to their name (e.g., `₱X discount/unit`).

### D. Price Settings Page (`src/pages/PriceSettings.tsx`)
- Keep the **Discounts** accordion section but replace its contents.
- Instead of showing branch-specific product tables, fetch and display a list of all customers who have a discount (`defaultDiscount > 0`).
- For each customer in the list, display a `PriceInput` allowing direct modification of their `defaultDiscount`. If edited to `0`, they are removed from the list upon refresh.

## 4. Verification Plan

### Manual Verification
1. Create a new customer "Juan Dela Cruz" and set their default discount to ₱30 in the Customer Database.
2. Start a New Order, select "Juan Dela Cruz", and verify the discount input is pre-filled with `30` and totals adjust correctly.
3. Place an order for "Maria Santos" (who has no discount), type `40` in the discount input, and save the order.
4. Go back to Customer Database and check that "Maria Santos" now has a default discount of ₱40.
5. Navigate to Price Settings -> Discounts section, verify both customers are listed, and update Maria's discount to ₱20.
6. Verify Maria's default discount is prefilled to ₱20 in a subsequent order.
