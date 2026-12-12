import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import api from '../../services/api'
import './Checkout.css'

function formatRupiah(number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(number) || 0)
}

function normalizeCartItem(item) {
  const productId = Number(
    item.productId ?? item.product_id ?? item.id
  )

  const productName =
    item.productName ?? item.name ?? 'Produk Fotografi'

  const price = Number(
    item.price ?? item.price_per_day ?? 0
  )

  const quantity = Math.max(
    1,
    Number(item.quantity || 1)
  )

  const startDate = item.startDate ?? item.start_date ?? ''
  const endDate = item.endDate ?? item.end_date ?? ''

  const start = startDate
    ? new Date(`${startDate}T00:00:00`)
    : null

  const end = endDate
    ? new Date(`${endDate}T00:00:00`)
    : null

  const calculatedDays =
    start && end && end >= start
      ? Math.floor((end - start) / 86400000) + 1
      : 0

  const days = Number(item.days || calculatedDays)

  return {
    ...item,
    id: productId,
    productId,
    productName,
    price,
    quantity,
    startDate,
    endDate,
    days,
    total: Number(item.total ?? price * days * quantity),
  }
}

function Checkout() {
  const navigate = useNavigate()

  const [cart] = useState(() => {
    try {
      const savedCart = JSON.parse(
        localStorage.getItem('lensaku_cart') || '[]'
      )

      return Array.isArray(savedCart)
        ? savedCart.map(normalizeCartItem)
        : []
    } catch {
      return []
    }
  })

  const [submitted, setSubmitted] = useState(false)
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('Transfer Bank')
  const [paymentProof, setPaymentProof] = useState(null)

  const estimatedTotal = cart.reduce(
    (sum, item) => sum + Number(item.total || 0),
    0
  )

  const totalQuantity = cart.reduce(
    (sum, item) => sum + Number(item.quantity || 1),
    0
  )

  function handleFileChange(event) {
    const file = event.target.files?.[0]

    if (!file) {
      setPaymentProof(null)
      return
    }

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'application/pdf',
    ]

    if (!allowedTypes.includes(file.type)) {
      setPaymentProof(null)
      event.target.value = ''
      setErrorMessage('File harus berupa JPG, PNG, atau PDF.')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setPaymentProof(null)
      event.target.value = ''
      setErrorMessage('Ukuran file maksimal 5 MB.')
      return
    }

    setPaymentProof(file)
    setErrorMessage('')
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (cart.length === 0) {
      alert('Keranjang masih kosong.')
      navigate('/katalog')
      return
    }

    if (loading) return

    if (paymentMethod === 'Transfer Bank' && !paymentProof) {
      setErrorMessage('Silakan unggah bukti transfer terlebih dahulu.')
      return
    }

    const invalidItem = cart.some((item) => (
      !Number.isInteger(item.productId) ||
      item.productId < 1 ||
      !item.startDate ||
      !item.endDate ||
      item.endDate < item.startDate ||
      item.days < 1 ||
      item.quantity < 1
    ))

    if (invalidItem) {
      setErrorMessage(
        'Data produk atau tanggal penyewaan tidak valid. Silakan kembali ke keranjang.'
      )
      return
    }

    const formData = new FormData(event.currentTarget)
    const requestData = new FormData()

    requestData.append('customer_name', formData.get('name'))
    requestData.append('phone', formData.get('phone'))
    requestData.append('email', formData.get('email'))
    requestData.append('address', formData.get('address'))
    requestData.append('payment_method', paymentMethod)

    // Database order_items menyimpan satu unit per baris.
    // Karena itu, jumlah unit dikirim sebagai beberapa baris.
   
const items = cart.flatMap((item) => {
  const start = new Date(`${item.startDate}T00:00:00`)
  const end = new Date(`${item.endDate}T00:00:00`)

  const days = Math.floor(
    (end - start) / 86400000
  ) + 1

  const pricePerDay = Number(item.price)
  const subtotal = pricePerDay * days

  return Array.from(
    { length: Number(item.quantity || 1) },
    () => ({
      product_id: Number(item.productId),
      product_name: item.productName,
      start_date: item.startDate,
      end_date: item.endDate,
      days,
      price_per_day: pricePerDay,
      subtotal,
    })
  )
})

requestData.append('items', JSON.stringify(items))

    if (paymentProof) {
      requestData.append('payment_proof', paymentProof)
    }

    try {
      setLoading(true)
      setErrorMessage('')

      const response = await api.post('/orders', requestData)

      const createdOrder = response.data

      if (!createdOrder || !createdOrder.id) {
        throw new Error('Data pesanan tidak berhasil diterima.')
      }

      setOrder(createdOrder)

      localStorage.removeItem('lensaku_cart')

      sessionStorage.setItem(
        'lensaku_order',
        JSON.stringify(createdOrder)
      )

      setSubmitted(true)
    } catch (error) {
      console.error('Gagal membuat pesanan:', error)

      const validationErrors = error.response?.data?.errors

      if (validationErrors) {
        const firstError = Object.values(validationErrors)[0]

        setErrorMessage(
          Array.isArray(firstError)
            ? firstError[0]
            : 'Data pesanan tidak valid.'
        )
      } else {
        setErrorMessage(
          error.response?.data?.message ||
          error.message ||
          'Pesanan gagal disimpan.'
        )
      }
    } finally {
      setLoading(false)
    }
  }

  if (cart.length === 0 && !submitted) {
    return (
      <div className="checkout-page">
        <div className="checkout-empty">
          <h2>Keranjang Masih Kosong</h2>
          <p>Silakan tambahkan produk sebelum melakukan checkout.</p>
          <Link to="/katalog">Kembali ke Katalog</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="checkout-page">
      <header className="checkout-navbar">
        <Link to="/" className="checkout-brand">
          LENSAKU RENTAL.
        </Link>

        {!submitted && (
          <Link to="/keranjang">Kembali ke Keranjang</Link>
        )}
      </header>

      <main className="checkout-container">
        <div className="checkout-heading">
          <span>ORDER SUMMARY</span>
          <h1>Checkout Pemesanan</h1>
          <p>Periksa pesanan dan lengkapi data penyewaanmu.</p>
        </div>

        {submitted ? (
          <section className="checkout-card checkout-success">
            <div className="success-icon">✓</div>

            <h2>Pesanan Berhasil Dibuat!</h2>

            <p>
              Terima kasih telah melakukan pemesanan di Lensaku Rental.
            </p>

            <div className="checkout-order-number">
              <span>Nomor Pesanan</span>
              <strong>{order?.order_number}</strong>
            </div>

            <p>
              Total pesanan: <strong>{formatRupiah(order?.total)}</strong>
            </p>

            <p>Metode pembayaran: {order?.payment_method}</p>
            <p>Status: {order?.status}</p>

            <p className="checkout-notice">
              {order?.payment_proof
                ? 'Bukti pembayaran berhasil disimpan. Silakan menunggu pemeriksaan admin.'
                : 'Pesanan berhasil disimpan. Silakan mengikuti instruksi pembayaran dari admin.'}
            </p>

            <Link to="/riwayat" className="checkout-submit">
              Lihat Riwayat Pesanan
            </Link>

            <Link to="/katalog" className="checkout-back-link">
              Kembali ke Katalog
            </Link>
          </section>
        ) : (
          <div className="checkout-layout">
            <section className="checkout-card">
              <h2>Detail Pesanan</h2>

              {cart.map((item, index) => (
                <div
                  className="checkout-product"
                  key={`${item.productId}-${index}`}
                >
                  <img
                    src={
                      item.image ||
                      'https://placehold.co/300x200?text=Lensaku+Rental'
                    }
                    alt={item.productName}
                    onError={(event) => {
                      event.currentTarget.onerror = null
                      event.currentTarget.src =
                        'https://placehold.co/300x200?text=Gambar+Tidak+Tersedia'
                    }}
                  />

                  <div>
                    <span>{item.category || 'Peralatan Fotografi'}</span>
                    <h3>{item.productName}</h3>
                    <p>{formatRupiah(item.price)} / hari</p>
                    <p>{item.startDate} sampai {item.endDate}</p>
                    <p>Durasi: {item.days} hari</p>
                    <p>Jumlah unit: {item.quantity}</p>
                    <strong>{formatRupiah(item.total)}</strong>
                  </div>
                </div>
              ))}

              <div className="checkout-divider" />

              <div className="checkout-row">
                <span>Jumlah Unit</span>
                <strong>{totalQuantity} unit</strong>
              </div>

              <div className="checkout-total">
                <span>Estimasi Total Pembayaran</span>
                <strong>{formatRupiah(estimatedTotal)}</strong>
              </div>

              <p className="checkout-notice">
                Total akhir dihitung kembali oleh server berdasarkan
                harga produk yang tersimpan di database.
              </p>
            </section>

            <form
              className="checkout-card checkout-form"
              onSubmit={handleSubmit}
            >
              <h2>Data Penyewa</h2>

              <label htmlFor="name">Nama Lengkap</label>
              <input
                id="name"
                name="name"
                type="text"
                placeholder="Masukkan nama lengkap"
                required
              />

              <label htmlFor="phone">Nomor WhatsApp</label>
              <input
                id="phone"
                name="phone"
                type="tel"
                placeholder="Contoh: 081234567890"
                required
              />

              <label htmlFor="email">Email</label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="nama@email.com"
                required
              />

              <label htmlFor="address">Alamat Lengkap</label>
              <textarea
                id="address"
                name="address"
                rows="3"
                placeholder="Masukkan alamat lengkap"
                required
              />

              <div className="checkout-divider" />

              <h2>Metode Pembayaran</h2>

              <label className="payment-option">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="Transfer Bank"
                  checked={paymentMethod === 'Transfer Bank'}
                  onChange={() => {
                    setPaymentMethod('Transfer Bank')
                    setErrorMessage('')
                  }}
                />
                <span>
                  <strong>Transfer Bank</strong>
                  <small>Pembayaran melalui transfer bank</small>
                </span>
              </label>

              <label className="payment-option">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="Bayar di Tempat"
                  checked={paymentMethod === 'Bayar di Tempat'}
                  onChange={() => {
                    setPaymentMethod('Bayar di Tempat')
                    setPaymentProof(null)
                    setErrorMessage('')
                  }}
                />
                <span>
                  <strong>Bayar di Tempat</strong>
                  <small>Pembayaran saat pengambilan peralatan</small>
                </span>
              </label>

              {paymentMethod === 'Transfer Bank' && (
                <div className="payment-proof-section">
                  <h3>Informasi Pembayaran</h3>
                  <p>
                    Silakan transfer ke rekening resmi Lensaku Rental.
                    Pastikan informasi rekening telah dikonfirmasi oleh
                    admin sebelum melakukan transfer.
                  </p>

                  <label htmlFor="paymentProof">
                    Upload Bukti Transfer
                  </label>

                  <input
                    id="paymentProof"
                    type="file"
                    accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                    onChange={handleFileChange}
                  />

                  <small>
                    Format JPG, PNG, atau PDF. Maksimal 5 MB.
                  </small>

                  {paymentProof && (
                    <p className="payment-file-name">
                      File dipilih: {paymentProof.name}
                    </p>
                  )}
                </div>
              )}

              {errorMessage && (
                <p className="checkout-error" role="alert">
                  {errorMessage}
                </p>
              )}

              <button
                type="submit"
                className="checkout-submit"
                disabled={loading}
              >
                {loading ? 'Menyimpan Pesanan...' : 'Buat Pesanan →'}
              </button>

              <p className="checkout-notice">
                Pastikan seluruh data dan tanggal penyewaan sudah benar.
              </p>
            </form>
          </div>
        )}
      </main>
    </div>
  )
}

export default Checkout