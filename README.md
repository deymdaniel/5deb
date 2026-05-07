# Multi-Branch LPG Management System

React + Vite + Tailwind + Firebase scaffold for a 3-branch LPG workflow:
- Bahay
- Pasig Line
- Project 4

## Current Implementation

- Multi-branch selector with branch color tags.
- RBAC scaffold:
  - Staff/Secretary: Dashboard, Order Entry, Customer Search, Receipt.
  - Admin (Mom): full pages including Hauling, Price Settings, Reports.
- Order entry supports:
  - Delivery vs Pickup toggle
  - Cash vs GCash
  - Default products: 11kg, 5kg, 2.7kg (Superkalan)
  - Price snapshotting in each saved order item.
- Dashboard quota cards:
  - Per-branch deliveries today vs goal of 30.
  - Pickups excluded from quota count.
- Consolidated Balancing page:
  - Cash + GCash totals across all 3 branches (daily).
  - Plant payment + branch expenses inputs.
  - Net profit computation.
- Searchable customer list from saved order history.
- 58mm-style printable receipt from latest order.

## Quick Start

```bash
npm install
npm run dev
```

Build check:

```bash
npm run build
```

## Demo Auth (Current)

Login page currently includes a role picker for fast testing:
- Staff/Secretary
- Admin (Mom)

This is local/demo auth storage for now; Firebase Auth integration is scaffolded and can replace this flow.

## Firebase Folder Structure

- `firebase/.firebaserc`
- `firebase/firebase.json`
- `firebase/firestore.rules`
- `firebase/firestore.indexes.json`
- `firebase/seed/branches.seed.json`
- `firebase/seed/users.seed.json`

## Environment Variables

Create `.env` from `.env.example` and fill Firebase keys:

```bash
cp .env.example .env
```

For GitHub Actions / Firebase Hosting deploys, add the same `VITE_FIREBASE_*` values as repository secrets so the production build can inline them at build time.

## Notes

- Data persistence for orders/customers currently uses localStorage for quick iteration.
- Firebase read/write wiring is prepared and can be enabled for production data.
