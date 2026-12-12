import { Link } from 'react-router-dom'
import { useState } from 'react'
import api from '../../services/api'
import './OrderHistory.css'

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

function getStatusClass(status) {
  switch (status) {
    case 'Menunggu Konfirmasi':
      return 'status-pending'
    case 'Dikonfirmasi':
      return 'status-confirmed'
    case 'Sedang Disewa':
      return 'status-rented'
    case 'Selesai':
    case 'Dikembalikan':
      return 'status-completed'
    case 'Dibatalkan':
      return 'status-cancelled'
    default:
      return 'status-pending'
  }
}

function getReturnStatusClass(status) {
  switch (status) {
    case 'Dikembalikan':
      return 'status-completed'
    case 'Sedang Diperiksa':
      return 'status-confirmed'
    case 'Pengajuan Pengembalian':
      return 'status-rented'
    default:
      return 'status-pending'
  }
}

function getRefundStatusClass(status) {
  switch (status) {
    case 'Refund Selesai':
      return 'status-completed'
    case 'Menunggu Transfer':
      return 'status-confirmed'
    case 'Menunggu Pemeriksaan':
      return 'status-rented'
    default:
      return 'status-pending'
  }
}

function isRentalFinished(items) {
  if (!items || items.length === 0) return false

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  return items.every((item) => {
    if (!item.end_date) return false

    const endDate = new Date(item.end_date)
    endDate.setHours(0, 0, 0, 0)

    return endDate <= today
  })
}

