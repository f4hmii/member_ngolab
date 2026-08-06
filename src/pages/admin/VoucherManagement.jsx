import { useState, useEffect } from 'react';
import { Ticket, Loader2, Search, CheckCircle } from 'lucide-react';
import API_URL from '../../utils/api';

export default function VoucherManagement() {
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchVouchers = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/admin/vouchers`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        setVouchers(data);
      }
    } catch (err) {
      console.error('Failed to fetch vouchers', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVouchers();
  }, []);

  const handleMarkAsUsed = async (id) => {
    if (!window.confirm('Tandai voucher ini sebagai sudah digunakan?')) return;
    setIsSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/api/admin/vouchers/${id}/use`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (res.ok) {
        setVouchers(prev => prev.map(v => v.id === id ? { ...v, status: 'used' } : v));
      } else {
        alert('Gagal memperbarui status voucher');
      }
    } catch (err) {
      alert('Koneksi gagal');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredVouchers = vouchers.filter(v => 
    v.user_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    v.wa_number.includes(searchTerm) ||
    v.promo_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    `VCH-${v.id.toString().padStart(4, '0')}`.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', animation: 'fadeIn var(--transition-normal)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Verifikasi Voucher</h1>
          <p>Daftar voucher yang telah ditukar oleh member. Tandai saat voucher digunakan di kasir.</p>
        </div>
        <div style={{ position: 'relative', width: '100%', maxWidth: '300px' }}>
          <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input 
            type="text" 
            placeholder="Cari kode, nama, atau No WA..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ 
              width: '100%', padding: '0.75rem 1rem 0.75rem 2.5rem', 
              borderRadius: 'var(--radius-full)', border: '1px solid var(--surface-border)', 
              background: 'var(--surface-color)', color: 'var(--text-main)' 
            }}
          />
        </div>
      </div>

      <div className="glass-panel" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead style={{ background: 'rgba(0,0,0,0.02)', borderBottom: '1px solid var(--surface-border)' }}>
              <tr>
                <th style={{ padding: '1rem', fontWeight: 600, color: 'var(--text-muted)' }}>Kode Voucher</th>
                <th style={{ padding: '1rem', fontWeight: 600, color: 'var(--text-muted)' }}>Member</th>
                <th style={{ padding: '1rem', fontWeight: 600, color: 'var(--text-muted)' }}>Promo</th>
                <th style={{ padding: '1rem', fontWeight: 600, color: 'var(--text-muted)' }}>Status</th>
                <th style={{ padding: '1rem', fontWeight: 600, color: 'var(--text-muted)' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" style={{ padding: '3rem', textAlign: 'center' }}><Loader2 className="spin" size={32} style={{ margin: '0 auto' }} /></td>
                </tr>
              ) : filteredVouchers.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                    <Ticket size={48} style={{ opacity: 0.5, marginBottom: '1rem', margin: '0 auto' }} />
                    <p>Tidak ada voucher ditemukan.</p>
                  </td>
                </tr>
              ) : (
                filteredVouchers.map(v => (
                  <tr key={v.id} style={{ borderBottom: '1px solid var(--surface-border)', transition: 'var(--transition-fast)' }}>
                    <td style={{ padding: '1rem' }}>
                      <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '1rem', color: 'var(--primary-color)' }}>
                        VCH-{v.id.toString().padStart(4, '0')}
                      </span>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {new Date(v.created_at).toLocaleDateString('id-ID')}
                      </div>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <div style={{ fontWeight: 600 }}>{v.user_name}</div>
                      <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{v.wa_number}</div>
                    </td>
                    <td style={{ padding: '1rem', fontWeight: 500 }}>
                      {v.promo_title}
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <span className={`badge ${v.status === 'active' ? 'badge-success' : 'badge-danger'}`}>
                        {v.status === 'active' ? 'Belum Dipakai' : 'Sudah Dipakai'}
                      </span>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      {v.status === 'active' && (
                        <button 
                          onClick={() => handleMarkAsUsed(v.id)}
                          disabled={isSubmitting}
                          className="btn btn-primary"
                          style={{ padding: '0.5rem 1rem', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                        >
                          <CheckCircle size={16} /> Gunakan
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
