
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api from '../../services/api'
import { products as localProducts } from '../../data/products'
import './ProductDetail.css'

function formatRupiah(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0)
}

function getToday() {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function getImageUrl(image) {
  if (!image) return ''

  if (
    image.startsWith('http://') ||
    image.startsWith('https://') ||
    image.startsWith('/')
  ) {
    return image
  }

  return `http://127.0.0.1:8001/storage/${image}`
}

function ProductDetail() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)

  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  const [availableStock, setAvailableStock] = useState(null)
  const [availabilityLoading, setAvailabilityLoading] = useState(false)
  const [availabilityError, setAvailabilityError] = useState('')

  const [quantity, setQuantity] = useState(1)

  // Mengambil detail produk dari database
  useEffect(() => {
    let active = true

    async function fetchProduct() {
      try {
        setLoading(true)
        setAvailabilityError('')

        const response = await api.get(`/products/${id}`)

        if (active) {
          setProduct(response.data)
        }
      } catch (error) {
        console.error('Gagal mengambil detail produk:', error)

        if (active) {
          const localProduct = localProducts.find(
            (item) => String(item.id) === String(id)
          )

          if (localProduct) {
            setProduct({
              ...localProduct,
              stock: Number(localProduct.stock || 0),
              status: localProduct.status || 'tersedia',
            })
          } else {
            setProduct(null)
          }
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    fetchProduct()

    return () => {
      active = false
    }
  }, [id])

  const isMaintenance = product?.status === 'maintenance'
  const stock = Number(product?.stock || 0)

  // Memeriksa stok berdasarkan tanggal penyewaan
  useEffect(() => {
    let active = true

    async function checkAvailability() {
      if (!product || !startDate || !endDate || endDate < startDate) {
        setAvailableStock(null)
        setAvailabilityError('')
        setAvailabilityLoading(false)
        return
      }

      if (isMaintenance) {
        setAvailableStock(0)
        setAvailabilityError('Produk sedang dalam perawatan.')
        setAvailabilityLoading(false)
        return
      }

      setAvailabilityLoading(true)
      setAvailableStock(null)
      setAvailabilityError('')

      try {
        const response = await api.get(
          `/products/${product.id}/availability`,
          {
            params: {
              start_date: startDate,
              end_date: endDate,
            },
          }
        )

        if (active) {
          setAvailableStock(Number(response.data.available))
          setAvailabilityError('')

          setQuantity((previous) =>
            Math.max(
              1,
              Math.min(previous, Number(response.data.available))
            )
          )
        }
      } catch (error) {
        console.error('Gagal memeriksa stok:', error)

        if (active) {
          setAvailableStock(0)
          setAvailabilityError(
            error.response?.data?.message ||
            'Gagal memeriksa ketersediaan stok.'
          )
        }
      } finally {
        if (active) {
          setAvailabilityLoading(false)
        }
      }
    }

    checkAvailability()

    return () => {
      active = false
    }
  }, [product, startDate, endDate, isMaintenance])

  const hasSelectedPeriod =
    Boolean(startDate) &&
    Boolean(endDate) &&
    endDate >= startDate

  const isAvailable =
    hasSelectedPeriod &&
    !availabilityLoading &&
    !availabilityError &&
    availableStock !== null &&
    availableStock >= quantity

  const price = Number(
    product?.price_per_day || product?.price || 0
  )

  const rentalDays =
    hasSelectedPeriod
      ? Math.floor(
          (
            new Date(`${endDate}T00:00:00`) -
            new Date(`${startDate}T00:00:00`)
          ) / (1000 * 60 * 60 * 24)
        ) + 1
      : 0

  const estimatedTotal = price * rentalDays * quantity

  // Menambahkan produk ke keranjang
  function handleAddToCart() {
    if (!startDate || !endDate) {
      alert('Silakan pilih tanggal mulai dan selesai penyewaan.')
      return
    }

    if (endDate < startDate) {
      alert('Tanggal selesai tidak boleh sebelum tanggal mulai.')
      return
    }

    if (availabilityLoading || availableStock === null) {
      alert('Silakan tunggu pemeriksaan ketersediaan stok.')
      return
    }

    if (availabilityError) {
      alert(availabilityError)
      return
    }

    if (quantity > availableStock) {
      alert('Jumlah produk melebihi stok yang tersedia.')
      return
    }

    if (quantity < 1) {
      alert('Jumlah unit minimal 1.')
      return
    }

    const localProduct = localProducts.find(
      (item) => Number(item.id) === Number(product.id)
    )

    const cartItem = {
      // Format ID produk untuk Cart dan Checkout
      id: Number(product.id),
      productId: Number(product.id),
      product_id: Number(product.id),

      // Format nama produk untuk Cart dan Checkout
      name: product.name,
      productName: product.name,

      category:
        product.category?.name ||
        product.category ||
        localProduct?.category ||
        'Lainnya',

      image: getImageUrl(product.image || localProduct?.image || ''),

      price,
      price_per_day: price,

      quantity,
      startDate,
      endDate,
      days: rentalDays,

      total: estimatedTotal,
    }

    let cart = []

    try {
      const savedCart = JSON.parse(
        localStorage.getItem('lensaku_cart') || '[]'
      )

      cart = Array.isArray(savedCart) ? savedCart : []
    } catch {
      cart = []
    }

    const existingIndex = cart.findIndex(
      (item) =>
        Number(item.productId || item.id || item.product_id) ===
          Number(product.id) &&
        item.startDate === startDate &&
        item.endDate === endDate
    )

    if (existingIndex >= 0) {
      const existingQuantity = Number(
        cart[existingIndex].quantity || 1
      )

      const newQuantity = existingQuantity + quantity

      if (newQuantity > availableStock) {
        alert(
          `Jumlah unit melebihi stok tersedia. Maksimal ${availableStock} unit.`
        )
        return
      }

      cart[existingIndex] = {
        ...cart[existingIndex],
        quantity: newQuantity,
        total: price * rentalDays * newQuantity,
      }
    } else {
      cart.push(cartItem)
    }

    localStorage.setItem(
      'lensaku_cart',
      JSON.stringify(cart)
    )

    alert('Produk berhasil ditambahkan ke keranjang.')

    navigate('/keranjang')
  }

  if (loading) {
    return (
      <div className="product-detail-page">
        <p>Memuat detail produk...</p>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="product-detail-page">
        <h2>Produk Tidak Ditemukan</h2>
        <Link to="/katalog">Kembali ke Katalog</Link>
      </div>
    )
  }

  const imageUrl = getImageUrl(
    product.image ||
    localProducts.find(
      (item) => Number(item.id) === Number(product.id)
    )?.image
  )

  return (
    <div className="product-detail-page">
      <div className="product-detail-breadcrumb">
        <Link to="/">Beranda</Link>
        <span> / </span>
        <Link to="/katalog">Katalog</Link>
        <span> / </span>
        <span>{product.name}</span>
      </div>

      <div className="product-detail-container">
        <div className="product-detail-image">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={product.name}
              onError={(event) => {
                event.currentTarget.onerror = null
                event.currentTarget.style.display = 'none'
              }}
            />
          ) : (
            <div className="product-image-placeholder">
              Gambar Produk
            </div>
          )}
        </div>

        <div className="product-detail-info">
          <span className="product-detail-category">
            {product.category?.name ||
              product.category ||
              'Produk'}
          </span>

          <h1>{product.name}</h1>

          <h2 className="product-detail-price">
            {formatRupiah(price)}
            <span> / hari</span>
          </h2>

          <p className="product-detail-description">
            {product.description ||
              'Peralatan fotografi berkualitas untuk kebutuhan dokumentasi dan produksi Anda.'}
          </p>

          <div className="product-detail-stock">
            <strong>Stok produk:</strong> {stock} unit
          </div>

          <div className="product-rental-form">
            <h3>Pilih Tanggal Penyewaan</h3>

            <div className="rental-date-fields">
              <div>
                <label htmlFor="startDate">
                  Tanggal Mulai
                </label>

                <input
                  id="startDate"
                  type="date"
                  min={getToday()}
                  value={startDate}
                  onChange={(event) => {
                    setStartDate(event.target.value)

                    if (
                      endDate &&
                      event.target.value > endDate
                    ) {
                      setEndDate('')
                    }
                  }}
                  disabled={isMaintenance || stock < 1}
                />
              </div>

              <div>
                <label htmlFor="endDate">
                  Tanggal Selesai
                </label>

                <input
                  id="endDate"
                  type="date"
                  min={startDate || getToday()}
                  value={endDate}
                  onChange={(event) =>
                    setEndDate(event.target.value)
                  }
                  disabled={
                    !startDate ||
                    isMaintenance ||
                    stock < 1
                  }
                />
              </div>
            </div>

            <div className="rental-quantity">
              <label htmlFor="quantity">
                Jumlah unit
              </label>

              <input
                id="quantity"
                type="number"
                min="1"
                max={availableStock ?? stock}
                value={quantity}
                onChange={(event) => {
                  const value = Number(event.target.value)
                  const maximum = availableStock ?? stock

                  setQuantity(
                    Math.max(
                      1,
                      Math.min(value || 1, maximum || 1)
                    )
                  )
                }}
                disabled={
                  !hasSelectedPeriod ||
                  availabilityLoading ||
                  availableStock === null ||
                  availableStock < 1
                }
              />
            </div>

            <div className="rental-availability">
              {!startDate || !endDate ? (
                <p>
                  Pilih tanggal penyewaan untuk melihat stok
                  yang tersedia.
                </p>
              ) : availabilityLoading ? (
                <p>Memeriksa ketersediaan stok...</p>
              ) : availabilityError ? (
                <p className="stock-unavailable">
                  {availabilityError}
                </p>
              ) : availableStock > 0 ? (
                <p className="stock-available">
                  Tersedia {availableStock} unit pada tanggal
                  tersebut.
                </p>
              ) : (
                <p className="stock-unavailable">
                  Stok habis pada tanggal tersebut.
                </p>
              )}
            </div>

            {hasSelectedPeriod &&
              !availabilityLoading &&
              availableStock !== null &&
              !availabilityError && (
                <div className="rental-estimated-total">
                  <span>Estimasi biaya sewa:</span>
                  <strong>
                    {formatRupiah(estimatedTotal)}
                  </strong>
                </div>
              )}

            <button
              type="button"
              className="product-rent-button"
              onClick={handleAddToCart}
              disabled={
                isMaintenance ||
                stock < 1 ||
                !isAvailable
              }
            >
              {isMaintenance
                ? 'Sedang Maintenance'
                : availabilityLoading
                  ? 'Memeriksa Stok...'
                  : !hasSelectedPeriod
                    ? 'Pilih Tanggal Penyewaan'
                    : availabilityError
                      ? 'Stok Tidak Dapat Diperiksa'
                      : availableStock < 1
                        ? 'Stok Habis'
                        : !isAvailable
                          ? 'Jumlah Melebihi Stok'
                          : 'Tambah ke Keranjang'}
            </button>
          </div>

          <div className="product-detail-back">
            <Link to="/katalog">
              ← Kembali ke Katalog
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ProductDetail
