
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import './Dashboard.css'

function formatRupiah(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0)
}

function formatTanggal(value) {
  if (!value) return '-'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '-'

  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function getStorageUrl(path) {
  if (!path) return ''

  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path
  }

  return `http://127.0.0.1:8001/storage/${path.replace(/^\/+/, '')}`
}

function PaymentProof({ path, onPreview }) {
  if (!path) {
    return <span>Belum diunggah</span>
  }

  const proofUrl = getStorageUrl(path)
  const isPdf = /\.pdf($|\?)/i.test(path)

  return (
    <button
      type="button"
      onClick={() => onPreview({ url: proofUrl, isPdf })}
      style={{
        border: 'none',
        background: 'transparent',
        padding: 0,
        cursor: 'pointer',
        color: '#2563eb',
        fontWeight: 600,
      }}
    >
      {isPdf ? (
        'Lihat PDF'
      ) : (
        <img
          src={proofUrl}
          alt="Bukti pembayaran"
          style={{
            width: '90px',
            height: '65px',
            objectFit: 'cover',
            borderRadius: '6px',
          }}
        />
      )}
    </button>
  )
}

function ReturnStatus({ status }) {
  const currentStatus = status || 'Belum Diajukan'

  const colors = {
    'Belum Diajukan': {
      background: '#f3f4f6',
      color: '#4b5563',
    },
    'Pengajuan Pengembalian': {
      background: '#fef3c7',
      color: '#92400e',
    },
    'Sedang Diperiksa': {
      background: '#dbeafe',
      color: '#1e40af',
    },
    'Dikembalikan': {
      background: '#dcfce7',
      color: '#166534',
    },
  }

  const style = colors[currentStatus] || colors['Belum Diajukan']

  return (
    <span
      style={{
        display: 'inline-block',
        padding: '6px 10px',
        borderRadius: '20px',
        background: style.background,
        color: style.color,
        fontSize: '12px',
        fontWeight: 700,
        whiteSpace: 'nowrap',
      }}
    >
      {currentStatus}
    </span>
  )
}

function RefundStatus({ status }) {
  const currentStatus = status || 'Belum Diajukan'

  const colors = {
    'Belum Diajukan': {
      background: '#f3f4f6',
      color: '#4b5563',
    },
    'Menunggu Pemeriksaan': {
      background: '#fef3c7',
      color: '#92400e',
    },
    'Menunggu Transfer': {
      background: '#dbeafe',
      color: '#1e40af',
    },
    'Refund Selesai': {
      background: '#dcfce7',
      color: '#166534',
    },
  }

  const style = colors[currentStatus] || colors['Belum Diajukan']

  return (
    <span
      style={{
        display: 'inline-block',
        padding: '6px 10px',
        borderRadius: '20px',
        background: style.background,
        color: style.color,
        fontSize: '12px',
        fontWeight: 700,
        whiteSpace: 'nowrap',
      }}
    >
      {currentStatus}
    </span>
  )
}

