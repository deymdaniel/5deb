import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { initializeApp } from 'firebase/app'
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth'
import { getFirestore, doc, setDoc } from 'firebase/firestore'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Load .env.staging
const envPath = path.resolve(__dirname, '../.env.staging')
if (fs.existsSync(envPath)) {
  const envConfig = fs.readFileSync(envPath, 'utf8')
  envConfig.split('\n').forEach(line => {
    const match = line.match(/^([^=]+)=(.*)$/)
    if (match) {
      const key = match[1].trim()
      const val = match[2].trim().replace(/^["']|["']$/g, '')
      process.env[key] = val
    }
  })
}

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
}

console.log(`🌱 Initializing Firebase for project: ${firebaseConfig.projectId}...`)
const app = initializeApp(firebaseConfig)
const auth = getAuth(app)
const db = getFirestore(app)

const email = process.argv[2] || process.env.STAGING_SEED_EMAIL
const password = process.argv[3] || process.env.STAGING_SEED_PASSWORD

async function seedStaging() {
  try {
    if (email && password) {
      console.log(`🔐 Authenticating as ${email}...`)
      const cred = await signInWithEmailAndPassword(auth, email, password)
      console.log('✅ Authenticated successfully!')
      
      console.log('0. Seeding Admin User record...')
      await setDoc(doc(db, 'users', cred.user.uid), {
        uid: cred.user.uid,
        email: cred.user.email,
        displayName: 'Admin User',
        role: 'admin',
        branchAccess: ['bahay', 'pasig-line', 'project-4']
      })
    } else {
      console.log('⚠️ Running without auth (requires permissive firestore rules or admin auth)...')
    }
    console.log('1. Seeding Branches collection...')
    const branches = [
      { id: 'bahay', name: process.env.VITE_BRANCH_1_NAME || 'Bahay', isActive: true, quotaGoal: 30, color: '#ef4444' },
      { id: 'pasig-line', name: process.env.VITE_BRANCH_2_NAME || 'Pasig Line', isActive: true, quotaGoal: 30, color: '#eab308' },
      { id: 'project-4', name: process.env.VITE_BRANCH_3_NAME || 'Project 4', isActive: true, quotaGoal: 30, color: '#10b981' },
    ]

    for (const b of branches) {
      await setDoc(doc(db, 'branches', b.id), b)
    }

    console.log('2. Seeding Settings/Prices doc...')
    const defaultProducts = [
      { id: '2.7kg', name: '2.7kg Superkalan', basePrice: 300 },
      { id: '5kg', name: '5kg Half', basePrice: 450 },
      { id: '11kg-roskas', name: '11kg (Rising Sun) De Roskas', basePrice: 800 },
      { id: '11kg-salpak', name: '11kg (Shine) De Salpak', basePrice: 800 },
      { id: '22kg', name: '22kg', basePrice: 1500 },
      { id: '50kg', name: '50kg', basePrice: 3500 },
    ]

    const standardPrices = {
      bahay: { '2.7kg': 300, '5kg': 450, '11kg-roskas': 800, '11kg-salpak': 800, '22kg': 1500, '50kg': 3500 },
      'pasig-line': { '2.7kg': 300, '5kg': 450, '11kg-roskas': 800, '11kg-salpak': 800, '22kg': 1500, '50kg': 3500 },
      'project-4': { '2.7kg': 300, '5kg': 450, '11kg-roskas': 800, '11kg-salpak': 800, '22kg': 1500, '50kg': 3500 },
    }

    const wholesalePrices = {
      '2.7kg': 270, '5kg': 405, '11kg-roskas': 720, '11kg-salpak': 720, '22kg': 1350, '50kg': 3150
    }

    await setDoc(doc(db, 'settings', 'prices'), {
      standard: standardPrices,
      wholesale: wholesalePrices,
      discounts: { bahay: {}, 'pasig-line': {}, 'project-4': {} },
      customProducts: []
    })

    console.log('3. Seeding Sample Customers...')
    const sampleCustomers = [
      {
        id: 'cust-1',
        name: 'Sample Restaurant A',
        nameLowerCase: 'sample restaurant a',
        address: '123 Staging Ave, Sector 1',
        phone: '09170000001',
        isWholesale: true,
        orderCount: 5,
        lastOrderISO: new Date().toISOString(),
        branchIds: ['bahay']
      },
      {
        id: 'cust-2',
        name: 'Maria Santos',
        nameLowerCase: 'maria santos',
        address: '456 Test Street, Barangay 2',
        phone: '09180000002',
        isWholesale: false,
        orderCount: 2,
        lastOrderISO: new Date().toISOString(),
        branchIds: ['pasig-line']
      },
      {
        id: 'cust-3',
        name: 'Juan Dela Cruz',
        nameLowerCase: 'juan dela cruz',
        address: '789 Demo Blvd, Project 4',
        phone: '09190000003',
        isWholesale: false,
        orderCount: 1,
        lastOrderISO: new Date().toISOString(),
        branchIds: ['project-4']
      }
    ]

    for (const c of sampleCustomers) {
      await setDoc(doc(db, 'customers', c.id), c)
    }

    console.log('4. Seeding Sample Orders...')
    const sampleOrders = [
      {
        id: `ord-${Date.now()}-1`,
        branchId: 'bahay',
        branchName: process.env.VITE_BRANCH_1_NAME || 'Bahay',
        customerName: 'Sample Restaurant A',
        customerAddress: '123 Staging Ave, Sector 1',
        customerPhone: '09170000001',
        orderType: 'delivery',
        paymentType: 'cash',
        status: 'pending',
        isWholesale: true,
        items: [
          {
            productId: '11kg-roskas',
            productName: '11kg (Rising Sun) De Roskas',
            qty: 2,
            unitPriceSnapshot: 720,
            discountPerUnit: 0,
            lineTotal: 1440
          }
        ],
        discountTotal: 0,
        total: 1440,
        createdAtISO: new Date().toISOString()
      },
      {
        id: `ord-${Date.now()}-2`,
        branchId: 'pasig-line',
        branchName: process.env.VITE_BRANCH_2_NAME || 'Pasig Line',
        customerName: 'Maria Santos',
        customerAddress: '456 Test Street, Barangay 2',
        customerPhone: '09180000002',
        orderType: 'delivery',
        paymentType: 'gcash',
        status: 'completed',
        isWholesale: false,
        items: [
          {
            productId: '11kg-salpak',
            productName: '11kg (Shine) De Salpak',
            qty: 1,
            unitPriceSnapshot: 800,
            discountPerUnit: 0,
            lineTotal: 800
          }
        ],
        discountTotal: 0,
        total: 800,
        createdAtISO: new Date().toISOString()
      }
    ]

    for (const o of sampleOrders) {
      await setDoc(doc(db, 'orders', o.id), o)
    }

    console.log('✅ Staging database seeded successfully!')
    process.exit(0)
  } catch (err) {
    console.error('❌ Error seeding staging database:', err)
    process.exit(1)
  }
}

seedStaging()
