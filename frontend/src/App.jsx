import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Clients from './pages/Clients'
import Invoices from './pages/Invoices'
import InvoiceForm from './pages/InvoiceForm'
import Navbar from './components/Navbar'

function PrivateRoute({ children }) {
  const { user, loading } = useAuth()
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }
  
  return user ? children : <Navigate to="/login" />
}

function App() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/" element={
          <PrivateRoute>
            <>
              <Navbar />
              <Dashboard />
            </>
          </PrivateRoute>
        } />
        <Route path="/clients" element={
          <PrivateRoute>
            <>
              <Navbar />
              <Clients />
            </>
          </PrivateRoute>
        } />
        <Route path="/invoices" element={
          <PrivateRoute>
            <>
              <Navbar />
              <Invoices />
            </>
          </PrivateRoute>
        } />
        <Route path="/invoices/new" element={
          <PrivateRoute>
            <>
              <Navbar />
              <InvoiceForm />
            </>
          </PrivateRoute>
        } />
        <Route path="/invoices/:id" element={
          <PrivateRoute>
            <>
              <Navbar />
              <InvoiceForm />
            </>
          </PrivateRoute>
        } />
      </Routes>
    </div>
  )
}

export default App
