import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { BranchProvider } from './context/BranchContext'
import { AuthProvider } from './context/AuthContext'
import { OrdersProvider } from './context/OrdersContext'
import { PricesProvider } from './context/PricesContext'
import { CustomersProvider } from './context/CustomersContext'
import { ExpensesProvider } from './context/ExpensesContext'
import EnvironmentBanner from './components/EnvironmentBanner'
import VersionUpdateBanner from './components/VersionUpdateBanner'
import ProtectedRoute from './components/ProtectedRoute'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import OrderEntry from './pages/OrderEntry'
import CustomerSearch from './pages/CustomerSearch'
import OrderHistory from './pages/OrderHistory'
import ReceiptPrint from './pages/ReceiptPrint'
import PriceSettings from './pages/PriceSettings'
import Reports from './pages/Reports'
import Expenses from './pages/Expenses'
import Login from './pages/Login'

function AppInner() {
  return (
    <>
      <EnvironmentBanner />
      <VersionUpdateBanner />
      <Layout>
      <Routes>
        <Route path="/" element={<ProtectedRoute page="dashboard"><Dashboard /></ProtectedRoute>} />
        <Route path="/dashboard" element={<ProtectedRoute page="dashboard"><Dashboard /></ProtectedRoute>} />
        <Route path="/order" element={<ProtectedRoute page="order"><OrderEntry /></ProtectedRoute>} />
        <Route path="/customers" element={<ProtectedRoute page="customers"><CustomerSearch /></ProtectedRoute>} />
        <Route path="/history" element={<ProtectedRoute page="history"><OrderHistory /></ProtectedRoute>} />
        <Route path="/receipt/:orderId" element={<ProtectedRoute page="receipt"><ReceiptPrint /></ProtectedRoute>} />
        <Route path="/expenses" element={<ProtectedRoute page="expenses"><Expenses /></ProtectedRoute>} />
        <Route path="/prices" element={<ProtectedRoute page="prices"><PriceSettings /></ProtectedRoute>} />
        <Route path="/reports" element={<ProtectedRoute page="reports"><Reports /></ProtectedRoute>} />
        <Route path="/login" element={<Login />} />
      </Routes>
    </Layout>
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <BranchProvider>
          <OrdersProvider>
            <PricesProvider>
              <CustomersProvider>
                <ExpensesProvider>
                  <AppInner />
                </ExpensesProvider>
              </CustomersProvider>
            </PricesProvider>
          </OrdersProvider>
        </BranchProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
