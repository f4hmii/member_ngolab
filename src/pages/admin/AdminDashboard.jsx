import { useState, useEffect } from 'react';
import { Users, Utensils, Gift, Loader2, Image as ImageIcon, Settings, X } from 'lucide-react';
import API_URL from '../../utils/api';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // States untuk Pembersihan Berkala
  const [isCleaning, setIsCleaning] = useState(false);
  const [showCleanupModal, setShowCleanupModal] = useState(false);
  const [cleanupPassword, setCleanupPassword] = useState('');
  const [cleanupError, setCleanupError] = useState('');

  const handleCleanup = () => {
    setShowCleanupModal(true);
  };

  const handleCleanupSubmit = async (e) => {
    e.preventDefault();
    if (!cleanupPassword.trim()) {
      setCleanupError('Kata sandi harus diisi.');
      return;
    }
    
    setIsCleaning(true);
    setCleanupError('');
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/admin/maintenance/cleanup`, {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ password: cleanupPassword })
      });
      const result = await response.json();
      if (response.ok) {
        alert(`Pembersihan Berhasil!\n\n- ${result.deletedCount} file bukti transfer dihapus.\n- Anda menghemat ${result.spaceSavedMb} MB ruang penyimpanan.`);
        setShowCleanupModal(false);
        setCleanupPassword('');
      } else {
        setCleanupError(result.error || 'Terjadi kesalahan');
      }
    } catch (err) {
      setCleanupError('Koneksi gagal atau terjadi kesalahan server.');
    } finally {
      setIsCleaning(false);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_URL}/api/admin/dashboard`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const result = await response.json();
        if (response.ok) {
          setData(result);
        }
      } catch (err) {
        console.error('Failed to fetch dashboard data', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}><Loader2 className="spin" size={32} /></div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', animation: 'fadeIn var(--transition-normal)' }}>
      <div>
        <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Dashboard Admin</h1>
        <p>Ringkasan aktivitas hari ini.</p>
      </div>

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem' }}>
        <StatCard title="Total Member" value={data?.totalMember || 0} icon={<Users size={24} />} color="var(--primary-color)" />
        <StatCard title="Pesanan Esok (Sarapan)" value={data?.ordersBreakfast || 0} icon={<Utensils size={24} />} color="var(--success)" />
        <StatCard title="Pesanan Esok (Makan Siang)" value={data?.ordersLunch || 0} icon={<Utensils size={24} />} color="var(--warning)" />
        <StatCard title="Promo Aktif" value={data?.activePromos || 0} icon={<Gift size={24} />} color="var(--secondary-color)" />
      </div>

      {/* Quick Menu Overview */}
      <div className="glass-panel">
        <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>Menu Tersedia Esok Hari</h3>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
          <div>
            <h4 style={{ marginBottom: '1rem', color: 'var(--text-muted)' }}>Sarapan</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {data?.menus?.breakfast?.length > 0 ? data.menus.breakfast.map(m => (
                <div key={m.id} style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  <div style={{ 
                    width: '60px', 
                    height: '60px', 
                    borderRadius: '8px', 
                    overflow: 'hidden', 
                    flexShrink: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: m.image_url ? 'transparent' : 'rgba(0,0,0,0.03)',
                    border: m.image_url ? 'none' : '1px dashed var(--surface-border)'
                  }}>
                    {m.image_url ? (
                      <img src={`${API_URL}${m.image_url}`} alt={m.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <ImageIcon size={22} color="var(--text-muted)" style={{ opacity: 0.6 }} />
                    )}
                  </div>
                  <div>
                    <h5 style={{ margin: '0 0 0.25rem 0' }}>{m.name}</h5>
                    <span className="badge badge-primary">Rp. {m.price.toLocaleString('id-ID')}</span>
                  </div>
                </div>
              )) : <span style={{ color: 'var(--text-muted)' }}>Belum ada menu sarapan aktif.</span>}
            </div>
          </div>
          <div>
            <h4 style={{ marginBottom: '1rem', color: 'var(--text-muted)' }}>Makan Siang</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {data?.menus?.lunch?.length > 0 ? data.menus.lunch.map(m => (
                <div key={m.id} style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  <div style={{ 
                    width: '60px', 
                    height: '60px', 
                    borderRadius: '8px', 
                    overflow: 'hidden', 
                    flexShrink: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: m.image_url ? 'transparent' : 'rgba(0,0,0,0.03)',
                    border: m.image_url ? 'none' : '1px dashed var(--surface-border)'
                  }}>
                    {m.image_url ? (
                      <img src={`${API_URL}${m.image_url}`} alt={m.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <ImageIcon size={22} color="var(--text-muted)" style={{ opacity: 0.6 }} />
                    )}
                  </div>
                  <div>
                    <h5 style={{ margin: '0 0 0.25rem 0' }}>{m.name}</h5>
                    <span className="badge badge-primary">Rp. {m.price.toLocaleString('id-ID')}</span>
                  </div>
                </div>
              )) : <span style={{ color: 'var(--text-muted)' }}>Belum ada menu makan siang aktif.</span>}
            </div>
          </div>
        </div>
      </div>

      {/* Pemeliharaan Sistem */}
      <div className="glass-panel">
        <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Settings size={20} color="var(--primary-color)" /> Pemeliharaan Sistem
        </h3>
        <p style={{ fontSize: '0.875rem', margin: '0 0 1.25rem 0', color: 'var(--text-muted)' }}>
          Bersihkan file bukti transfer dari transaksi lama (yang sudah berumur lebih dari 3 bulan) untuk membebaskan ruang penyimpanan hosting Anda. Riwayat data transaksi di database akan tetap dipertahankan.
        </p>
        <button 
          onClick={handleCleanup}
          disabled={isCleaning}
          className="btn btn-secondary" 
          style={{ borderColor: 'var(--primary-color)', color: 'var(--primary-color)' }}
        >
          {isCleaning ? 'Membersihkan...' : 'Bersihkan Bukti Transfer Lama (> 3 Bulan)'}
        </button>
      </div>

      {/* Modal Konfirmasi Pembersihan */}
      {showCleanupModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)',
          zIndex: 9999,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '1rem',
          animation: 'fadeIn 0.2s ease'
        }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '400px', padding: '2rem', position: 'relative' }}>
            <button 
              onClick={() => {
                setShowCleanupModal(false);
                setCleanupPassword('');
                setCleanupError('');
              }}
              style={{
                position: 'absolute', top: '1.5rem', right: '1.5rem',
                background: 'transparent', border: 'none', color: 'var(--text-muted)',
                cursor: 'pointer'
              }}
            >
              <X size={24} />
            </button>
            
            <h2 style={{ marginTop: 0, marginBottom: '1rem', fontSize: '1.5rem' }}>Konfirmasi Sandi</h2>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
              Masukkan kata sandi admin Anda untuk mengonfirmasi pembersihan bukti transfer lama ({'>'} 3 Bulan). Tindakan ini tidak dapat dibatalkan.
            </p>
            
            <form onSubmit={handleCleanupSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label style={{ fontSize: '0.875rem', fontWeight: 600 }}>Kata Sandi Admin</label>
                <input 
                  required
                  type="password" 
                  value={cleanupPassword} 
                  onChange={(e) => {
                    setCleanupPassword(e.target.value);
                    setCleanupError('');
                  }}
                  placeholder="Masukkan sandi Anda"
                  style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--surface-border)', background: 'var(--bg-color)', color: 'var(--text-main)', outline: 'none' }}
                />
              </div>

              {cleanupError && (
                <div style={{ color: 'var(--danger)', background: 'rgba(239, 68, 68, 0.1)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-sm)', fontSize: '0.875rem', fontWeight: 500 }}>
                  {cleanupError}
                </div>
              )}

              <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
                <button 
                  type="button" 
                  onClick={() => {
                    setShowCleanupModal(false);
                    setCleanupPassword('');
                    setCleanupError('');
                  }} 
                  className="btn btn-secondary" 
                  style={{ flex: 1 }} 
                  disabled={isCleaning}
                >
                  Batal
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary" 
                  style={{ flex: 1 }} 
                  disabled={isCleaning}
                >
                  {isCleaning ? 'Memproses...' : 'Konfirmasi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ title, value, icon, color }) {
  return (
    <div className="glass-panel" style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', padding: '1.5rem' }}>
      <div style={{
        width: '64px', height: '64px',
        borderRadius: 'var(--radius-full)',
        background: `color-mix(in srgb, ${color} 15%, transparent)`,
        color: color,
        display: 'flex', alignItems: 'center', justifyContent: 'center'
      }}>
        {icon}
      </div>
      <div>
        <p style={{ margin: '0 0 0.25rem 0', fontSize: '0.875rem', color: 'var(--text-muted)' }}>{title}</p>
        <h3 style={{ margin: 0, fontSize: '1.75rem' }}>{value}</h3>
      </div>
    </div>
  );
}
