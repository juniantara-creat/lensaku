import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import './Login.css'

function Register() {
  const navigate = useNavigate()
  const { register } = useAuth()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (password !== passwordConfirmation) {
      setError('Konfirmasi password tidak sama.')
      return
    }

    setLoading(true)

    try {
      await register(
        name,
        email,
        password,
        passwordConfirmation
      )

      navigate('/', { replace: true })
    } catch (err) {
      console.error('Registrasi gagal:', err)

      const errors = err.response?.data?.errors
      const firstError = errors
        ? Object.values(errors)[0]?.[0]
        : null

      setError(
        firstError ||
        err.response?.data?.message ||
        err.message ||
        'Registrasi gagal. Silakan coba kembali.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-container">
        <Link to="/" className="auth-brand">
          LENSAKU<span>RENTAL</span>
        </Link>

        <div className="auth-heading">
          <p className="auth-eyebrow">GABUNG BERSAMA KAMI</p>
          <h1>Buat Akun</h1>
          <p>
            Daftar untuk menikmati layanan penyewaan alat fotografi.
          </p>
        </div>

        {error && (
          <div className="auth-error">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="auth-field">
            <label htmlFor="name">Nama Lengkap</label>
            <input
              id="name"
              type="text"
              placeholder="Masukkan nama lengkap"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              placeholder="Masukkan email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="password">Password</label>

            <div className="password-input-wrapper">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Minimal 8 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={
                  showPassword
                    ? 'Sembunyikan password'
                    : 'Lihat password'
                }
              >
                {showPassword ? 'Sembunyikan' : 'Lihat'}
              </button>
            </div>
          </div>

          <div className="auth-field">
            <label htmlFor="passwordConfirmation">
              Konfirmasi Password
            </label>

            <div className="password-input-wrapper">
              <input
                id="passwordConfirmation"
                type={showConfirmation ? 'text' : 'password'}
                placeholder="Ulangi password"
                value={passwordConfirmation}
                onChange={(e) => setPasswordConfirmation(e.target.value)}
                minLength={8}
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowConfirmation(!showConfirmation)}
                aria-label={
                  showConfirmation
                    ? 'Sembunyikan konfirmasi password'
                    : 'Lihat konfirmasi password'
                }
              >
                {showConfirmation ? 'Sembunyikan' : 'Lihat'}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            {loading ? 'Memproses...' : 'Daftar Sekarang'}
          </button>
        </form>

        <p className="auth-switch">
          Sudah memiliki akun? <Link to="/login">Login di sini</Link>
        </p>

        <Link to="/" className="auth-back">
          ← Kembali ke Beranda
        </Link>
      </section>
    </main>
  )
}

export default Register
