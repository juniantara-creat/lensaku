
import { Link } from 'react-router-dom'
import { products } from '../../data/products'
import '../../App.css'
import { useAuth } from '../../context/AuthContext'

const categories = [
  { icon: '◉', name: 'Camera', count: '12 Products' },
  { icon: '◎', name: 'Lenses', count: '18 Products' },
  { icon: '▤', name: 'Lighting', count: '10 Products' },
  { icon: '⌁', name: 'Accessories', count: '15 Products' },
]

function formatRupiah(price) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(price)
}

function Home() {
  const featuredProducts = products.slice(0, 4)
  const { user, logout } = useAuth()

  return (
    <div className="website">

      {/* ANNOUNCEMENT */}
      <div className="announcement">
        SPECIAL OFFER — DISKON 15% UNTUK PENYEWAAN PERTAMA
      </div>

      {/* NAVBAR */}
      <header className="navbar">
        <Link className="brand" to="/">
          <span className="brand-icon">L.</span>
          <span>
            LENSAKU<span className="brand-light">RENTAL</span>
          </span>
        </Link>

        <nav className="nav-links">
          <Link to="/">Home</Link>
          <a href="#categories">Categories</a>
          <a href="#products">Our Products</a>
          <a href="#about">About Us</a>
          <Link to="/katalog">Katalog</Link>
          <Link to="/riwayat">Riwayat Pesanan</Link>
        </nav>

        <div className="nav-actions">
          <button
            className="icon-button"
            type="button"
            aria-label="Search"
          >
            ⌕
          </button>

          <Link
            to="/keranjang"
            className="icon-button"
            aria-label="Keranjang"
          >
            ♧
          </Link>

          {user ? (
            <div className="user-nav">
              <span>Halo, {user.name}</span>
              <button
                type="button"
                className="login-button"
                onClick={logout}
              >
                Logout
              </button>
            </div>
          ) : (
            <Link className="login-button" to="/login">
              Login / Register
            </Link>
          )}
        </div>
      </header>

      <main>

        {/* HERO SECTION */}
        <section className="hero" id="home">
          <div className="hero-overlay"></div>

          <div className="hero-content">
            <span className="eyebrow">
              YOUR CREATIVE JOURNEY STARTS HERE
            </span>

            <h1>
              Capture Your
              <br />
              <span>Best Moments.</span>
            </h1>

            <p>
              Temukan perlengkapan fotografi terbaik untuk mengabadikan
              setiap cerita. Sewa kamera profesional dengan mudah,
              praktis, dan harga terjangkau.
            </p>

            <div className="hero-buttons">
              <Link to="/katalog" className="primary-button">
                Explore Equipment <span>↗</span>
              </Link>

              <a href="#about" className="secondary-button">
                Discover More
              </a>
            </div>

            <div className="hero-stats">
              <div>
                <strong>50+</strong>
                <span>Equipment</span>
              </div>

              <div>
                <strong>1K+</strong>
                <span>Happy Customers</span>
              </div>

              <div>
                <strong>4.9/5</strong>
                <span>Customer Rating</span>
              </div>
            </div>
          </div>

          <div className="hero-label">
            <span>01 / 03</span>
            <span>PROFESSIONAL EQUIPMENT</span>
          </div>
        </section>

        {/* FEATURES */}
        <section className="features" id="about">
          <div className="feature-item">
            <span className="feature-icon">✧</span>
            <div>
              <strong>Premium Equipment</strong>
              <p>Peralatan berkualitas dan terawat</p>
            </div>
          </div>

          <div className="feature-item">
            <span className="feature-icon">◷</span>
            <div>
              <strong>Flexible Rental</strong>
              <p>Pilihan durasi sewa fleksibel</p>
            </div>
          </div>

          <div className="feature-item">
            <span className="feature-icon">♧</span>
            <div>
              <strong>Easy Booking</strong>
              <p>Pemesanan mudah dan praktis</p>
            </div>
          </div>

          <div className="feature-item">
            <span className="feature-icon">◇</span>
            <div>
              <strong>Trusted Service</strong>
              <p>Pelayanan aman dan terpercaya</p>
            </div>
          </div>
        </section>

        {/* CATEGORY SECTION */}
        <section className="category-section" id="categories">
          <div className="section-heading">
            <div>
              <span className="eyebrow dark-eyebrow">
                EXPLORE OUR COLLECTION
              </span>

              <h2>
                Shop by <span>Category.</span>
              </h2>

              <p>
                Temukan perlengkapan yang sesuai dengan kebutuhan kreatifmu.
              </p>
            </div>

            <Link to="/katalog" className="text-link">
              View All Categories ↗
            </Link>
          </div>

          <div className="category-grid">
            {categories.map((category) => (
              <Link
                to="/katalog"
                className="category-card"
                key={category.name}
              >
                <span className="category-icon">
                  {category.icon}
                </span>

                <div>
                  <h3>{category.name}</h3>
                  <p>{category.count}</p>
                </div>

                <span className="category-arrow">↗</span>
              </Link>
            ))}
          </div>
        </section>

        {/* PRODUCT SECTION */}
        <section className="product-section" id="products">
          <div className="section-heading">
            <div>
              <span className="eyebrow dark-eyebrow">
                OUR BEST COLLECTION
              </span>

              <h2>
                Featured <span>Equipment.</span>
              </h2>

              <p>
                Peralatan pilihan untuk menghasilkan karya terbaikmu.
              </p>
            </div>

            <Link to="/katalog" className="text-link">
              View All Products ↗
            </Link>
          </div>

          <div className="product-grid">
            {featuredProducts.map((product) => (
              <article className="product-card" key={product.id}>
                <div className="product-image">
                  <img
                    src={product.image}
                    alt={product.name}
                  />

                  <span className="product-tag">
                    {product.status === 'Tersedia'
                      ? 'AVAILABLE'
                      : 'RENTED'}
                  </span>

                  <button
                    className="favorite-button"
                    type="button"
                    aria-label="Favorite"
                  >
                    ♡
                  </button>
                </div>

                <div className="product-info">
                  <span className="product-category">
                    {product.category}
                  </span>

                  <h3>{product.name}</h3>

                  <div className="product-bottom">
                    <div>
                      <strong>
                        {formatRupiah(product.price)}
                      </strong>
                      <span>/ day</span>
                    </div>

                    {product.status === 'Tersedia' ? (
                      <Link
                        to={`/produk/${product.id}`}
                        className="rent-button"
                      >
                        Rent Now ↗
                      </Link>
                    ) : (
                      <button
                        className="rent-button"
                        type="button"
                        disabled
                      >
                        Disewa
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* CTA SECTION */}
        <section className="cta-section">
          <div>
            <span className="eyebrow">
              READY TO CREATE SOMETHING AMAZING?
            </span>

            <h2>
              Your Next Story
              <br />
              Starts With <span>Lensaku.</span>
            </h2>

            <p>
              Wujudkan ide kreatifmu bersama perlengkapan fotografi terbaik.
            </p>

            <Link to="/katalog" className="primary-button">
              Start Renting ↗
            </Link>
          </div>

          <div className="cta-decoration">L.</div>
        </section>

      </main>

      {/* FOOTER */}
      <footer className="footer">
        <Link className="brand footer-brand" to="/">
          <span className="brand-icon">L.</span>

          <span>
            LENSAKU<span className="brand-light">RENTAL</span>
          </span>
        </Link>

        <p>Capture moments. Create stories.</p>

        <span>
          © 2026 Lensaku Rental. All rights reserved.
        </span>
      </footer>

    </div>
  )
}

export default Home
