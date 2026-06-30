# LPG Business Portfolio Sanitization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create a sanitized clone of the LPG Management System under the name "LPG Business" in a new public portfolio repository `/Users/danielbiacan/Desktop/lpg-management-portfolio` with clean branding, generic branch names, and realistic fake database seed data pre-loaded in the emulator.

**Architecture:** 
1. Create a helper Node script to safely copy source and configuration files (excluding private git history, env files, and live data logs) to the target directory.
2. Write a temporary seeder component in the React codebase to populate the local emulator with clean mock data (auth accounts, customers, orders, prices, balancing).
3. Export the emulator state to `./firebase/emulator-data` inside the new portfolio repository so it starts pre-seeded.
4. Run a search-and-replace sanitization script on the portfolio directory to rename all branding, branches, and roles.

**Tech Stack:** React 19, TypeScript, Vite, Tailwind CSS, Firebase Emulator

---

### Task 1: Setup Workspace Copy Script

**Files:**
- Create: `/Users/danielbiacan/Desktop/5DEB/scratch/copy-to-portfolio.js`

- [ ] **Step 1: Write copying script**
  Create a Node script that copies files and folders from `/Users/danielbiacan/Desktop/5DEB` to `/Users/danielbiacan/Desktop/lpg-management-portfolio`, strictly omitting `.git`, `.env*`, `node_modules`, `firebase/emulator-data`, and `*.log` files.

  Write the script code:
  ```javascript
  const fs = require('fs');
  const path = require('path');

  const srcDir = '/Users/danielbiacan/Desktop/5DEB';
  const destDir = '/Users/danielbiacan/Desktop/lpg-management-portfolio';

  const excludeDirs = ['.git', 'node_modules', 'emulator-data', 'dist', '.firebase', '.agent', '.agents', 'firestore_export'];
  const excludeFiles = ['.env', '.env.local', 'firebase-debug.log', 'firestore-debug.log'];

  function copyRecursiveSync(src, dest) {
    const exists = fs.existsSync(src);
    const stats = exists && fs.statSync(src);
    const isDirectory = exists && stats.isDirectory();

    if (isDirectory) {
      const dirName = path.basename(src);
      if (excludeDirs.includes(dirName)) return;

      if (!fs.existsSync(dest)) {
        fs.mkdirSync(dest, { recursive: true });
      }

      fs.readdirSync(src).forEach((childItemName) => {
        copyRecursiveSync(path.join(src, childItemName), path.join(dest, childItemName));
      });
    } else {
      const fileName = path.basename(src);
      if (excludeFiles.includes(fileName) || fileName.endsWith('.log')) return;
      
      fs.copyFileSync(src, dest);
    }
  }

  console.log('Copying files...');
  copyRecursiveSync(srcDir, destDir);
  console.log('Copy complete!');
  ```

- [ ] **Step 2: Run copy script**
  Run the command:
  ```bash
  node scratch/copy-to-portfolio.js
  ```
  Expected: Prints "Copying files..." and "Copy complete!". Creates `/Users/danielbiacan/Desktop/lpg-management-portfolio`.

- [ ] **Step 3: Verify copied folder structure**
  List the files in the new portfolio folder to verify no sensitive data or git files were copied.

---

### Task 2: Create Temporary Client Seeder & Populate Emulator Data

**Files:**
- Modify: `/Users/danielbiacan/Desktop/5DEB/src/pages/Login.tsx` (To add temporary Seeder button/mechanism)
- Create: `/Users/danielbiacan/Desktop/5DEB/src/lib/tempSeeder.ts`

