import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Clock, CheckCircle, XCircle, CreditCard } from 'lucide-react';
import API_URL from '../../utils/api';

export default function OrderHistory() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_URL}/api/orders`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        setOrders(data);
      } catch (err) {
        console.error('Gagal mengambil riwayat pesanan', err);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  const getStatusIcon = (status) => {
    switch (status) {
      case 'approved': return <CheckCircle size={16} color="var(--success)" />;
      case 'rejected': return <XCircle size={16} color="var(--danger)" />;
      case 'pending': return <Clock size={16} color="var(--warning)" />;
      default: return <CreditCard size={16} color="var(--text-muted)" />;
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'approved': return 'Selesai / Lunas';
      case 'rejected': return 'Ditolak';
      case 'pending': return 'Menunggu Verifikasi';
      default: return 'Belum Bayar';
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', animation: 'fadeIn var(--transition-normal)' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', paddingBottom: '1rem', borderBottom: '1px solid var(--surface-border)' }}>
        <Link to="/member" style={{ color: 'var(--text-main)', display: 'flex', padding: '0.5rem', background: 'var(--surface-color)', borderRadius: '50%', textDecoration: 'none' }}>
          <ArrowLeft size={20} />
        </Link>
        <h1 style={{ fontSize: '1.25rem', margin: 0 }}>Riwayat Pesanan</h1>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>Memuat riwayat...</div>
      ) : orders.length === 0 ? (
        <div className="glass-panel" style={{ textAlign: 'center', padding: '3rem 1.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
          <Clock size={48} color="var(--text-muted)" style={{ opacity: 0.5 }} />
          <div>
            <h3 style={{ margin: '0 0 0.5rem 0' }}>Belum Ada Pesanan</h3>
            <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-muted)' }}>Anda belum pernah memesan makanan.</p>
          </div>
          <Link to="/member/preorder" className="btn btn-primary" style={{ marginTop: '1rem', textDecoration: 'none' }}>Pesan Sekarang</Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {orders.map(order => (
            <div key={order.id} className="glass-panel" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--surface-border)', paddingBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                  Tanggal Pesanan: {new Date(order.date).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem', fontWeight: 600, background: 'var(--surface-color)', padding: '0.25rem 0.5rem', borderRadius: 'var(--radius-full)' }}>
                  {getStatusIcon(order.status)}
                  <span style={{ 
                    color: order.status === 'approved' ? 'var(--success)' : 
                           order.status === 'rejected' ? 'var(--danger)' : 
                           order.status === 'pending' ? 'var(--warning)' : 'var(--text-muted)'
                  }}>{getStatusText(order.status)}</span>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h4 style={{ margin: '0 0 0.25rem 0', fontSize: '1rem' }}>
                    {order.menuName} {order.quantity > 1 && <span style={{ color: 'var(--primary-color)', fontSize: '0.85rem', fontWeight: 600 }}>({order.quantity}x)</span>}
                  </h4>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                    {order.category === 'breakfast' || order.category === 'sarapan' ? 'Sarapan' : 'Makan Siang'}
                  </p>
                  {order.notes && (
                    <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.75rem', color: 'var(--text-main)', fontStyle: 'italic', background: 'var(--bg-color)', padding: '0.35rem 0.5rem', borderRadius: 'var(--radius-sm)', borderLeft: '2px solid var(--primary-color)' }}>
                      <span style={{ fontWeight: 600, marginRight: '0.25rem' }}>Catatan:</span>{order.notes}
                    </p>
                  )}
                </div>
                <div style={{ fontWeight: 700, color: 'var(--primary-color)', textAlign: 'right' }}>
                  {order.discount_applied > 0 && (
                    <div style={{ fontSize: '0.7rem', color: 'var(--success)', textDecoration: 'none', fontWeight: 500 }}>
                      Diskon -Rp {order.discount_applied.toLocaleString('id-ID')}
                    </div>
                  )}
                  Rp {((order.price || 0) * (order.quantity || 1) - (order.discount_applied || 0)).toLocaleString('id-ID')}
                </div>
              </div>

              {order.status === 'pending_payment' && (
                <div style={{ marginTop: '0.5rem', paddingTop: '0.75rem', borderTop: '1px dashed var(--surface-border)' }}>
                  <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Pesanan Anda sudah tercatat. Silakan unggah bukti bayar (jika transfer/QRIS) agar segera diverifikasi.
                  </p>
                  <label style={{ 
                    display: 'inline-flex', 
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.5rem 1rem', 
                    background: 'var(--primary-color)', 
                    color: 'white', 
                    borderRadius: 'var(--radius-sm)', 
                    cursor: 'pointer', 
                    fontWeight: 600,
                    fontSize: '0.75rem',
                    width: '100%',
                    justifyContent: 'center'
                  }}>
                    <CreditCard size={14} /> Unggah Bukti Bayar
                    <input 
                      type="file" 
                      accept="image/*" 
                      style={{ display: 'none' }} 
                      onChange={async (e) => {
                        const file = e.target.files[0];
                        if (!file) return;
                        
                        const formData = new FormData();
                        formData.append('paymentProof', file);
                        const token = localStorage.getItem('token');
                        
                        try {
                          const res = await fetch(`${API_URL}/api/orders/${order.id}/payment`, {
                            method: 'PUT',
                            headers: { 'Authorization': `Bearer ${token}` },
                            body: formData
                          });
                          if (res.ok) {
                            alert('Bukti bayar berhasil diunggah!');
                            // Refresh the page or refetch to update status
                            window.location.reload();
                          } else {
                            const errData = await res.json();
                            alert('Gagal mengunggah: ' + (errData.error || 'Server error'));
                          }
                        } catch (err) {
                          alert('Koneksi ke server gagal');
                        }
                      }}
                    />
                  </label>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
