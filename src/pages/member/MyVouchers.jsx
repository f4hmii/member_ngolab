import { useState, useEffect } from 'react';
import { Ticket, Loader2 } from 'lucide-react';
import API_URL from '../../utils/api';

export default function MyVouchers() {
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedVoucher, setSelectedVoucher] = useState(null);

  useEffect(() => {
    const fetchVouchers = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_URL}/api/user/vouchers`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (res.ok) {
          setVouchers(data);
        }
      } catch (err) {
        console.error('Failed to fetch vouchers', err);
      } finally {
        setLoading(false);
      }
    };

    fetchVouchers();
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', animation: 'fadeIn var(--transition-normal)' }}>
      <div>
        <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Voucher Saya</h1>
        <p>Tunjukkan voucher ini ke kasir untuk digunakan.</p>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
          <Loader2 className="spin" size={32} />
        </div>
      ) : vouchers.length === 0 ? (
        <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          <Ticket size={48} style={{ opacity: 0.5, marginBottom: '1rem' }} />
          <p>Anda belum memiliki voucher. Tukarkan poin Anda di menu Promo!</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {vouchers.map(voucher => (
            <div 
              key={voucher.id} 
              onClick={() => setSelectedVoucher(voucher)}
              style={{
                display: 'flex',
                background: 'var(--surface-color)',
                borderRadius: '12px',
                boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
                border: '1px solid var(--glass-border)',
                overflow: 'hidden',
                cursor: 'pointer',
                opacity: voucher.status === 'used' ? 0.6 : 1,
                filter: voucher.status === 'used' ? 'grayscale(100%)' : 'none'
              }}
            >
              <div style={{ 
                width: '80px', 
                background: 'linear-gradient(135deg, var(--primary-color), var(--secondary-color))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white'
              }}>
                <Ticket size={32} />
              </div>
              <div style={{ flex: 1, padding: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <h3 style={{ margin: '0 0 0.25rem 0', fontSize: '1.1rem', fontWeight: 700 }}>{voucher.title}</h3>
                  <span className={`badge ${voucher.status === 'active' ? 'badge-success' : 'badge-danger'}`} style={{ fontSize: '0.65rem' }}>
                    {voucher.status === 'active' ? 'Bisa Dipakai' : 'Sudah Dipakai'}
                  </span>
                </div>
                <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{voucher.description}</p>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                  Ditukar pada: {new Date(voucher.created_at).toLocaleDateString('id-ID')}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedVoucher && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
          zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '1rem', animation: 'fadeIn 0.2s ease'
        }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '400px', padding: '2.5rem 2rem', position: 'relative', textAlign: 'center' }}>
            <button 
              onClick={() => setSelectedVoucher(null)}
              style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '1.5rem', color: 'var(--text-muted)' }}
            >
              &times;
            </button>
            <Ticket size={48} style={{ color: 'var(--primary-color)', marginBottom: '1rem' }} />
            <h2 style={{ marginBottom: '0.5rem' }}>{selectedVoucher.title}</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
              {selectedVoucher.description}
            </p>
            
            <div style={{ 
              background: 'white', 
              padding: '1.5rem', 
              borderRadius: '8px',
              border: '2px dashed var(--glass-border)',
              display: 'inline-block',
              marginBottom: '1.5rem'
            }}>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0 0 0.5rem 0' }}>KODE VOUCHER</p>
              <h1 style={{ margin: 0, letterSpacing: '2px', color: 'var(--text-main)' }}>VCH-{selectedVoucher.id.toString().padStart(4, '0')}</h1>
            </div>

            {selectedVoucher.status === 'used' ? (
              <div style={{ background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', padding: '0.75rem', borderRadius: '8px', fontWeight: 600 }}>
                Voucher ini sudah digunakan.
              </div>
            ) : (
              <p style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--warning)', margin: 0 }}>
                Tunjukkan layar ini ke kasir untuk menggunakan voucher.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