- [ ] **Step 1: Write the seeder helper `src/lib/tempSeeder.ts`**
  Write a module that registers test users, customers, and mock order history into the Firestore emulator database.

  Create `src/lib/tempSeeder.ts` with code:
  ```typescript
  import { doc, setDoc, collection } from 'firebase/firestore';
  import { createUserWithEmailAndPassword } from 'firebase/auth';
  import { auth, db } from './firebase';

  export async function runMockSeeder() {
    console.log('Seeding started...');
    
    // 1. Create Auth Users
    try {
      const adminCred = await createUserWithEmailAndPassword(auth, 'admin@lpgbusiness.com', 'password123');
      await setDoc(doc(db, 'users', adminCred.user.uid), {
        name: 'Demo Admin',
        role: 'admin',
        branchAccess: ['branch-alpha', 'branch-beta', 'branch-gamma']
      });
      
      const staffCred = await createUserWithEmailAndPassword(auth, 'staff@lpgbusiness.com', 'password123');
      await setDoc(doc(db, 'users', staffCred.user.uid), {
        name: 'Demo Staff',
        role: 'staff',
        branchAccess: ['branch-alpha']
      });
      console.log('Users seeded!');
    } catch (e) {
      console.log('Users already exist or error: ', e);
    }

    // 2. Set Up Prices
    await setDoc(doc(db, 'settings', 'prices'), {
      standard: {
        'branch-alpha': { '2.7kg': 310, '5kg': 460, '11kg-roskas': 820, '11kg-salpak': 820, '22kg': 1550, '50kg': 3600 },
        'branch-beta': { '2.7kg': 315, '5kg': 465, '11kg-roskas': 830, '11kg-salpak': 830, '22kg': 1570, '50kg': 3650 },
        'branch-gamma': { '2.7kg': 300, '5kg': 450, '11kg-roskas': 800, '11kg-salpak': 800, '22kg': 1500, '50kg': 3500 },
      },
      wholesale: { '2.7kg': 280, '5kg': 400, '11kg-roskas': 730, '11kg-salpak': 730, '22kg': 1350, '50kg': 3150 },
      discounts: {
        'branch-alpha': { '2.7kg': 0, '5kg': 0, '11kg-roskas': 0, '11kg-salpak': 0, '22kg': 0, '50kg': 0 },
        'branch-beta': { '2.7kg': 0, '5kg': 0, '11kg-roskas': 0, '11kg-salpak': 0, '22kg': 0, '50kg': 0 },
        'branch-gamma': { '2.7kg': 0, '5kg': 0, '11kg-roskas': 0, '11kg-salpak': 0, '22kg': 0, '50kg': 0 }
      }
    });
    console.log('Prices seeded!');

    // 3. Create 15 Mock Customers
    const mockCustomers = [
      { id: 'c1', name: 'John Doe', address: '123 Alpha St', phone: '09171234567', isWholesale: false, orderCount: 5 },
      { id: 'c2', name: 'Jane Smith', address: '456 Beta Ave', phone: '09181112222', isWholesale: false, orderCount: 3 },
      { id: 'c3', name: 'Mariano Bakery', address: '789 Gamma Rd', phone: '09192223333', isWholesale: true, orderCount: 15 },
      { id: 'c4', name: 'Grand Hotel', address: '101 Resort Blvd', phone: '09205555555', isWholesale: true, orderCount: 8 },
      { id: 'c5', name: 'Aling Nena Store', address: 'Street A, City', phone: '09228889999', isWholesale: false, orderCount: 2 },
      { id: 'c6', name: 'Robert Lee', address: 'Block 2 Lot 3', phone: '09054443332', isWholesale: false, orderCount: 4 },
      { id: 'c7', name: 'Gourmet Grill', address: 'High Street Food Park', phone: '09159998887', isWholesale: true, orderCount: 12 },
      { id: 'c8', name: 'Sarah Connor', address: 'Subdivision Gate 1', phone: '09277776666', isWholesale: false, orderCount: 1 },
      { id: 'c9', name: 'David Kim', address: 'Condo Tower B', phone: '09361112223', isWholesale: false, orderCount: 3 },
      { id: 'c10', name: 'Super Laundry', address: 'Commercial Space 4', phone: '09088887777', isWholesale: true, orderCount: 6 },
    ];

    for (const c of mockCustomers) {
      await setDoc(doc(db, 'customers', c.id), {
        ...c,
        nameLowerCase: c.name.toLowerCase(),
        lastOrderISO: new Date().toISOString(),
        branchIds: ['branch-alpha', 'branch-beta', 'branch-gamma'],
        defaultDiscount: 0
      });
    }
    console.log('Customers seeded!');

    // 4. Create 50 Mock Orders spread across last 30 days
    const products = [
      { id: '11kg-roskas', name: '11kg (Rising Sun) De Roskas', price: 800 },
      { id: '5kg', name: '5kg Half', price: 450 },
      { id: '2.7kg', name: '2.7kg Superkalan', price: 300 }
    ];

    const branches = [
      { id: 'branch-alpha', name: 'Branch Alpha' },
      { id: 'branch-beta', name: 'Branch Beta' },
      { id: 'branch-gamma', name: 'Branch Gamma' }
    ];

    for (let i = 0; i < 50; i++) {
      const orderId = `order-mock-${i}`;
      const branch = branches[i % branches.length];
      const customer = mockCustomers[i % mockCustomers.length];
      const orderType = i % 5 === 0 ? 'pickup' : 'delivery';
      const paymentType = i % 4 === 0 ? 'gcash' : (i % 7 === 0 ? 'credit' : 'cash');
      const status = i % 15 === 0 ? 'cancelled' : 'completed';
      
      const orderQty = (i % 3) + 1;
      const product = products[i % products.length];
      const itemPrice = customer.isWholesale ? Math.round(product.price * 0.9) : product.price;
      const lineTotal = itemPrice * orderQty;

      // Spread dates in last 30 days
      const orderDate = new Date();
      orderDate.setDate(orderDate.getDate() - (i % 30));
      orderDate.setHours(8 + (i % 10), i % 60, 0, 0);

      await setDoc(doc(db, 'orders', orderId), {
        id: orderId,
        branchId: branch.id,
        branchName: branch.name,
        customerName: customer.name,
        customerAddress: customer.address,
        customerPhone: customer.phone,
        orderType,
        paymentType,
        status,
        isWholesale: customer.isWholesale,
        items: [
          {
            productId: product.id,
            productName: product.name,
            qty: orderQty,
            unitPriceSnapshot: itemPrice,
            discountPerUnit: 0,
            lineTotal
          }
        ],
        discountTotal: 0,
        total: lineTotal,
        createdAtISO: orderDate.toISOString(),
        handledBy: 'Demo Staff'
      });
    }

    console.log('Orders seeded successfully! Seeding completed.');
  }
  ```

