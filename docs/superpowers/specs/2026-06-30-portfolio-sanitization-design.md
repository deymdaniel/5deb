# Specification: LPG Business Portfolio Sanitization

Date: 2026-06-30
Goal: Create a clean, sanitized clone of the LPG Management System for a public portfolio under the name "LPG Business".

## Scope & Exclusions

We will create a fresh directory at `/Users/danielbiacan/Desktop/lpg-management-portfolio` and copy only non-sensitive source files.

### Excluded Folders/Files
* `.git/` (so there is no historical trace of old commits, private files, or secrets)
* `.env` and `.env.local`
* `firebase/emulator-data/` (contains live business/customer logs)
* Node modules, logs, and other temp files (`node_modules/`, `*.log`)

---

## Code Sanitization & Branding

Once copied, the files in the new directory will be modified as follows:

### 1. Branding: "5DEB MARKETING" -> "LPG Business"
* Replace text in `src/pages/Login.tsx`, headers, and page titles.
* Update descriptive metadata in `index.html` and `package.json`.

### 2. Branches:
* Rename branches in `src/lib/branches.ts` and json files:
  * `bahay` / `Bahay` $\rightarrow$ `branch-alpha` / `Branch Alpha` (color: bg-red-500)
  * `pasig-line` / `Pasig Line` $\rightarrow$ `branch-beta` / `Branch Beta` (color: bg-yellow-500)
  * `project-4` / `Project 4` $\rightarrow$ `branch-gamma` / `Branch Gamma` (color: bg-emerald-500)

### 3. Roles:
* In `src/lib/rbac.ts`, change the display label:
  * `"Admin (Mom)"` $\rightarrow$ `"Administrator"`

---

## Mock Seeding Setup

To support local running and portfolio screenshots, the portfolio project will contain a pre-populated Firebase Emulator database state.

### 1. Local Auth Accounts
* `admin@lpgbusiness.com` (password: `password123`)
* `staff@lpgbusiness.com` (password: `password123`)

### 2. Mock Data Generation
* ~15 customers with realistic fake names, addresses, and phone numbers.
* ~50 orders spread across the last 30 days containing mixtures of cash/gcash payments, pickup/delivery selections, and varying cylinder sizes.
* Daily Balancing sheets and expenses for testing consolidated balancing charts.
* Price settings and hauling records.

---

## Verification Plan

### Manual Verification
1. Run the local mock database emulator in the new portfolio folder:
   ```bash
   npm run emulator
   ```
2. In a separate terminal, launch the dev server:
   ```bash
   npm run dev
   ```
3. Log in as `admin@lpgbusiness.com` and verify that the dashboard graphs, balancing tables, and customer list are fully populated with clean mock data.
4. Verify that no private data, old branch names ("Bahay", "Pasig Line"), or "Mom" labels are present.