function Dashboard() {
  const { user, logout } = useAuth()

  // Modal
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [previewProof, setPreviewProof] = useState(null)
  const [inspectionOrder, setInspectionOrder] = useState(null)

  // State refund
  const [refundOrder, setRefundOrder] = useState(null)
  const [refundAmount, setRefundAmount] = useState('')
  const [refundNotes, setRefundNotes] = useState('')
  const [refundProof, setRefundProof] = useState(null)
  const [refundProcessing, setRefundProcessing] = useState(false)

  // State dashboard
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [processingId, setProcessingId] = useState(null)
  const [returnProcessing, setReturnProcessing] = useState(false)

  const [orders, setOrders] = useState([])

  // State pemeriksaan pengembalian
  const [returnCondition, setReturnCondition] = useState('Baik')
  const [returnNotes, setReturnNotes] = useState('')
  const [returnPhoto, setReturnPhoto] = useState(null)

  const statusOptions = [
    'Menunggu Konfirmasi',
    'Dikonfirmasi',
    'Sedang Disewa',
    'Selesai',
    'Dibatalkan',
    'Dikembalikan',
  ]

  // Mengambil data pesanan
  async function fetchOrders() {
    try {
      setError('')

      const response = await api.get('/orders')
      const responseData = response.data

      console.log('DATA PESANAN DARI API:', responseData)

      console.table(
        Array.isArray(response.data)
          ? response.data.map((order) => ({
              id: order.id,
              nomor: order.order_number,
              status: order.status,
              pengembalian: order.return_status,
              refund: order.refund_status,
            }))
          : response.data
      )

      const orderData = Array.isArray(responseData)
        ? responseData
        : Array.isArray(responseData?.value)
          ? responseData.value
          : Array.isArray(responseData?.data)
            ? responseData.data
            : []

      setOrders(orderData)

      setSelectedOrder((current) => {
        if (!current) return null

        return (
          orderData.find(
            (order) => Number(order.id) === Number(current.id)
          ) || null
        )
      })
    } catch (err) {
      console.error('Gagal mengambil pesanan:', err)

      setError(
        err.response?.data?.message ||
        'Gagal mengambil data pesanan. Pastikan server Laravel berjalan.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [])

  // Mengubah status pesanan
  async function updateStatus(orderId, newStatus) {
    if (processingId !== null) return

    try {
      setProcessingId(orderId)

      await api.patch(`/orders/${orderId}`, {
        status: newStatus,
      })

      await fetchOrders()

      alert(`Status pesanan berhasil diubah menjadi ${newStatus}.`)
    } catch (err) {
      console.error('Gagal mengubah status:', err)

      alert(
        err.response?.data?.message ||
        'Gagal mengubah status pesanan.'
      )
    } finally {
      setProcessingId(null)
    }
  }

  // Menerima pembayaran
  function acceptPayment(order) {
    if (
      order.payment_method === 'Transfer Bank' &&
      !order.payment_proof
    ) {
      alert('Pelanggan belum mengunggah bukti pembayaran.')
      return
    }

    if (order.status !== 'Menunggu Konfirmasi') {
      alert('Pesanan ini sudah tidak menunggu konfirmasi.')
      return
    }

    const confirmed = window.confirm(
      `Apakah kamu yakin ingin menerima pembayaran pesanan ${order.order_number}?`
    )

    if (!confirmed) return

    updateStatus(order.id, 'Dikonfirmasi')
  }

  // Menolak pembayaran
  function rejectPayment(order) {
    if (order.status !== 'Menunggu Konfirmasi') {
      alert('Pesanan ini sudah tidak menunggu konfirmasi.')
      return
    }

    const confirmed = window.confirm(
      `Apakah kamu yakin ingin menolak pembayaran dan membatalkan pesanan ${order.order_number}?`
    )

    if (!confirmed) return

    updateStatus(order.id, 'Dibatalkan')
  }

  // Menghapus pesanan
  async function deleteOrder(orderId) {
    const confirmed = window.confirm(
      'Apakah kamu yakin ingin menghapus pesanan ini?'
    )

    if (!confirmed) return

    try {
      await api.delete(`/orders/${orderId}`)

      setOrders((currentOrders) =>
        currentOrders.filter(
          (order) => Number(order.id) !== Number(orderId)
        )
      )

      setSelectedOrder((current) =>
        Number(current?.id) === Number(orderId) ? null : current
      )

      alert('Pesanan berhasil dihapus.')
    } catch (err) {
      console.error('Gagal menghapus pesanan:', err)

      alert(
        err.response?.data?.message ||
        'Gagal menghapus pesanan.'
      )
    }
  }

  // Membuka form pemeriksaan pengembalian
  function openInspection(order) {
    setInspectionOrder(order)
    setReturnCondition('Baik')
    setReturnNotes('')
    setReturnPhoto(null)
  }

  // Menyimpan hasil pemeriksaan pengembalian
  async function submitInspection(event) {
    event.preventDefault()

    if (!inspectionOrder || returnProcessing) return

    try {
      setReturnProcessing(true)

      const formData = new FormData()
      formData.append('return_condition', returnCondition)
      formData.append('return_notes', returnNotes)

      if (returnPhoto) {
        formData.append('return_photo', returnPhoto)
      }

      await api.post(
        `/orders/${inspectionOrder.id}/return-inspection`,
        formData
      )

      alert('Pemeriksaan pengembalian berhasil disimpan.')

      setInspectionOrder(null)
      setReturnCondition('Baik')
      setReturnNotes('')
      setReturnPhoto(null)

      await fetchOrders()
    } catch (err) {
      console.error('Gagal menyimpan pemeriksaan:', err)

      alert(
        err.response?.data?.message ||
        'Gagal menyimpan pemeriksaan pengembalian.'
      )
    } finally {
      setReturnProcessing(false)
    }
  }

  // Konfirmasi produk sudah dikembalikan
  async function confirmReturn(order) {
    const confirmed = window.confirm(
      `Apakah kamu yakin ingin mengonfirmasi pengembalian pesanan ${order.order_number}? Setelah dikonfirmasi, produk dapat disewakan kembali.`
    )

    if (!confirmed || returnProcessing) return

    try {
      setReturnProcessing(true)

      await api.patch(`/orders/${order.id}/return-confirm`)

      alert(
        'Pengembalian berhasil dikonfirmasi. Produk dapat disewakan kembali.'
      )

      await fetchOrders()
    } catch (err) {
      console.error('Gagal mengonfirmasi pengembalian:', err)

      alert(
        err.response?.data?.message ||
        'Gagal mengonfirmasi pengembalian.'
      )
    } finally {
      setReturnProcessing(false)
    }
  }

  // Membuka form penyelesaian refund
  function openRefund(order) {
    if (
      order.return_status !== 'Dikembalikan' ||
      order.refund_status !== 'Menunggu Transfer'
    ) {
      alert('Pesanan belum memenuhi syarat untuk diproses refund.')
      return
    }

    setRefundOrder(order)
    setRefundAmount(String(order.refund_amount ?? 0))
    setRefundNotes(order.refund_notes || '')
    setRefundProof(null)
  }

  // Menyimpan bukti transfer dan menyelesaikan refund
  async function submitRefund(event) {
    event.preventDefault()

    if (!refundOrder || refundProcessing) return

    const amount = Number(refundAmount)
    const estimate = Number(refundOrder.refund_amount || 0)

    if (!Number.isInteger(amount) || amount < 0) {
      alert('Nominal refund harus berupa angka bulat dan tidak boleh negatif.')
      return
    }

    if (amount > estimate) {
      alert('Nominal refund tidak boleh melebihi estimasi refund.')
      return
    }

    if (!refundProof) {
      alert('Silakan unggah bukti transfer refund.')
      return
    }

    const confirmed = window.confirm(
      `Apakah transfer refund sebesar ${formatRupiah(amount)} untuk pesanan ${refundOrder.order_number} sudah benar-benar dilakukan?`
    )

    if (!confirmed) return

    try {
      setRefundProcessing(true)

      const formData = new FormData()

      // Laravel membaca request multipart ini sebagai PATCH
      formData.append('_method', 'PATCH')
      formData.append('refund_amount', String(amount))
      formData.append('refund_notes', refundNotes)
      formData.append('refund_proof', refundProof)

      await api.post(
        `/orders/${refundOrder.id}/refund-complete`,
        formData
      )

      alert('Refund berhasil diselesaikan dan bukti transfer tersimpan.')

      setRefundOrder(null)
      setRefundAmount('')
      setRefundNotes('')
      setRefundProof(null)

      await fetchOrders()
    } catch (err) {
      console.error('Gagal menyelesaikan refund:', err)

      alert(
        err.response?.data?.message ||
        'Gagal menyelesaikan refund. Periksa kembali data dan bukti transfer.'
      )
    } finally {
      setRefundProcessing(false)
    }
  }

  // Statistik dashboard
  const totalOrders = orders.length

  const pendingOrders = orders.filter(
    (order) => order.status === 'Menunggu Konfirmasi'
  ).length

  const confirmedOrders = orders.filter(
    (order) => order.status === 'Dikonfirmasi'
  ).length

  const completedOrders = orders.filter(
    (order) =>
      order.status === 'Selesai' ||
      order.status === 'Dikembalikan'
  ).length

  const returnRequests = orders.filter(
    (order) =>
      order.return_status === 'Pengajuan Pengembalian'
  ).length

  const refundRequests = orders.filter(
    (order) =>
      order.refund_status === 'Menunggu Transfer'
  ).length

  const totalRevenue = orders
    .filter((order) => order.status !== 'Dibatalkan')
    .reduce(
      (sum, order) => sum + Number(order.total || 0),
      0
    )

  return (
    <div className="admin-dashboard">

      {/* SIDEBAR */}
      <aside className="admin-sidebar">
        <Link to="/" className="admin-logo">
          <span>L</span>
          <div>
            LENSAKU
            <small>RENTAL ADMIN</small>
          </div>
        </Link>

        <div className="admin-menu-title">MENU UTAMA</div>

        <nav className="admin-menu">
          <a href="#dashboard" className="admin-menu-active">
            <span>▦</span>
            Dashboard
          </a>

          <a href="#pesanan">
            <span>▤</span>
            Pesanan
          </a>

          <Link to="/katalog">
            <span>▣</span>
            Katalog Produk
          </Link>

          <Link to="/riwayat">
            <span>◷</span>
            Riwayat Pelanggan
          </Link>

          <Link to="/">
            <span>⌂</span>
            Lihat Website
          </Link>
        </nav>

        <div className="admin-sidebar-footer">
          <span>ADMIN PANEL</span>
          <strong>Lensaku Rental</strong>
          <small>Versi Frontend 1.0</small>
        </div>
      </aside>

      {/* KONTEN DASHBOARD */}
      <main className="admin-main" id="dashboard">

        <header className="admin-topbar">
          <div>
            <span>HALO, {user?.name?.toUpperCase() || 'ADMIN'}</span>
            <h1>Dashboard</h1>
          </div>

          <div className="admin-topbar-actions">
            <Link to="/" className="admin-view-site">
              Lihat Website →
            </Link>

            <button
              type="button"
              className="admin-logout-button"
              onClick={logout}
            >
              Logout
            </button>
          </div>
        </header>

        {/* WELCOME */}
        <section className="admin-welcome">
          <div>
            <span>ADMINISTRATION PANEL</span>
            <h2>Selamat Datang di Lensaku Rental</h2>
            <p>
              Kelola pesanan penyewaan peralatan fotografi
              dengan mudah melalui dashboard ini.
            </p>
          </div>

          <div className="admin-welcome-icon">📷</div>
        </section>

        {/* ERROR */}
        {error && (
          <div className="admin-empty">
            <p>{error}</p>
            <button type="button" onClick={fetchOrders}>
              Coba Lagi
            </button>
          </div>
        )}

        {/* STATISTIK */}
        <section className="admin-statistics">
          <article className="admin-stat-card">
            <span className="admin-stat-icon">▤</span>
            <p>Total Pesanan</p>
            <h2>{totalOrders}</h2>
            <small>Seluruh pesanan pelanggan</small>
          </article>

          <article className="admin-stat-card">
            <span className="admin-stat-icon">◷</span>
            <p>Menunggu Konfirmasi</p>
            <h2>{pendingOrders}</h2>
            <small>Pesanan perlu diperiksa</small>
          </article>

          <article className="admin-stat-card">
            <span className="admin-stat-icon">✓</span>
            <p>Dikonfirmasi</p>
            <h2>{confirmedOrders}</h2>
            <small>Pesanan telah dikonfirmasi</small>
          </article>

          <article className="admin-stat-card">
            <span className="admin-stat-icon">★</span>
            <p>Pesanan Selesai</p>
            <h2>{completedOrders}</h2>
            <small>Penyewaan telah selesai</small>
          </article>
        </section>

        {/* STATISTIK PENGEMBALIAN */}
        <section
          className="admin-revenue"
          style={{ marginTop: '20px' }}
        >
          <div>
            <span>PENGAJUAN PENGEMBALIAN MENUNGGU PEMERIKSAAN</span>
            <h2>{returnRequests} Pengajuan</h2>
            <p>
              Pesanan yang perlu diperiksa kondisi produknya.
            </p>
          </div>

          <span className="admin-revenue-icon">↩</span>
        </section>

        {/* STATISTIK REFUND */}
        <section
          className="admin-revenue"
          style={{ marginTop: '20px' }}
        >
          <div>
            <span>REFUND MENUNGGU TRANSFER</span>
            <h2>{refundRequests} Pengajuan</h2>
            <p>
              Pengajuan refund yang perlu diselesaikan oleh admin.
            </p>
          </div>

          <span className="admin-revenue-icon">Rp</span>
        </section>

        {/* PENDAPATAN */}
        <section className="admin-revenue">
          <div>
            <span>TOTAL NILAI PESANAN AKTIF</span>
            <h2>{formatRupiah(totalRevenue)}</h2>
            <p>
              Akumulasi pesanan selain yang berstatus dibatalkan.
            </p>
          </div>

          <span className="admin-revenue-icon">Rp</span>
        </section>

        {/* MANAJEMEN PESANAN */}
        <section className="admin-orders" id="pesanan">
          <div className="admin-section-heading">
            <div>
              <span>TRANSAKSI PELANGGAN</span>
              <h2>Manajemen Pesanan</h2>
              <p>Periksa dan kelola seluruh pesanan masuk.</p>
            </div>

            <strong>{totalOrders} Pesanan</strong>
          </div>

          {loading ? (
            <div className="admin-empty">
              <h3>Memuat Pesanan...</h3>
              <p>Mohon tunggu sebentar.</p>
            </div>
          ) : orders.length === 0 ? (
            <div className="admin-empty">
              <div>▤</div>
              <h3>Belum Ada Pesanan</h3>
              <p>
                Pesanan pelanggan akan muncul di sini setelah
                mereka melakukan checkout.
              </p>
              <Link to="/katalog">Lihat Katalog</Link>
            </div>
          ) : (
            <div className="admin-table-wrapper">
              <table className="admin-order-table">
                <thead>
                  <tr>
                    <th>Nomor Pesanan</th>
                    <th>Pelanggan</th>
                    <th>Tanggal</th>
                    <th>Total</th>
                    <th>Bukti Pembayaran</th>
                    <th>Status Pesanan</th>
                    <th>Status Pengembalian</th>
                    <th>Aksi</th>
                  </tr>
                </thead>

                <tbody>
                  {orders.map((order) => {
                    const returnStatus =
                      order.return_status || 'Belum Diajukan'

                    const returnInProgress = [
                      'Pengajuan Pengembalian',
                      'Sedang Diperiksa',
                      'Dikembalikan',
                    ].includes(returnStatus)

                    return (
                      <tr key={order.id}>
                        <td>
                          <strong>{order.order_number || '-'}</strong>
                        </td>

                        <td>
                          <strong>{order.customer_name || '-'}</strong>
                          <small>{order.phone || '-'}</small>
                        </td>

                        <td>{formatTanggal(order.created_at)}</td>

                        <td>
                          <strong>{formatRupiah(order.total)}</strong>
                        </td>

                        <td>
                          <PaymentProof
                            path={order.payment_proof}
                            onPreview={setPreviewProof}
                          />
                        </td>

                        <td>
                          <select
                            className={`admin-status-select ${
                              order.status === 'Selesai' ||
                              order.status === 'Dikembalikan'
                                ? 'status-completed'
                                : order.status === 'Dibatalkan'
                                  ? 'status-cancelled'
                                  : 'status-pending'
                            }`}
                            value={order.status || 'Menunggu Konfirmasi'}
                            disabled={
                              processingId === order.id ||
                              returnInProgress
                            }
                            onChange={(event) =>
                              updateStatus(order.id, event.target.value)
                            }
                          >
                            {statusOptions.map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td>
                          <ReturnStatus status={returnStatus} />
                        </td>

                        <td>
                          <div
                            className="admin-action-buttons"
                            style={{
                              display: 'flex',
                              flexWrap: 'wrap',
                              alignItems: 'center',
                              gap: '7px',
                              minWidth: '210px',
                            }}
                          >
                            <button
                              type="button"
                              className="admin-detail-button"
                              onClick={() => setSelectedOrder(order)}
                            >
                              Detail
                            </button>

                            {order.status === 'Menunggu Konfirmasi' && (
                              <>
                                <button
                                  type="button"
                                  disabled={
                                    processingId === order.id ||
                                    (
                                      order.payment_method === 'Transfer Bank' &&
                                      !order.payment_proof
                                    )
                                  }
                                  onClick={() => acceptPayment(order)}
                                  style={{
                                    padding: '8px 12px',
                                    border: 'none',
                                    borderRadius: '6px',
                                    background:
                                      order.payment_method === 'Transfer Bank' &&
                                      !order.payment_proof
                                        ? '#9ca3af'
                                        : '#16a34a',
                                    color: '#fff',
                                    cursor: 'pointer',
                                    fontWeight: 600,
                                  }}
                                >
                                  Terima
                                </button>

                                <button
                                  type="button"
                                  disabled={processingId === order.id}
                                  onClick={() => rejectPayment(order)}
                                  style={{
                                    padding: '8px 12px',
                                    border: 'none',
                                    borderRadius: '6px',
                                    background: '#dc2626',
                                    color: '#fff',
                                    cursor: 'pointer',
                                    fontWeight: 600,
                                  }}
                                >
                                  Tolak
                                </button>
                              </>
                            )}

                            {returnStatus === 'Pengajuan Pengembalian' && (
                              <button
                                type="button"
                                onClick={() => openInspection(order)}
                                style={{
                                  padding: '8px 12px',
                                  border: 'none',
                                  borderRadius: '6px',
                                  background: '#2563eb',
                                  color: '#fff',
                                  cursor: 'pointer',
                                  fontWeight: 600,
                                }}
                              >
                                Periksa
                              </button>
                            )}

                            {returnStatus === 'Sedang Diperiksa' && (
                              <button
                                type="button"
                                disabled={returnProcessing}
                                onClick={() => confirmReturn(order)}
                                style={{
                                  padding: '8px 12px',
                                  border: 'none',
                                  borderRadius: '6px',
                                  background: '#16a34a',
                                  color: '#fff',
                                  cursor: 'pointer',
                                  fontWeight: 600,
                                }}
                              >
                                Konfirmasi Kembali
                              </button>
                            )}

                            {order.refund_status === 'Menunggu Transfer' &&
                              returnStatus === 'Dikembalikan' && (
                                <button
                                  type="button"
                                  onClick={() => openRefund(order)}
                                  disabled={refundProcessing}
                                  style={{
                                    padding: '8px 12px',
                                    border: 'none',
                                    borderRadius: '6px',
                                    background: '#7c3aed',
                                    color: '#fff',
                                    cursor: 'pointer',
                                    fontWeight: 600,
                                  }}
                                >
                                  Proses Refund
                                </button>
                              )}

                            <button
                              type="button"
                              className="admin-delete-button"
                              onClick={() => deleteOrder(order.id)}
                            >
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* MODAL DETAIL PESANAN */}
        {selectedOrder && (
          <div
            className="admin-modal-overlay"
            onClick={() => setSelectedOrder(null)}
          >
            <section
              className="admin-modal"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="admin-modal-header">
                <div>
                  <span>DETAIL TRANSAKSI</span>
                  <h2>{selectedOrder.order_number}</h2>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                >
                  ×
                </button>
              </div>

              <h3>Data Pelanggan</h3>

              <div className="admin-detail-info">
                <p>Nama: {selectedOrder.customer_name || '-'}</p>
                <p>WhatsApp: {selectedOrder.phone || '-'}</p>
                <p>Email: {selectedOrder.email || '-'}</p>
                <p>Alamat: {selectedOrder.address || '-'}</p>
                <p>Pembayaran: {selectedOrder.payment_method || '-'}</p>
                <p>Status: {selectedOrder.status || '-'}</p>
                <p>
                  Tanggal Pesanan: {formatTanggal(selectedOrder.created_at)}
                </p>
              </div>

              <h3>Produk Disewa</h3>

              {(selectedOrder.items || []).map((item, index) => (
                <div
                  className="admin-detail-product"
                  key={item.id || index}
                >
                  <div>
                    <strong>
                      {item.product?.name || item.product_name || 'Produk'}
                    </strong>

                    <small>
                      {formatTanggal(item.start_date)} sampai{' '}
                      {formatTanggal(item.end_date)}
                    </small>

                    <small>
                      {item.days} hari ×{' '}
                      {formatRupiah(item.price_per_day)}
                    </small>
                  </div>

                  <strong>{formatRupiah(item.subtotal)}</strong>
                </div>
              ))}

              <div className="admin-detail-total">
                <span>Total Pembayaran</span>
                <strong>{formatRupiah(selectedOrder.total)}</strong>
              </div>

              <h3>Bukti Pembayaran</h3>

              <div style={{ marginBottom: '20px' }}>
                <PaymentProof
                  path={selectedOrder.payment_proof}
                  onPreview={setPreviewProof}
                />
              </div>

              {/* DETAIL PENGEMBALIAN */}
              <div
                style={{
                  marginTop: '25px',
                  padding: '18px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '10px',
                  background: '#fafafa',
                }}
              >
                <h3 style={{ marginTop: 0 }}>Informasi Pengembalian</h3>

                <p>
                  Status:{' '}
                  <ReturnStatus status={selectedOrder.return_status} />
                </p>

                <p>
                  Tanggal pengajuan:{' '}
                  {formatTanggal(selectedOrder.return_requested_at)}
                </p>

                <p>
                  Kondisi produk:{' '}
                  {selectedOrder.return_condition || '-'}
                </p>

                <p>
                  Catatan admin:{' '}
                  {selectedOrder.return_notes || '-'}
                </p>

                <p>
                  Tanggal dikembalikan:{' '}
                  {formatTanggal(selectedOrder.returned_at)}
                </p>

                {selectedOrder.return_photo && (
                  <div style={{ marginTop: '15px' }}>
                    <p>Foto pemeriksaan:</p>

                    <img
                      src={getStorageUrl(selectedOrder.return_photo)}
                      alt="Foto kondisi produk yang dikembalikan"
                      style={{
                        width: '100%',
                        maxWidth: '350px',
                        maxHeight: '300px',
                        objectFit: 'cover',
                        borderRadius: '8px',
                      }}
                    />
                  </div>
                )}
              </div>

              {/* DETAIL REFUND */}
              <div
                style={{
                  marginTop: '20px',
                  padding: '18px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '10px',
                  background: '#fafafa',
                }}
              >
                <h3 style={{ marginTop: 0 }}>Informasi Refund</h3>

                <p>
                  Status refund:{' '}
                  <RefundStatus status={selectedOrder.refund_status} />
                </p>

                <p>
                  Estimasi/nominal refund:{' '}
                  <strong>
                    {formatRupiah(selectedOrder.refund_amount)}
                  </strong>
                </p>

                <p>
                  Tanggal pengajuan refund:{' '}
                  {formatTanggal(selectedOrder.refund_requested_at)}
                </p>

                <p>
                  Tanggal transfer:{' '}
                  {formatTanggal(selectedOrder.refund_paid_at)}
                </p>

                <p>
                  Catatan refund:{' '}
                  {selectedOrder.refund_notes || '-'}
                </p>

                {selectedOrder.refund_proof && (
                  <div style={{ marginTop: '12px' }}>
                    <p>Bukti transfer refund:</p>

                    <PaymentProof
                      path={selectedOrder.refund_proof}
                      onPreview={setPreviewProof}
                    />
                  </div>
                )}

                {selectedOrder.refund_status === 'Menunggu Transfer' &&
                  selectedOrder.return_status === 'Dikembalikan' && (
                    <button
                      type="button"
                      onClick={() => {
                        openRefund(selectedOrder)
                        setSelectedOrder(null)
                      }}
                      style={{
                        marginTop: '15px',
                        padding: '11px 18px',
                        background: '#7c3aed',
                        color: '#fff',
                        border: 'none',
                        borderRadius: '7px',
                        cursor: 'pointer',
                        fontWeight: 600,
                      }}
                    >
                      Proses Refund
                    </button>
                  )}
              </div>

              {/* AKSI PEMERIKSAAN DARI DETAIL */}
              {selectedOrder.return_status === 'Pengajuan Pengembalian' && (
                <button
                  type="button"
                  onClick={() => {
                    openInspection(selectedOrder)
                    setSelectedOrder(null)
                  }}
                  style={{
                    marginTop: '15px',
                    padding: '11px 18px',
                    background: '#2563eb',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '7px',
                    cursor: 'pointer',
                    fontWeight: 600,
                  }}
                >
                  Periksa Pengembalian
                </button>
              )}

              {selectedOrder.return_status === 'Sedang Diperiksa' && (
                <button
                  type="button"
                  disabled={returnProcessing}
                  onClick={() => confirmReturn(selectedOrder)}
                  style={{
                    marginTop: '15px',
                    padding: '11px 18px',
                    background: '#16a34a',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '7px',
                    cursor: 'pointer',
                    fontWeight: 600,
                  }}
                >
                  Konfirmasi Pengembalian
                </button>
              )}

              {selectedOrder.status === 'Menunggu Konfirmasi' && (
                <div
                  style={{
                    display: 'flex',
                    gap: '12px',
                    flexWrap: 'wrap',
                    marginTop: '20px',
                    marginBottom: '20px',
                  }}
                >
                  <button
                    type="button"
                    disabled={
                      processingId === selectedOrder.id ||
                      (
                        selectedOrder.payment_method === 'Transfer Bank' &&
                        !selectedOrder.payment_proof
                      )
                    }
                    onClick={() => acceptPayment(selectedOrder)}
                    style={{
                      padding: '11px 18px',
                      border: 'none',
                      borderRadius: '7px',
                      background: '#16a34a',
                      color: '#fff',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Terima Pembayaran
                  </button>

                  <button
                    type="button"
                    disabled={processingId === selectedOrder.id}
                    onClick={() => rejectPayment(selectedOrder)}
                    style={{
                      padding: '11px 18px',
                      border: 'none',
                      borderRadius: '7px',
                      background: '#dc2626',
                      color: '#fff',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Tolak Pembayaran
                  </button>
                </div>
              )}

              <button
                type="button"
                className="admin-close-button"
                onClick={() => setSelectedOrder(null)}
              >
                Tutup Detail
              </button>
            </section>
          </div>
        )}

        {/* MODAL PEMERIKSAAN PENGEMBALIAN */}
        {inspectionOrder && (
          <div
            className="admin-modal-overlay"
            onClick={() => {
              if (!returnProcessing) setInspectionOrder(null)
            }}
          >
            <section
              className="admin-modal"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="admin-modal-header">
                <div>
                  <span>PEMERIKSAAN PRODUK</span>
                  <h2>{inspectionOrder.order_number}</h2>
                </div>

                <button
                  type="button"
                  disabled={returnProcessing}
                  onClick={() => setInspectionOrder(null)}
                >
                  ×
                </button>
              </div>

              <p>
                Periksa kondisi seluruh produk dalam pesanan sebelum
                mengonfirmasi pengembalian.
              </p>

              <form
                onSubmit={submitInspection}
                className="admin-return-form"
              >
                <div className="admin-return-field">
                  <label htmlFor="return-condition">
                    Kondisi Produk
                  </label>

                  <select
                    id="return-condition"
                    value={returnCondition}
                    onChange={(event) =>
                      setReturnCondition(event.target.value)
                    }
                    required
                    disabled={returnProcessing}
                  >
                    <option value="Baik">Baik</option>
                    <option value="Rusak Ringan">Rusak Ringan</option>
                    <option value="Rusak Berat">Rusak Berat</option>
                    <option value="Tidak Lengkap">Tidak Lengkap</option>
                  </select>
                </div>

                <div className="admin-return-field">
                  <label htmlFor="return-notes">
                    Catatan Pemeriksaan
                  </label>

                  <textarea
                    id="return-notes"
                    rows="4"
                    placeholder="Tuliskan kondisi produk, kerusakan, atau kelengkapan..."
                    value={returnNotes}
                    onChange={(event) =>
                      setReturnNotes(event.target.value)
                    }
                    disabled={returnProcessing}
                  />
                </div>

                <div className="admin-return-field">
                  <label htmlFor="return-photo">
                    Foto Kondisi Produk (Opsional)
                  </label>

                  <input
                    id="return-photo"
                    type="file"
                    accept="image/jpeg,image/png,image/jpg"
                    onChange={(event) => {
                      const file = event.target.files?.[0]

                      if (!file) {
                        setReturnPhoto(null)
                        return
                      }

                      if (file.size > 5 * 1024 * 1024) {
                        alert('Ukuran foto maksimal 5 MB.')
                        event.target.value = ''
                        setReturnPhoto(null)
                        return
                      }

                      setReturnPhoto(file)
                    }}
                    disabled={returnProcessing}
                  />

                  {returnPhoto && (
                    <small>
                      File dipilih: {returnPhoto.name}
                    </small>
                  )}
                </div>

                <div
                  style={{
                    display: 'flex',
                    gap: '10px',
                    flexWrap: 'wrap',
                    marginTop: '20px',
                  }}
                >
                  <button
                    type="submit"
                    disabled={returnProcessing}
                    style={{
                      padding: '12px 18px',
                      border: 'none',
                      borderRadius: '7px',
                      background: '#2563eb',
                      color: '#fff',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {returnProcessing
                      ? 'Menyimpan...'
                      : 'Simpan Hasil Pemeriksaan'}
                  </button>

                  <button
                    type="button"
                    disabled={returnProcessing}
                    onClick={() => setInspectionOrder(null)}
                    style={{
                      padding: '12px 18px',
                      border: '1px solid #d1d5db',
                      borderRadius: '7px',
                      background: '#fff',
                      color: '#374151',
                      cursor: 'pointer',
                    }}
                  >
                    Batal
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}

        {/* MODAL PENYELESAIAN REFUND */}
        {refundOrder && (
          <div
            className="admin-modal-overlay"
            onClick={() => {
              if (!refundProcessing) setRefundOrder(null)
            }}
          >
            <section
              className="admin-modal"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="admin-modal-header">
                <div>
                  <span>PENGEMBALIAN DANA</span>
                  <h2>{refundOrder.order_number}</h2>
                </div>

                <button
                  type="button"
                  disabled={refundProcessing}
                  onClick={() => setRefundOrder(null)}
                >
                  ×
                </button>
              </div>

              <div className="admin-detail-info">
                <p>
                  Pelanggan:{' '}
                  <strong>{refundOrder.customer_name}</strong>
                </p>

                <p>
                  Nomor WhatsApp:{' '}
                  <strong>{refundOrder.phone}</strong>
                </p>

                <p>
                  Estimasi refund:{' '}
                  <strong>
                    {formatRupiah(refundOrder.refund_amount)}
                  </strong>
                </p>

                <p>
                  Status refund:{' '}
                  <RefundStatus status={refundOrder.refund_status} />
                </p>
              </div>

              <div
                style={{
                  padding: '13px',
                  marginBottom: '18px',
                  borderRadius: '8px',
                  background: '#fef3c7',
                  color: '#92400e',
                  fontSize: '13px',
                  lineHeight: 1.6,
                }}
              >
                Pastikan transfer bank benar-benar sudah dilakukan
                sebelum menekan tombol penyelesaian refund. Aplikasi
                hanya mencatat transfer dan menyimpan bukti transaksi.
              </div>

              <form
                onSubmit={submitRefund}
                className="admin-return-form"
              >
                <div className="admin-return-field">
                  <label htmlFor="refund-amount">
                    Nominal Transfer Refund (Rp)
                  </label>

                  <input
                    id="refund-amount"
                    type="number"
                    min="0"
                    max={refundOrder.refund_amount || 0}
                    step="1"
                    value={refundAmount}
                    onChange={(event) =>
                      setRefundAmount(event.target.value)
                    }
                    required
                    disabled={refundProcessing}
                  />

                  <small>
                    Nominal tidak boleh melebihi estimasi{' '}
                    {formatRupiah(refundOrder.refund_amount)}.
                  </small>
                </div>

                <div className="admin-return-field">
                  <label htmlFor="refund-notes">
                    Catatan Refund
                  </label>

                  <textarea
                    id="refund-notes"
                    rows="4"
                    placeholder="Contoh: Refund telah ditransfer ke rekening pelanggan."
                    value={refundNotes}
                    onChange={(event) =>
                      setRefundNotes(event.target.value)
                    }
                    disabled={refundProcessing}
                  />
                </div>

                <div className="admin-return-field">
                  <label htmlFor="refund-proof">
                    Bukti Transfer (Wajib)
                  </label>

                  <input
                    id="refund-proof"
                    type="file"
                    accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                    required
                    onChange={(event) => {
                      const file = event.target.files?.[0]

                      if (!file) {
                        setRefundProof(null)
                        return
                      }

                      const allowedTypes = [
                        'image/jpeg',
                        'image/png',
                        'application/pdf',
                      ]

                      if (!allowedTypes.includes(file.type)) {
                        alert('Format bukti transfer harus JPG, PNG, atau PDF.')
                        event.target.value = ''
                        setRefundProof(null)
                        return
                      }

                      if (file.size > 5 * 1024 * 1024) {
                        alert('Ukuran bukti transfer maksimal 5 MB.')
                        event.target.value = ''
                        setRefundProof(null)
                        return
                      }

                      setRefundProof(file)
                    }}
                    disabled={refundProcessing}
                  />

                  {refundProof && (
                    <small>
                      File dipilih: {refundProof.name}
                    </small>
                  )}
                </div>

                <div
                  style={{
                    display: 'flex',
                    gap: '10px',
                    flexWrap: 'wrap',
                    marginTop: '20px',
                  }}
                >
                  <button
                    type="submit"
                    disabled={refundProcessing || !refundProof}
                    style={{
                      padding: '12px 18px',
                      border: 'none',
                      borderRadius: '7px',
                      background: '#7c3aed',
                      color: '#fff',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {refundProcessing
                      ? 'Menyimpan...'
                      : 'Konfirmasi Refund Selesai'}
                  </button>

                  <button
                    type="button"
                    disabled={refundProcessing}
                    onClick={() => setRefundOrder(null)}
                    style={{
                      padding: '12px 18px',
                      border: '1px solid #d1d5db',
                      borderRadius: '7px',
                      background: '#fff',
                      color: '#374151',
                      cursor: 'pointer',
                    }}
                  >
                    Batal
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}

        {/* MODAL PREVIEW BUKTI PEMBAYARAN */}
        {previewProof && (
          <div
            onClick={() => setPreviewProof(null)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0, 0, 0, 0.8)',
              zIndex: 9999,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              padding: '20px',
            }}
          >
            <div
              onClick={(event) => event.stopPropagation()}
              style={{
                position: 'relative',
                background: '#fff',
                color: '#111',
                borderRadius: '12px',
                padding: '20px',
                width: '100%',
                maxWidth: previewProof.isPdf ? '900px' : '800px',
                maxHeight: '90vh',
                overflow: 'auto',
              }}
            >
              <button
                type="button"
                onClick={() => setPreviewProof(null)}
                style={{
                  position: 'absolute',
                  top: '10px',
                  right: '12px',
                  border: 'none',
                  background: '#eee',
                  borderRadius: '50%',
                  width: '35px',
                  height: '35px',
                  fontSize: '22px',
                  cursor: 'pointer',
                }}
              >
                ×
              </button>

              <h3 style={{ marginBottom: '20px' }}>
                Preview Bukti Pembayaran
              </h3>

              {previewProof.isPdf ? (
                <iframe
                  src={previewProof.url}
                  title="Preview PDF Bukti Pembayaran"
                  style={{
                    width: '100%',
                    height: '70vh',
                    border: '1px solid #ddd',
                    borderRadius: '8px',
                  }}
                />
              ) : (
                <img
                  src={previewProof.url}
                  alt="Bukti pembayaran ukuran besar"
                  style={{
                    display: 'block',
                    maxWidth: '100%',
                    maxHeight: '70vh',
                    objectFit: 'contain',
                    margin: '0 auto',
                  }}
                />
              )}

              <button
                type="button"
                onClick={() => setPreviewProof(null)}
                style={{
                  marginTop: '20px',
                  padding: '10px 24px',
                  border: 'none',
                  borderRadius: '6px',
                  background: '#111827',
                  color: '#fff',
                  cursor: 'pointer',
                }}
              >
                Tutup Preview
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default Dashboard