- [ ] **Step 2: Add trigger button in `src/pages/Login.tsx`**
  Modify `/Users/danielbiacan/Desktop/5DEB/src/pages/Login.tsx` to add a temporary button that calls `runMockSeeder()`.

  In `/Users/danielbiacan/Desktop/5DEB/src/pages/Login.tsx`, import `runMockSeeder` and add a button at the bottom of the component:
  ```typescript
  // Add this import near the top:
  import { runMockSeeder } from '../lib/tempSeeder'

  // Inside return statement, add this button near the footer (line 93):
  <div className="p-4 bg-yellow-50 text-center border-t border-yellow-200">
    <button 
      type="button" 
      onClick={async () => {
        await runMockSeeder();
        alert('Data seeded in emulator!');
      }}
      className="px-4 py-2 bg-yellow-500 text-white rounded font-bold hover:bg-yellow-600"
    >
      Seed Mock Data
    </button>
  </div>
  ```

- [ ] **Step 3: Run the emulator and seed the database**
  1. Start the emulators in your current workspace:
     ```bash
     npm run emulator
     ```
  2. In another terminal, start the app:
     ```bash
     npm run dev
     ```
  3. Open the browser, go to the login page, and click the **Seed Mock Data** button.
  4. Wait for the popup to show "Data seeded in emulator!".

- [ ] **Step 4: Export emulator data and copy it**
  1. Stop the dev server.
  2. Run the Firebase export command to export the newly populated emulator state:
     ```bash
     npx firebase-tools emulators:export ./firebase/emulator-data-clean
     ```
  3. Copy this clean emulator export to the portfolio directory:
     ```bash
     mkdir -p /Users/danielbiacan/Desktop/lpg-management-portfolio/firebase/emulator-data
     cp -R ./firebase/emulator-data-clean/* /Users/danielbiacan/Desktop/lpg-management-portfolio/firebase/emulator-data/
     ```

- [ ] **Step 5: Clean up current repository**
  Revert the changes made to `/Users/danielbiacan/Desktop/5DEB/src/pages/Login.tsx` and delete the seeder script so the current repo isn't cluttered:
  ```bash
  git checkout src/pages/Login.tsx
  rm src/lib/tempSeeder.ts
  rm -rf firebase/emulator-data-clean
  ```

---

### Task 3: Portfolio Code Sanitization & Refactoring

**Files:**
- Create: `/Users/danielbiacan/Desktop/5DEB/scratch/sanitize-portfolio.js`

