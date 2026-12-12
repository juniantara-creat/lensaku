
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../services/api'
import { products as localProducts } from '../../data/products'
import './Catalog.css'

// Format harga Rupiah
function formatRupiah(price) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(price) || 0)
}

// Membuat URL gambar produk
function getImageUrl(image) {
  if (!image) return ''

  if (
    image.startsWith('http://') ||
    image.startsWith('https://')
  ) {
    return image
  }

  return `http://127.0.0.1:8001/storage/${image}`
}

function Catalog() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('Semua')
  const [sort, setSort] = useState('default')

  // Mengambil produk dan kategori dari Laravel
  useEffect(() => {
    let active = true

    async function fetchCatalog() {
      try {
        setLoading(true)
        setError('')

        const [productResponse, categoryResponse] =
          await Promise.all([
            api.get('/products'),
            api.get('/categories'),
          ])

        if (!active) return

        const productData = Array.isArray(productResponse.data)
          ? productResponse.data
          : Array.isArray(productResponse.data?.data)
            ? productResponse.data.data
            : []

        const categoryData = Array.isArray(categoryResponse.data)
          ? categoryResponse.data
          : Array.isArray(categoryResponse.data?.data)
            ? categoryResponse.data.data
            : []

        const sourceProducts =
          productData.length > 0
            ? productData
            : localProducts

        const formattedProducts = sourceProducts.map((product) => {
          const localProduct = localProducts.find(
            (item) =>
              Number(item.id) === Number(product.id)
          )

          const stock = Number(
            product.stock ??
            localProduct?.stock ??
            0
          )

          return {
            id: product.id,

            name:
              product.name ||
              localProduct?.name ||
              'Produk Fotografi',

            category:
              product.category?.name ||
              product.category_name ||
              localProduct?.category ||
              'Lainnya',

            price: Number(
              product.price_per_day ??
              product.price ??
              localProduct?.price ??
              0
            ),

            description:
              product.description ||
              localProduct?.description ||
              'Peralatan fotografi berkualitas untuk kebutuhan fotografi Anda.',

            image:
              getImageUrl(product.image) ||
              localProduct?.image ||
              '',

            stock,

            status: product.status || 'tersedia',
          }
        })

        setProducts(formattedProducts)
        setCategories(categoryData)
      } catch (err) {
        console.error('Gagal mengambil katalog:', err)

        if (active) {
          // Fallback jika API tidak dapat diakses
          setProducts(
            localProducts.map((product) => ({
              ...product,
              stock: Number(product.stock ?? 0),
              price: Number(product.price || 0),
              image: product.image || '',
            }))
          )

          setError(
            'Menampilkan katalog lokal karena server belum dapat diakses.'
          )
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    fetchCatalog()

    return () => {
      active = false
    }
  }, [])

  // Menggabungkan kategori dari API dan data lokal
  const categoryNames = useMemo(() => {
    const apiCategories = categories
      .map((category) =>
        typeof category === 'string'
          ? category
          : category.name
      )
      .filter(Boolean)

    const localCategories = localProducts
      .map((product) => product.category)
      .filter(Boolean)

    return [
      'Semua',
      ...new Set([
        ...apiCategories,
        ...localCategories,
        ...products.map((product) => product.category),
      ]),
    ]
  }, [categories, products])

  // Filter dan pengurutan produk
  const filteredProducts = useMemo(() => {
    let result = [...products]

    if (selectedCategory !== 'Semua') {
      result = result.filter(
        (product) =>
          product.category === selectedCategory
      )
    }

    if (search.trim()) {
      const keyword = search.toLowerCase()

      result = result.filter(
        (product) =>
          product.name.toLowerCase().includes(keyword) ||
          product.category.toLowerCase().includes(keyword) ||
          product.description.toLowerCase().includes(keyword)
      )
    }

    if (sort === 'lowest') {
      result.sort((a, b) => a.price - b.price)
    } else if (sort === 'highest') {
      result.sort((a, b) => b.price - a.price)
    } else if (sort === 'name') {
      result.sort((a, b) =>
        a.name.localeCompare(b.name)
      )
    }

    return result
  }, [products, selectedCategory, search, sort])

  return (
    <div className="catalog-page">

      {/* HEADER */}
      <header className="catalog-header">
        <Link to="/" className="catalog-logo">
          LENSAKU<span> RENTAL</span>
        </Link>

        <nav className="catalog-nav">
          <Link to="/">Home</Link>

          <Link
            to="/katalog"
            className="active"
          >
            Katalog
          </Link>

          <Link to="/riwayat">
            Riwayat Pesanan
          </Link>

          <Link to="/keranjang">
            Keranjang
          </Link>
        </nav>
      </header>

      {/* HERO */}
      <section className="catalog-hero">
        <span className="catalog-eyebrow">
          EXPLORE OUR COLLECTION
        </span>

        <h1>
          Find Your Perfect Photography Equipment.
        </h1>

        <p>
          Temukan kamera, lensa, lighting, dan perlengkapan
          fotografi terbaik untuk mendukung setiap karya kreatifmu.
        </p>
      </section>

      {/* MAIN CONTENT */}
      <main className="catalog-content">

        {/* TITLE */}
        <div className="catalog-title-row">
          <div>
            <span className="catalog-eyebrow">
              OUR COLLECTION
            </span>

            <h2>Semua Peralatan</h2>

            <p className="catalog-count">
              {filteredProducts.length} produk ditemukan
            </p>
          </div>

          <Link
            to="/keranjang"
            className="catalog-cart-link"
          >
            Lihat Keranjang
          </Link>
        </div>

        {/* SEARCH AND SORT */}
        <div className="catalog-toolbar">
          <input
            type="search"
            placeholder="Cari kamera, lensa, atau perlengkapan..."
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />

          <select
            value={sort}
            onChange={(event) =>
              setSort(event.target.value)
            }
          >
            <option value="default">
              Urutan Default
            </option>

            <option value="lowest">
              Harga Terendah
            </option>

            <option value="highest">
              Harga Tertinggi
            </option>

            <option value="name">
              Nama Produk
            </option>
          </select>
        </div>

        {/* CATEGORY FILTER */}
        <div className="catalog-categories">
          {categoryNames.map((category) => (
            <button
              key={category}
              type="button"
              className={
                selectedCategory === category
                  ? 'selected'
                  : ''
              }
              onClick={() =>
                setSelectedCategory(category)
              }
            >
              {category}
            </button>
          ))}
        </div>

        {/* ERROR MESSAGE */}
        {error && (
          <div className="catalog-message">
            {error}
          </div>
        )}

        {/* LOADING */}
        {loading ? (
          <div className="catalog-message">
            Memuat produk Lensaku Rental...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="catalog-message">
            Produk tidak ditemukan.
          </div>
        ) : (

          /* PRODUCT GRID */
          <div className="catalog-grid">

            {filteredProducts.map((product) => {
              const available = Number(product.stock) > 0

              return (
                <article
                  className="product-card"
                  key={product.id}
                >

                  {/* IMAGE */}
                  <div className="product-image">
                    <img
                      src={
                        product.image ||
                        'https://placehold.co/600x400?text=Lensaku+Rental'
                      }
                      alt={product.name}
                      onError={(event) => {
                        event.currentTarget.onerror = null

                        event.currentTarget.src =
                          'https://placehold.co/600x400?text=Gambar+Tidak+Tersedia'
                      }}
                    />

                    <span
                      className={`product-stock ${
                        available
                          ? 'available'
                          : 'unavailable'
                      }`}
                    >
                      {available
                        ? 'TERSEDIA'
                        : 'STOK HABIS'}
                    </span>
                  </div>

                  {/* PRODUCT INFORMATION */}
                  <div className="product-info">

                    <span className="product-category">
                      {product.category}
                    </span>

                    <h3>
                      {product.name}
                    </h3>

                    <p className="product-description">
                      {product.description}
                    </p>

                    {/* PRICE AND RENT BUTTON */}
                    <div className="product-card-bottom">

                      <div>
                        <strong>
                          {formatRupiah(product.price)}
                        </strong>

                        <span>/ hari</span>
                      </div>

                      {available ? (
                        <Link
                          to={`/produk/${product.id}`}
                          className="product-detail-button"
                        >
                          Sewa Sekarang
                        </Link>
                      ) : (
                        <button
                          type="button"
                          className="product-detail-button"
                          disabled
                        >
                          Stok Habis
                        </button>
                      )}

                    </div>
                  </div>
                </article>
              )
            })}

          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer className="catalog-footer">
        © 2026 Lensaku Rental. Capture moments. Create stories.
      </footer>

    </div>
  )
}

export default Catalog
