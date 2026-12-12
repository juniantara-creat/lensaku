
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

import Home from './pages/customer/Home'
import Catalog from './pages/customer/Catalog'
import ProductDetail from './pages/customer/ProductDetail'
import Cart from './pages/customer/Cart'
import Checkout from './pages/customer/Checkout'
import OrderHistory from './pages/customer/OrderHistory'
import Login from './pages/customer/Login'
import Register from './pages/customer/Register'

import Dashboard from './pages/admin/Dashboard'
import Products from './pages/admin/Products'

import { AuthProvider, useAuth } from './context/AuthContext'

// Melindungi halaman berdasarkan status login dan role
function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading, isAdmin } = useAuth()

  if (loading) {
    return <div style={{ padding: 40, textAlign: 'center' }}>Memeriksa akun...</div>
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (adminOnly && !isAdmin) {
    return <Navigate to="/" replace />
  }

  return children
}

// Jika sudah login, arahkan pengguna ke halaman sesuai role
function GuestRoute({ children }) {
  const { user, loading, isAdmin } = useAuth()

  if (loading) {
    return <div style={{ padding: 40, textAlign: 'center' }}>Memeriksa akun...</div>
  }

  if (user) {
    return <Navigate to={isAdmin ? '/admin' : '/'} replace />
  }

  return children
}

function AppRoutes() {
  return (
    <Routes>
      {/* Halaman pelanggan */}
      <Route path="/" element={<Home />} />
      <Route path="/katalog" element={<Catalog />} />
      <Route path="/produk/:id" element={<ProductDetail />} />
      <Route path="/keranjang" element={<Cart />} />
      <Route path="/checkout" element={<Checkout />} />
      <Route path="/riwayat" element={<OrderHistory />} />

      {/* Autentikasi */}
      <Route
        path="/login"
        element={
          <GuestRoute>
            <Login />
          </GuestRoute>
        }
      />

      <Route
        path="/register"
        element={
          <GuestRoute>
            <Register />
          </GuestRoute>
        }
      />

      {/* Halaman admin */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute adminOnly>
            <Dashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/produk"
        element={
          <ProtectedRoute adminOnly>
            <Products />
          </ProtectedRoute>
        }
      />

      {/* Halaman tidak ditemukan */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
