import { useState, useEffect } from 'react';
import { Gift, Loader2, Coins } from 'lucide-react';
import API_URL from '../../utils/api';

export default function Promos() {
  const [promos, setPromos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userPoints, setUserPoints] = useState(0);

  const fetchPromos = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/api/promos`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setPromos(data);
      }
    } catch (err) {
      console.error('Failed to fetch promos', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const fetchUserPoints = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_URL}/api/users/me`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (res.ok) {
          setUserPoints(data.points);
        }
      } catch (err) {}
    };

    fetchPromos();
    fetchUserPoints();
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', animation: 'fadeIn var(--transition-normal)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ flex: '1 1 min-content' }}>
          <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Promo & Hadiah</h1>
          <p style={{ margin: 0 }}>Tukarkan poin Anda dengan promo menarik di bawah ini.</p>
        </div>
        <div style={{
          display: 'flex', alignItems: 'center', gap: '0.5rem',
          background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.1), rgba(245, 158, 11, 0.2))',
          color: 'var(--warning)',
          padding: '0.75rem 1.25rem',
          borderRadius: 'var(--radius-full)',
          fontWeight: 700,
          border: '1px solid rgba(245, 158, 11, 0.3)',
          boxShadow: '0 4px 12px rgba(245, 158, 11, 0.15)',
          whiteSpace: 'nowrap',
          flexShrink: 0
        }}>
          <Coins size={20} />
          <span style={{ fontSize: '1.1rem' }}>{userPoints} Pts</span>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
          <Loader2 className="spin" size={32} />
        </div>
      ) : promos.length === 0 ? (
        <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          <Gift size={48} style={{ opacity: 0.5, marginBottom: '1rem' }} />
          <p>Belum ada promo yang tersedia saat ini. Kumpulkan terus poin Anda!</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {promos.map(promo => {
            const isLimitReached = promo.monthly_limit_per_user > 0 && promo.user_redeem_count >= promo.monthly_limit_per_user;
            
            return (
            <div key={promo.id} style={{
              display: 'flex',
              position: 'relative',
              background: 'var(--surface-color)',
              borderRadius: '12px',
              boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
              border: '1px solid var(--glass-border)',
              overflow: 'hidden',
              animation: 'slideUp var(--transition-normal)',
              opacity: isLimitReached ? 0.6 : 1,
              filter: isLimitReached ? 'grayscale(0.5)' : 'none'
            }}>
              {/* Bagian Kiri Karcis (Info) */}
              <div style={{ flex: 1, padding: '1.25rem', position: 'relative' }}>
                <h3 style={{ margin: '0 0 0.25rem 0', fontSize: '1.1rem', fontWeight: 700 }}>{promo.title}</h3>
                <p style={{ margin: '0 0 0.75rem 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{promo.description}</p>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <span className="badge badge-warning" style={{ fontSize: '0.75rem', fontWeight: 600 }}>{promo.points_required} Pts</span>
                  {promo.monthly_limit_per_user > 0 && (
                    <span style={{ fontSize: '0.65rem', background: 'rgba(245, 158, 11, 0.1)', color: 'var(--warning)', padding: '0.15rem 0.4rem', borderRadius: '4px', fontWeight: 600 }}>
                      Max {promo.monthly_limit_per_user}/bln
                    </span>
                  )}
                </div>
              </div>

              {/* Garis Sobekan Karcis (Perforated line) */}
              <div style={{ position: 'relative', width: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {/* Garis putus-putus */}
                <div style={{ position: 'absolute', left: '11px', top: '15px', bottom: '15px', width: '2px', borderLeft: '2px dashed var(--glass-border)' }}></div>
                
                {/* Lubang atas */}
                <div style={{ 
                  position: 'absolute', top: '-12px', left: '0', 
                  width: '24px', height: '24px', 
                  backgroundColor: 'var(--bg-color)', 
                  borderRadius: '50%', 
                  border: '1px solid var(--glass-border)',
                  borderTopColor: 'transparent', borderLeftColor: 'transparent', borderRightColor: 'transparent'
                }}></div>
                
                {/* Lubang bawah */}
                <div style={{ 
                  position: 'absolute', bottom: '-12px', left: '0', 
                  width: '24px', height: '24px', 
                  backgroundColor: 'var(--bg-color)', 
                  borderRadius: '50%', 
                  border: '1px solid var(--glass-border)',
                  borderBottomColor: 'transparent', borderLeftColor: 'transparent', borderRightColor: 'transparent'
                }}></div>
              </div>

              {/* Bagian Kanan Karcis (Sobekan / Aksi) */}
              <div 
                onClick={async () => {
                  if (isLimitReached) return;
                  if (userPoints < promo.points_required) {
                    return alert('Poin Anda tidak cukup untuk menukarkan voucher ini.');
                  }
                  if (!window.confirm(`Tukar ${promo.points_required} Pts untuk "${promo.title}"?`)) return;
                  
                  try {
                    const token = localStorage.getItem('token');
                    const res = await fetch(`${API_URL}/api/promos/${promo.id}/redeem`, {
                      method: 'POST',
                      headers: { 'Authorization': `Bearer ${token}` }
                    });
                    const data = await res.json();
                    
                    if (res.ok) {
                      setUserPoints(data.newPoints);
                      alert('Berhasil ditukar! Silakan cek menu Voucher Anda.');
                      // Refresh promos to update user_redeem_count
                      fetchPromos();
                    } else {
                      alert(data.error || 'Gagal menukarkan voucher');
                    }
                  } catch (err) {
                    alert('Koneksi gagal');
                  }
                }}
                style={{ 
                  width: '100px', 
                  background: isLimitReached ? 'var(--surface-border)' : 'linear-gradient(135deg, rgba(var(--primary-color-rgb), 0.1), rgba(var(--secondary-color-rgb), 0.05))', 
                  display: 'flex', 
                  flexDirection: 'column', 
                  justifyContent: 'center', 
                  alignItems: 'center',
                  padding: '1rem 0.5rem',
                  cursor: isLimitReached ? 'not-allowed' : 'pointer',
                  transition: 'var(--transition-fast)'
                }}
                onMouseOver={(e) => { if(!isLimitReached) e.currentTarget.style.background = 'rgba(var(--primary-color-rgb), 0.2)' }}
                onMouseOut={(e) => { if(!isLimitReached) e.currentTarget.style.background = 'linear-gradient(135deg, rgba(var(--primary-color-rgb), 0.1), rgba(var(--secondary-color-rgb), 0.05))' }}
              >
              <div style={{ 
                width: '40px', height: '40px', borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                marginBottom: '0.5rem', overflow: 'hidden',
                background: isLimitReached ? 'rgba(0,0,0,0.1)' : 'rgba(var(--primary-color-rgb), 0.1)'
              }}>
                <img src="/images/logo/logo.png" alt="Logo Ngolab" style={{ width: '100%', height: '100%', objectFit: 'contain', opacity: isLimitReached ? 0.5 : 1 }} />
              </div>
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: isLimitReached ? 'var(--text-muted)' : 'var(--primary-color)', textAlign: 'center', lineHeight: 1.2 }}>
                  {isLimitReached ? 'Limit Tercapai' : 'Tukar'}
                </span>
              </div>
            </div>
          )})}
        </div>
      )}
    </div>
  );
}