function OrderHistory() {
  const [phone, setPhone] = useState('')
  const [orderNumber, setOrderNumber] = useState('')
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(false)
  const [returning, setReturning] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const reloadOrder = async () => {
    const response = await api.post('/orders/track', {
      phone: phone.trim(),
      order_number: orderNumber.trim().toUpperCase(),
    })

    setOrder(response.data)
  }

  const handleSearch = async (e) => {
    e.preventDefault()

    setError('')
    setSuccess('')
    setOrder(null)

    if (!phone.trim() || !orderNumber.trim()) {
      setError('Nomor WhatsApp dan nomor pesanan wajib diisi.')
      return
    }

    setLoading(true)

    try {
      await reloadOrder()
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Pesanan tidak ditemukan. Periksa kembali data Anda.'
      )
    } finally {
      setLoading(false)
    }
  }

  const handleReturnRequest = async () => {
    if (!window.confirm(
      'Apakah Anda yakin ingin mengajukan pengembalian seluruh produk dalam pesanan ini?'
    )) {
      return
    }

    setReturning(true)
    setError('')
    setSuccess('')

    try {
      const response = await api.post('/orders/return-request', {
        phone: phone.trim(),
        order_number: orderNumber.trim().toUpperCase(),
      })

      setSuccess(
        response.data?.message ||
        'Pengajuan pengembalian berhasil dikirim.'
      )

      await reloadOrder()
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Pengajuan pengembalian gagal. Silakan coba kembali.'
      )
    } finally {
      setReturning(false)
    }
  }

  const handleEarlyReturnRequest = async () => {
    if (!window.confirm(
      'Ajukan pengembalian lebih awal? Estimasi refund dihitung secara proporsional berdasarkan sisa hari sewa. Pengajuan akan diperiksa oleh admin.'
    )) {
      return
    }

    setReturning(true)
    setError('')
    setSuccess('')

    try {
      const response = await api.post('/orders/early-return-request', {
        phone: phone.trim(),
        order_number: orderNumber.trim().toUpperCase(),
      })

      setSuccess(
        response.data?.message ||
        'Pengajuan pengembalian lebih awal berhasil dikirim.'
      )

      await reloadOrder()
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Pengajuan pengembalian lebih awal gagal. Silakan coba kembali.'
      )
    } finally {
      setReturning(false)
    }
  }

  const handleReset = () => {
    setPhone('')
    setOrderNumber('')
    setOrder(null)
    setError('')
    setSuccess('')
  }

  const returnStatus = order?.return_status || 'Belum Diajukan'
  const refundStatus = order?.refund_status || 'Belum Diajukan'

  const rentalFinished = isRentalFinished(order?.items)

  const canRequestReturn =
    order?.status === 'Sedang Disewa' &&
    returnStatus === 'Belum Diajukan' &&
    rentalFinished

  const canRequestEarlyReturn =
    order?.status === 'Sedang Disewa' &&
    returnStatus === 'Belum Diajukan' &&
    refundStatus === 'Belum Diajukan' &&
    !rentalFinished

  const returnPhotoUrl = order?.return_photo
    ? `http://127.0.0.1:8001/storage/${order.return_photo}`
    : null

  const refundProofUrl = order?.refund_proof
    ? `http://127.0.0.1:8001/storage/${order.refund_proof}`
    : null

  return (
    <div className="history-page">
      <header className="history-navbar">
        <Link to="/" className="history-brand">
          <span className="history-brand-icon">L</span>
          LENSAKU RENTAL
        </Link>

        <nav>
          <Link to="/">Home</Link>
          <Link to="/katalog">Katalog</Link>
          <Link to="/keranjang">Keranjang</Link>
          <Link to="/riwayat" className="history-active">
            Riwayat Pesanan
          </Link>
        </nav>
      </header>

      <main className="history-container">
        <div className="history-heading">
          <div>
            <span className="history-eyebrow">LAYANAN PELANGGAN</span>
            <h1>Riwayat Pesanan</h1>
            <p>
              Periksa status dan detail penyewaan peralatan fotografi Anda.
            </p>
          </div>

          <Link to="/katalog" className="history-back-button">
            + Rental Peralatan
          </Link>
        </div>

        <section className="history-search-card">
          <div className="history-search-heading">
            <h2>Cari Pesanan Anda</h2>
            <p>
              Masukkan nomor WhatsApp dan nomor pesanan yang diperoleh
              setelah melakukan checkout.
            </p>
          </div>

          <form onSubmit={handleSearch}>
            <div className="history-form-group">
              <label htmlFor="history-phone">Nomor WhatsApp</label>
              <input
                id="history-phone"
                type="tel"
                placeholder="Contoh: 081234567890"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>

            <div className="history-form-group">
              <label htmlFor="history-order-number">Nomor Pesanan</label>
              <input
                id="history-order-number"
                type="text"
                placeholder="Contoh: LSK-ABC12345"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                required
              />
            </div>

            {error && <div className="history-error">{error}</div>}
            {success && <div className="history-success">{success}</div>}

            <button
              type="submit"
              className="history-search-button"
              disabled={loading}
            >
              {loading ? 'Mencari Pesanan...' : 'Cari Pesanan'}
            </button>
          </form>
        </section>

        {order && (
          <section className="history-result">
            <div className="history-result-heading">
              <div>
                <span className="history-eyebrow">HASIL PENCARIAN</span>
                <h2>Detail Pesanan</h2>
              </div>

              <span className={`history-status ${getStatusClass(order.status)}`}>
                {order.status}
              </span>
            </div>

            <div className="history-order-number">
              <span>Nomor Pesanan</span>
              <strong>{order.order_number}</strong>
            </div>

            <div className="history-customer">
              <h3>Informasi Penyewa</h3>
              <p>Nama: {order.customer_name || '-'}</p>
              <p>WhatsApp: {order.phone || '-'}</p>
              <p>Metode Pembayaran: {order.payment_method || '-'}</p>
              <p>Tanggal Pemesanan: {formatTanggal(order.created_at)}</p>
            </div>

            <div className="history-order-products">
              <h3>Peralatan yang Disewa</h3>

              {(order.items || []).map((item) => (
                <article className="history-product" key={item.id}>
                  <div className="history-product-info">
                    <strong>
                      {item.product?.name || item.product_name || 'Produk'}
                    </strong>
                    <span>
                      {formatTanggal(item.start_date)} sampai{' '}
                      {formatTanggal(item.end_date)}
                    </span>
                    <span>Durasi: {item.days} hari</span>
                    <span>
                      Harga per hari: {formatRupiah(item.price_per_day)}
                    </span>
                  </div>

                  <strong className="history-product-price">
                    {formatRupiah(item.subtotal)}
                  </strong>
                </article>
              ))}
            </div>

            <div className="history-order-footer">
              <span>Total Pembayaran</span>
              <strong>{formatRupiah(order.total)}</strong>
            </div>

            <div className="history-status-note">
              <strong>Status Pesanan:</strong> {order.status}
              <p>
                Status ini mengikuti pembaruan yang dilakukan oleh admin
                Lensaku Rental.
              </p>
            </div>

            <div className="history-return-section">
              <div className="history-return-heading">
                <span className="history-eyebrow">LAYANAN PENGEMBALIAN</span>
                <h3>Pengembalian Peralatan</h3>
                <p>
                  Pantau proses pengembalian peralatan yang telah Anda sewa.
                </p>
              </div>

              <div className="history-return-status">
                <span>Status Pengembalian</span>
                <strong className={`history-status ${getReturnStatusClass(returnStatus)}`}>
                  {returnStatus}
                </strong>
              </div>

              {returnStatus === 'Belum Diajukan' && (
                <div className="history-return-info">
                  {order.status !== 'Sedang Disewa' ? (
                    <p>
                      Pengajuan pengembalian tersedia setelah pesanan berstatus
                      Sedang Disewa.
                    </p>
                  ) : !rentalFinished ? (
                    <p>
                      Masa sewa masih berjalan. Anda dapat mengajukan
                      pengembalian lebih awal dengan estimasi refund
                      proporsional berdasarkan sisa hari sewa.
                    </p>
                  ) : (
                    <p>
                      Masa sewa telah selesai. Anda dapat mengajukan
                      pengembalian seluruh produk dalam pesanan ini.
                    </p>
                  )}

                  {canRequestEarlyReturn && (
                    <button
                      type="button"
                      className="history-return-button"
                      onClick={handleEarlyReturnRequest}
                      disabled={returning}
                    >
                      {returning
                        ? 'Mengirim Pengajuan...'
                        : 'Ajukan Pengembalian Lebih Awal'}
                    </button>
                  )}

                  {canRequestReturn && (
                    <button
                      type="button"
                      className="history-return-button"
                      onClick={handleReturnRequest}
                      disabled={returning}
                    >
                      {returning
                        ? 'Mengirim Pengajuan...'
                        : 'Ajukan Pengembalian'}
                    </button>
                  )}
                </div>
              )}

              {returnStatus === 'Pengajuan Pengembalian' && (
                <div className="history-return-info">
                  <p>
                    Pengajuan Anda telah diterima. Silakan menunggu admin
                    memeriksa kondisi peralatan.
                  </p>
                  <p>
                    Tanggal pengajuan: {formatTanggal(order.return_requested_at)}
                  </p>
                </div>
              )}

              {returnStatus === 'Sedang Diperiksa' && (
                <div className="history-return-info">
                  <p>
                    Admin sedang memeriksa kondisi peralatan yang dikembalikan.
                  </p>

                  {order.return_condition && (
                    <p>
                      Kondisi produk: <strong>{order.return_condition}</strong>
                    </p>
                  )}

                  {order.return_notes && <p>Catatan admin: {order.return_notes}</p>}

                  {returnPhotoUrl && (
                    <div className="history-return-photo">
                      <span>Foto pemeriksaan:</span>
                      <img src={returnPhotoUrl} alt="Foto pemeriksaan pengembalian" />
                    </div>
                  )}
                </div>
              )}

              {returnStatus === 'Dikembalikan' && (
                <div className="history-return-info">
                  <p><strong>Pengembalian berhasil dikonfirmasi.</strong></p>
                  <p>Tanggal pengembalian: {formatTanggal(order.returned_at)}</p>
                  <p>Kondisi produk: {order.return_condition || '-'}</p>

                  {order.return_notes && <p>Catatan admin: {order.return_notes}</p>}

                  {returnPhotoUrl && (
                    <div className="history-return-photo">
                      <span>Foto pemeriksaan:</span>
                      <img src={returnPhotoUrl} alt="Foto kondisi produk setelah dikembalikan" />
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="history-refund-section">
              <div className="history-return-heading">
                <span className="history-eyebrow">PENGEMBALIAN DANA</span>
                <h3>Informasi Refund</h3>
                <p>
                  Refund pengembalian lebih awal dihitung secara proporsional.
                  Dana dikembalikan melalui transfer bank manual.
                </p>
              </div>

              <div className="history-return-status">
                <span>Status Refund</span>
                <strong className={`history-status ${getRefundStatusClass(refundStatus)}`}>
                  {refundStatus}
                </strong>
              </div>

              {refundStatus === 'Belum Diajukan' && (
                <div className="history-return-info">
                  <p>
                    Belum ada pengajuan refund untuk pesanan ini.
                  </p>
                </div>
              )}

              {refundStatus === 'Menunggu Pemeriksaan' && (
                <div className="history-return-info">
                  <p>
                    Pengajuan pengembalian lebih awal telah diterima.
                    Admin akan memeriksa kondisi barang sebelum menyelesaikan
                    proses refund.
                  </p>
                  <p>
                    Estimasi refund:
                    <strong> {formatRupiah(order.refund_amount)}</strong>
                  </p>
                  <p>
                    Tanggal pengajuan refund:{' '}
                    {formatTanggal(order.refund_requested_at)}
                  </p>
                </div>
              )}

              {refundStatus === 'Menunggu Transfer' && (
                <div className="history-return-info">
                  <p>
                    Barang telah dikonfirmasi kembali. Refund sedang menunggu
                    transfer manual dari admin.
                  </p>
                  <p>
                    Nominal refund:
                    <strong> {formatRupiah(order.refund_amount)}</strong>
                  </p>
                  {order.refund_notes && (
                    <p>Catatan refund: {order.refund_notes}</p>
                  )}
                </div>
              )}

              {refundStatus === 'Refund Selesai' && (
                <div className="history-return-info">
                  <p>
                    <strong>Refund telah selesai diproses.</strong>
                  </p>
                  <p>
                    Nominal yang ditransfer:
                    <strong> {formatRupiah(order.refund_amount)}</strong>
                  </p>
                  <p>
                    Tanggal transfer: {formatTanggal(order.refund_paid_at)}
                  </p>

                  {order.refund_notes && (
                    <p>Catatan admin: {order.refund_notes}</p>
                  )}

                  {refundProofUrl && (
                    <p>
                      <a
                        href={refundProofUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="history-refund-proof-link"
                      >
                        Lihat Bukti Transfer Refund
                      </a>
                    </p>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              className="history-reset-button"
              onClick={handleReset}
            >
              Cari Pesanan Lain
            </button>
          </section>
        )}
      </main>

      <footer className="history-footer">
        © 2026 Lensaku Rental. All Rights Reserved.
      </footer>
    </div>
  )
}

export default OrderHistory