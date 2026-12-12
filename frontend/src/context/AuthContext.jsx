
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react'

import api from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // Memeriksa token ketika aplikasi pertama kali dibuka
  useEffect(() => {
    const checkLogin = async () => {
      const token = localStorage.getItem('lensaku_token')

      if (!token) {
        setLoading(false)
        return
      }

      try {
        const response = await api.get('/me')
        setUser(response.data.user)
      } catch (error) {
        localStorage.removeItem('lensaku_token')
        setUser(null)
      } finally {
        setLoading(false)
      }
    }

    checkLogin()
  }, [])

  // Login admin atau pelanggan
  const login = async (email, password) => {
    const response = await api.post('/login', {
      email,
      password,
    })

    localStorage.setItem('lensaku_token', response.data.token)
    setUser(response.data.user)

    return response.data.user
  }

  // Registrasi pelanggan sekaligus login
  const register = async (name, email, password, passwordConfirmation) => {
    const response = await api.post('/register', {
      name,
      email,
      password,
      password_confirmation: passwordConfirmation,
    })

    localStorage.setItem('lensaku_token', response.data.token)
    setUser(response.data.user)

    return response.data.user
  }

  // Logout
  const logout = async () => {
    try {
      await api.post('/logout')
    } catch (error) {
      console.error('Permintaan logout gagal:', error)
    } finally {
      localStorage.removeItem('lensaku_token')
      setUser(null)
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        isAdmin: user?.role === 'admin',
        isCustomer: user?.role === 'customer',
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider')
  }

  return context
}
