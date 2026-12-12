import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import './Cart.css'

function formatRupiah(number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(number) || 0)
}

// Menyamakan format data lama dan data baru dari ProductDetail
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
    product_id: productId,
    name: productName,
    productName,
    price,
    price_per_day: price,
    quantity,
    startDate,
    endDate,
    days,
    total: Number(item.total ?? price * days * quantity),
  }
}

function Cart() {
  const navigate = useNavigate()

  const [cart, setCart] = useState(() => {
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

  useEffect(() => {
    localStorage.setItem(
      'lensaku_cart',
      JSON.stringify(cart)
    )
  }, [cart])

  function removeItem(index) {
    const confirmDelete = window.confirm(
      'Apakah kamu yakin ingin menghapus produk ini dari keranjang?'
    )

    if (!confirmDelete) return

    setCart((previousCart) =>
      previousCart.filter((_, i) => i !== index)
    )
  }

  function handleCheckout() {
    if (cart.length === 0) {
      alert('Keranjang masih kosong.')
      return
    }

    const invalidItem = cart.some((item) => (
      !Number.isInteger(item.productId) ||
      item.productId < 1 ||
      !item.startDate ||
      !item.endDate ||
      item.endDate < item.startDate ||
      item.days < 1 ||
      item.total <= 0
    ))

    if (invalidItem) {
      alert(
        'Data penyewaan tidak lengkap. Silakan kembali ke detail produk dan pilih tanggal penyewaan.'
      )
      return
    }

    navigate('/checkout')
  }

  const total = cart.reduce(
    (sum, item) => sum + Number(item.total || 0),
    0
  )

  const totalQuantity = cart.reduce(
    (sum, item) => sum + Number(item.quantity || 1),
    0
  )

  return (
    <div className="cart-page">
      <header className="cart-navbar">
        <Link to="/" className="cart-brand">
          LENSAKU RENTAL.
        </Link>

        <nav>
          <Link to="/">Beranda</Link>
          <Link to="/katalog">Katalog</Link>
          <Link to="/keranjang" className="active">
            Keranjang
          </Link>
        </nav>
      </header>

      <main className="cart-container">
        <div className="cart-heading">
          <span>YOUR RENTAL CART</span>
          <h1>Sewa Keranjang</h1>
          <p>
            Periksa perlengkapan fotografi yang ingin kamu sewa.
          </p>
        </div>

        {cart.length === 0 ? (
          <section className="cart-empty">
            <div className="cart-empty-icon">♡</div>
            <h2>Keranjang Masih Kosong</h2>
            <p>
              Kamu belum menambahkan produk ke keranjang rental.
            </p>
            <Link to="/katalog" className="cart-browse-button">
              Jelajahi Katalog →
            </Link>
          </section>
        ) : (
          <div className="cart-layout">
            <section className="cart-items">
              {cart.map((item, index) => (
                <article
                  className="cart-item"
                  key={`${item.productId}-${item.startDate}-${index}`}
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

                  <div className="cart-item-info">
                    <span>{item.category || 'Peralatan Fotografi'}</span>
                    <h3>{item.productName}</h3>

                    <p>
                      {item.startDate} sampai {item.endDate}
                    </p>

                    <p>Durasi: {item.days} hari</p>
                    <p>Jumlah unit: {item.quantity}</p>

                    <strong>{formatRupiah(item.total)}</strong>
                  </div>

                  <button
                    type="button"
                    className="cart-remove"
                    onClick={() => removeItem(index)}
                  >
                    Hapus
                  </button>
                </article>
              ))}

              <Link to="/katalog" className="cart-back-link">
                ← Tambah Produk Lain
              </Link>
            </section>

            <aside className="cart-summary">
              <h2>Ringkasan Pesanan</h2>

              <div className="cart-summary-row">
                <span>Jumlah Unit</span>
                <strong>{totalQuantity} unit</strong>
              </div>

              <div className="cart-summary-row">
                <span>Jumlah Produk</span>
                <strong>{cart.length} produk</strong>
              </div>

              <div className="cart-summary-total">
                <span>Total Pembayaran</span>
                <strong>{formatRupiah(total)}</strong>
              </div>

              <button
                type="button"
                className="cart-checkout-button"
                onClick={handleCheckout}
              >
                Lanjutkan Checkout →
              </button>

              <p>
                Periksa kembali produk dan tanggal penyewaan sebelum
                melanjutkan.
              </p>
            </aside>
          </div>
        )}
      </main>
    </div>
  )
}

export default Cart