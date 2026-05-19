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
- Treat all production data as highly critical. Proceed cautiously when making database schema modifications.

## Commands
| Command | Description |
|---------|-------------|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check and build the production bundle |
| `npm run lint` | Run ESLint across the codebase |
| `npm run preview` | Preview the production build locally |

## Project Structure
- `src/components/`: Reusable, generic UI components (`Layout.tsx`, `ProtectedRoute.tsx`).
- `src/pages/`: Main application views and route components (`Dashboard`, `OrderEntry`, `OrderHistory`, etc.).
- `src/context/`: React context providers for application state (`AuthContext`, `OrdersContext`, `CustomersContext`, etc.).
- `src/lib/`: Core utilities and integrations (Firebase initialization, RBAC logic).
- `firebase/`: Firebase configuration rules (`firestore.rules`, `firebase.json` and seed data).
