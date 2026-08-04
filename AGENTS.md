# 5deb Project Instructions (AGENTS.md)

## Core Architecture
- **Frontend:** React 19, TypeScript, Vite
- **Styling:** Tailwind CSS V4
- **Backend/Database:** Firebase (Auth, Firestore)

## CRITICAL: Data Integrity & Safety (MUST READ)
This application is LIVE and actively used by the user's family. It contains valuable, irreplaceable production data—especially **ORDERS** and **CUSTOMERS**. The absolute highest priority for this project is preventing data loss.

- **NEVER** write scripts, run commands, or implement features that mass-delete data.
- **NEVER** alter the existing database schema in a destructive way (e.g., dropping fields, renaming fields without a migration strategy).
- **ALWAYS** default to non-destructive operations. Ensure new features are backwards compatible with existing documents and document structures.
- **ALWAYS** double-check any code modifying Firestore documents. If you are touching `orders`, `customers`, or `users`, handle the data with extreme caution.
- **PREFER** soft-deletes (e.g., setting an `isDeleted: true` or `status: 'cancelled'` flag) over hard-deletes if data removal is requested in the application.
- **ALWAYS** test database schema changes or new features on **Staging** (`deb-marketing-staging`) first before deploying to **Production** (`deb-marketing`).
- Treat all production data as highly critical. Proceed cautiously when making database schema modifications.

## Environments & Development Workflow

| Environment | Web URL | Firebase Project ID | Config File | Banner Indicator |
|-------------|---------|---------------------|-------------|------------------|
| **Local Dev** | `http://localhost:5173` | Local Emulators / Sandbox | `.env.local` | Blue `[LOCAL DEVELOPMENT]` |
| **Staging** | `https://deb-marketing-staging.web.app` | `deb-marketing-staging` | `.env.staging` | Orange `[STAGING ENVIRONMENT]` |
| **Production** | `https://deb-marketing.web.app` | `deb-marketing` | `.env.production` | None (Clean UI) |

### Development Workflow & Safety Gate
1. **Local Development**: Code features locally (`npm run dev`). Uses local emulators by default.
2. **Staging Deployment**: Deploy new features to Staging first (`npm run deploy:staging`). Verify real cloud authentication, security rules, indexes, and fake test orders on the live web URL.
3. **Production Deployment**: Deploy to Production (`npm run deploy:prod`) ONLY after verifying that Staging runs 100% error-free.

## Commands
| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite dev server (connects to local emulators by default) |
| `npm run build` | Type-check and build standard bundle |
| `npm run build:staging` | Type-check and build staging bundle (`--mode staging`) |
| `npm run deploy:staging` | Build and deploy web app & Firestore rules to Staging |
| `npm run build:prod` | Type-check and build production bundle (`--mode production`) |
| `npm run deploy:prod` | Build and deploy web app & Firestore rules to Production |
| `npm run lint` | Run ESLint across the codebase |
| `npm run preview` | Preview the production build locally |
| `npm run emulator` | Launch local Firebase Emulator Suite with seed data |

## Project Structure
- `src/components/`: Reusable UI components (`Layout.tsx`, `EnvironmentBanner.tsx`, `ProtectedRoute.tsx`).
- `src/pages/`: Main application views and route components (`Dashboard`, `OrderEntry`, `OrderHistory`, etc.).
- `src/context/`: React context providers for application state (`AuthContext`, `OrdersContext`, `CustomersContext`, etc.).
- `src/lib/`: Core utilities and integrations (Firebase initialization, RBAC logic).
- `firebase/`: Firebase configuration rules (`firestore.rules`, `firebase.json` and seed data).
