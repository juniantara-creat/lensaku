
import { useEffect, useState } from 'react'
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Package,
  RefreshCw,
  ImagePlus,
} from 'lucide-react'
import api from '../../services/api'
import './Products.css'

const initialForm = {
  category_id: '',
  name: '',
  description: '',
  price_per_day: '',
  stock: '',
  status: 'tersedia',
}

const formatRupiah = (value) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(value || 0))

const imageUrl = (image) => {
  if (!image) return ''

  if (image.startsWith('http')) return image

  return `http://127.0.0.1:8001/storage/${image}`
}

function Products() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [form, setForm] = useState(initialForm)
  const [image, setImage] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const fetchData = async () => {
    setLoading(true)
    setError('')

    try {
      const [productResponse, categoryResponse] = await Promise.all([
        api.get('/products'),
        api.get('/categories'),
      ])

      setProducts(
        Array.isArray(productResponse.data)
          ? productResponse.data
          : productResponse.data?.data || []
      )

      setCategories(
        Array.isArray(categoryResponse.data)
          ? categoryResponse.data
          : categoryResponse.data?.data || []
      )
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Gagal mengambil data produk. Periksa koneksi backend.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const openAddModal = () => {
    setEditingProduct(null)
    setForm(initialForm)
    setImage(null)
    setError('')
    setModalOpen(true)
  }

  const openEditModal = (product) => {
    setEditingProduct(product)

    setForm({
      category_id: String(product.category_id || ''),
      name: product.name || '',
      description: product.description || '',
      price_per_day: product.price_per_day || '',
      stock: product.stock ?? 0,
      status: product.status || 'tersedia',
    })

    setImage(null)
    setError('')
    setModalOpen(true)
  }

  const closeModal = () => {
    if (saving) return

    setModalOpen(false)
    setEditingProduct(null)
    setImage(null)
    setForm(initialForm)
    setError('')
  }

  const handleChange = (event) => {
    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const formData = new FormData()

      Object.entries(form).forEach(([key, value]) => {
        formData.append(key, value)
      })

      if (image) {
        formData.append('image', image)
      }

      if (editingProduct) {
        formData.append('_method', 'PUT')

        await api.post(
          `/products/${editingProduct.id}`,
          formData
        )

        setSuccess('Produk berhasil diperbarui.')
      } else {
        await api.post('/products', formData)

        setSuccess('Produk berhasil ditambahkan.')
      }

      setModalOpen(false)
      setEditingProduct(null)
      setImage(null)
      setForm(initialForm)

      await fetchData()
    } catch (err) {
      const validationErrors = err.response?.data?.errors

      if (validationErrors) {
        setError(
          Object.values(validationErrors)
            .flat()
            .join(' ')
        )
      } else {
        setError(
          err.response?.data?.message ||
          'Gagal menyimpan produk.'
        )
      }
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (product) => {
    const confirmed = window.confirm(
      `Apakah kamu yakin ingin menghapus produk "${product.name}"?`
    )

    if (!confirmed) return

    setError('')
    setSuccess('')

    try {
      await api.delete(`/products/${product.id}`)

      setSuccess('Produk berhasil dihapus.')
      await fetchData()
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Produk gagal dihapus.'
      )
    }
  }

  const filteredProducts = products.filter((product) => {
    const keyword = search.toLowerCase()

    return (
      product.name?.toLowerCase().includes(keyword) ||
      product.category?.name?.toLowerCase().includes(keyword)
    )
  })

  const statusLabel = (status) => {
    if (status === 'tersedia') return 'Tersedia'
    if (status === 'disewa') return 'Disewa'
    if (status === 'maintenance') return 'Maintenance'
    return status
  }

  return (
    <div className="products-page">
      <div className="products-header">
        <div>
          <span className="products-eyebrow">ADMINISTRATOR</span>
          <h1>Manajemen Produk</h1>
          <p>Kelola perlengkapan fotografi Lensaku Rental.</p>
        </div>

        <button className="product-add-btn" onClick={openAddModal}>
          <Plus size={19} />
          Tambah Produk
        </button>
      </div>

      {success && (
        <div className="product-alert success">
          {success}
          <button onClick={() => setSuccess('')}>
            <X size={16} />
          </button>
        </div>
      )}

      {error && !modalOpen && (
        <div className="product-alert error">
          {error}
          <button onClick={() => setError('')}>
            <X size={16} />
          </button>
        </div>
      )}

      <div className="products-summary">
        <div className="products-summary-icon">
          <Package size={25} />
        </div>

        <div>
          <span>Total Produk</span>
          <strong>{products.length}</strong>
        </div>
      </div>

      <div className="products-toolbar">
        <div className="products-search">
          <Search size={19} />
          <input
            type="text"
            placeholder="Cari nama atau kategori produk..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <button
          className="products-refresh"
          onClick={fetchData}
          disabled={loading}
          title="Muat ulang"
        >
          <RefreshCw size={18} />
        </button>
      </div>

      <div className="products-table-container">
        {loading ? (
          <div className="products-empty">
            <RefreshCw className="products-spin" size={28} />
            <p>Memuat produk...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="products-empty">
            <Package size={38} />
            <p>Produk tidak ditemukan.</p>
          </div>
        ) : (
          <div className="products-table-scroll">
            <table className="products-table">
              <thead>
                <tr>
                  <th>Produk</th>
                  <th>Kategori</th>
                  <th>Harga / Hari</th>
                  <th>Stok</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>

              <tbody>
                {filteredProducts.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <div className="product-info">
                        {product.image ? (
                          <img
                            src={imageUrl(product.image)}
                            alt={product.name}
                          />
                        ) : (
                          <div className="product-no-image">
                            <Package size={22} />
                          </div>
                        )}

                        <div>
                          <strong>{product.name}</strong>
                          <small>ID: {product.id}</small>
                        </div>
                      </div>
                    </td>

                    <td>{product.category?.name || '-'}</td>

                    <td className="product-price">
                      {formatRupiah(product.price_per_day)}
                    </td>

                    <td>{product.stock}</td>

                    <td>
                      <span className={`product-status ${product.status}`}>
                        {statusLabel(product.status)}
                      </span>
                    </td>

                    <td>
                      <div className="product-actions">
                        <button
                          className="product-edit-btn"
                          onClick={() => openEditModal(product)}
                          title="Edit produk"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          className="product-delete-btn"
                          onClick={() => handleDelete(product)}
                          title="Hapus produk"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="product-modal-overlay">
          <div className="product-modal">
            <div className="product-modal-header">
              <div>
                <h2>
                  {editingProduct ? 'Edit Produk' : 'Tambah Produk'}
                </h2>
                <p>Lengkapi informasi perlengkapan fotografi.</p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="product-modal-close"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="product-form-grid">
                <div className="product-form-group full">
                  <label>Nama Produk *</label>
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Contoh: Canon EOS R6 Mark II"
                    required
                  />
                </div>

                <div className="product-form-group">
                  <label>Kategori *</label>
                  <select
                    name="category_id"
                    value={form.category_id}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Pilih kategori</option>

                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="product-form-group">
                  <label>Harga Sewa / Hari *</label>
                  <input
                    type="number"
                    name="price_per_day"
                    value={form.price_per_day}
                    onChange={handleChange}
                    min="0"
                    placeholder="250000"
                    required
                  />
                </div>

                <div className="product-form-group">
                  <label>Stok *</label>
                  <input
                    type="number"
                    name="stock"
                    value={form.stock}
                    onChange={handleChange}
                    min="0"
                    required
                  />
                </div>

                <div className="product-form-group">
                  <label>Status *</label>
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    required
                  >
                    <option value="tersedia">Tersedia</option>
                    <option value="disewa">Disewa</option>
                    <option value="maintenance">Maintenance</option>
                  </select>
                </div>

                <div className="product-form-group full">
                  <label>Deskripsi</label>
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    rows="4"
                    placeholder="Deskripsikan spesifikasi produk..."
                  />
                </div>

                <div className="product-form-group full">
                  <label>Foto Produk</label>

                  <label className="product-image-upload">
                    <ImagePlus size={25} />
                    <span>
                      {image
                        ? image.name
                        : 'Klik untuk memilih gambar (maksimal 5 MB)'}
                    </span>

                    <input
                      type="file"
                      accept="image/*"
                      onChange={(event) => {
                        setImage(event.target.files?.[0] || null)
                      }}
                    />
                  </label>

                  {!image && editingProduct?.image && (
                    <div className="product-current-image">
                      <img
                        src={imageUrl(editingProduct.image)}
                        alt="Foto produk saat ini"
                      />
                      <span>Foto saat ini</span>
                    </div>
                  )}

                  {image && (
                    <div className="product-current-image">
                      <img
                        src={URL.createObjectURL(image)}
                        alt="Preview gambar baru"
                      />
                      <span>Preview gambar baru</span>
                    </div>
                  )}
                </div>
              </div>

              {error && (
                <div className="product-alert error">
                  {error}
                </div>
              )}

              <div className="product-form-actions">
                <button
                  type="button"
                  className="product-cancel-btn"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="product-save-btn"
                  disabled={saving}
                >
                  {saving
                    ? 'Menyimpan...'
                    : editingProduct
                      ? 'Simpan Perubahan'
                      : 'Tambah Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Products