- [ ] **Step 1: Write and run sanitization script**
  Create a script `scratch/sanitize-portfolio.js` that scans files inside `/Users/danielbiacan/Desktop/lpg-management-portfolio` and replaces specific names.

  Write script code:
  ```javascript
  const fs = require('fs');
  const path = require('path');

  const portfolioDir = '/Users/danielbiacan/Desktop/lpg-management-portfolio';

  const replacements = [
    // Branding
    { search: /5DEB MARKETING/g, replace: 'LPG Business' },
    { search: /5DEB Marketing/g, replace: 'LPG Business' },
    { search: /5deb/g, replace: 'lpgbusiness' },
    { search: /branch@5deb\.com/g, replace: 'branch@lpgbusiness.com' },

    // Branch names
    { search: /'bahay'/g, replace: "'branch-alpha'" },
    { search: /"bahay"/g, replace: '"branch-alpha"' },
    { search: /'Bahay'/g, replace: "'Branch Alpha'" },
    { search: /"Bahay"/g, replace: '"Branch Alpha"' },
    { search: /Bahay Branch/g, replace: 'Branch Alpha' },

    { search: /'pasig-line'/g, replace: "'branch-beta'" },
    { search: /"pasig-line"/g, replace: '"branch-beta"' },
    { search: /'Pasig Line'/g, replace: "'Branch Beta'" },
    { search: /"Pasig Line"/g, replace: '"Branch Beta"' },

    { search: /'project-4'/g, replace: "'branch-gamma'" },
    { search: /"project-4"/g, replace: '"branch-gamma"' },
    { search: /'Project 4'/g, replace: "'Branch Gamma'" },
    { search: /"Project 4"/g, replace: '"Branch Gamma"' },

    // Roles
    { search: /Admin \(Mom\)/g, replace: 'Administrator' },
    { search: /admin: 'Admin \(Mom\)'/g, replace: "admin: 'Administrator'" }
  ];

  function processDir(dir) {
    fs.readdirSync(dir).forEach(file => {
      const fullPath = path.join(dir, file);
      if (fs.statSync(fullPath).isDirectory()) {
        if (file === '.git' || file === 'node_modules' || file === 'emulator-data') return;
        processDir(fullPath);
      } else {
        const ext = path.extname(file);
        if (['.tsx', '.ts', '.html', '.json', '.js', '.md'].includes(ext)) {
          let content = fs.readFileSync(fullPath, 'utf8');
          let modified = content;
          replacements.forEach(rep => {
            modified = modified.replace(rep.search, rep.replace);
          });
          if (content !== modified) {
            fs.writeFileSync(fullPath, modified, 'utf8');
            console.log(`Sanitized: ${path.relative(portfolioDir, fullPath)}`);
          }
        }
      }
    });
  }

  console.log('Sanitizing portfolio files...');
  processDir(portfolioDir);
  console.log('Sanitization complete!');
  ```

- [ ] **Step 2: Run sanitization script**
  Run the script:
  ```bash
  node scratch/sanitize-portfolio.js
  ```
  Expected: Prints file names that were sanitized.

- [ ] **Step 3: Verify and configure portfolio repository**
  1. Open a new terminal session in the portfolio folder `/Users/danielbiacan/Desktop/lpg-management-portfolio`.
  2. Install dependencies:
     ```bash
     npm install
     ```
  3. Start the mock emulator in the portfolio workspace:
     ```bash
     npm run emulator
     ```
  4. In another terminal in the portfolio workspace, run the dev server:
     ```bash
     npm run dev
     ```
  5. Open the app in the browser, log in as `admin@lpgbusiness.com` with password `password123`.
  6. Manually verify that the app shows "LPG Business", "Branch Alpha", "Branch Beta", "Branch Gamma", and contains all 50 mock orders and stats!

- [ ] **Step 4: Initialize Git in Portfolio Directory**
  Inside `/Users/danielbiacan/Desktop/lpg-management-portfolio`:
  ```bash
  git init
  git add .
  git commit -m "Initial commit of LPG Business portfolio project"
  ```

---

### Task 4: Clean up Scratch files in current repository

**Files:**
- Delete: `/Users/danielbiacan/Desktop/5DEB/scratch/copy-to-portfolio.js`
- Delete: `/Users/danielbiacan/Desktop/5DEB/scratch/sanitize-portfolio.js`

- [ ] **Step 1: Remove temporary scripts**
  Run:
  ```bash
  rm scratch/copy-to-portfolio.js scratch/sanitize-portfolio.js
  ```
