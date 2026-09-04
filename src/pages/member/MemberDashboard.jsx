import { useState, useEffect } from 'react';
import { ChevronRight, User, Settings, LogOut, Clock, CheckCircle, XCircle, CreditCard, ArrowRight, Coins } from 'lucide-react';
import { Link } from 'react-router-dom';
import API_URL from '../../utils/api';

export default function MemberDashboard({ user, logout }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const [points, setPoints] = useState(user?.points || 0);
  const [hasNewMenu, setHasNewMenu] = useState(false);
  const [previewMenus, setPreviewMenus] = useState([]);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_URL}/api/orders`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        // Cukup ambil 3 pesanan terbaru
        setRecentOrders(data.slice(0, 3));

        // Cek ketersediaan menu baru yang belum dipesan
        const menusRes = await fetch(`${API_URL}/api/menus`);
        if (menusRes.ok) {
          const menusData = await menusRes.json();
          const activeBreakfast = menusData.filter(m => m.category === 'breakfast' || m.category === 'sarapan');
          const activeLunch = menusData.filter(m => m.category === 'lunch' || m.category === 'makan_siang');

          if (activeBreakfast.length > 0 || activeLunch.length > 0) {
            const getTomorrowDateString = () => {
              const tomorrow = new Date();
              tomorrow.setDate(tomorrow.getDate() + 1);
              const year = tomorrow.getFullYear();
              const month = String(tomorrow.getMonth() + 1).padStart(2, '0');
              const day = String(tomorrow.getDate()).padStart(2, '0');
              return `${year}-${month}-${day}`;
            };

            const dailyMenu = [...activeBreakfast, ...activeLunch].find(m => m.date && !m.is_everyday);
            const defaultDate = dailyMenu ? dailyMenu.date.split('T')[0] : getTomorrowDateString();

            const hasUnorderedBreakfast = activeBreakfast.some(menu => {
              const menuDate = menu.is_everyday ? defaultDate : (menu.date ? menu.date.split('T')[0] : defaultDate);
              const hasOrdered = data.some(o => o.date.split('T')[0] === menuDate && (o.category === 'breakfast' || o.category === 'sarapan') && o.status !== 'cancelled' && o.status !== 'rejected');
              return !hasOrdered;
            });

            const hasUnorderedLunch = activeLunch.some(menu => {
              const menuDate = menu.is_everyday ? defaultDate : (menu.date ? menu.date.split('T')[0] : defaultDate);
              const hasOrdered = data.some(o => o.date.split('T')[0] === menuDate && (o.category === 'lunch' || o.category === 'makan_siang') && o.status !== 'cancelled' && o.status !== 'rejected');
              return !hasOrdered;
            });

            if (hasUnorderedBreakfast || hasUnorderedLunch) {
              setHasNewMenu(true);
            }

            // Ambil preview menu harian (tidak selalu ready) maks 4 menu
            const dailyMenus = menusData.filter(m => !m.is_everyday && (m.is_active === 1 || m.is_active === true));
            setPreviewMenus(dailyMenus.slice(0, 4));
          }
        }
      } catch (err) {
        console.error('Gagal mengambil riwayat pesanan', err);
      } finally {
        setLoading(false);
      }
    };

    const fetchLatestUser = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_URL}/api/users/me`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (data && data.points !== undefined) {
          setPoints(data.points);
        }
      } catch (err) {
        console.error('Gagal mengambil data user', err);
      }
    };

    fetchHistory();
    fetchLatestUser();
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
      {/* Header Profile Section */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative' }}>
        <div>
          <p style={{ margin: 0, fontSize: '0.875rem' }}>Halo!!</p>
          <h1 style={{ fontSize: '1.5rem', margin: 0 }}>{user?.name || 'Member'}</h1>
        </div>
        <div 
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          style={{
            background: 'var(--primary-color)',
            color: 'white',
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 'bold',
            fontSize: '1.25rem',
            cursor: 'pointer',
            userSelect: 'none'
          }}
        >
          {user?.name?.charAt(0)?.toUpperCase() || 'M'}
        </div>

        {/* Dropdown Menu */}
        {isMenuOpen && (
          <div style={{
            position: 'absolute',
            top: '50px',
            right: 0,
            background: 'var(--glass-bg)',
            backdropFilter: 'var(--glass-blur)',
            border: 'var(--glass-border)',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--glass-shadow)',
            padding: '0.5rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.25rem',
            zIndex: 100,
            minWidth: '200px'
          }}>
            <Link 
              to="/member/profile"
              style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem 1rem', background: 'transparent', border: 'none', textAlign: 'left', cursor: 'pointer', borderRadius: 'var(--radius-sm)', color: 'var(--text-main)', fontSize: '0.875rem', fontWeight: 500, textDecoration: 'none' }}
            >
              <User size={18} /> Profil
            </Link>
            <Link 
              to="/member/settings"
              style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem 1rem', background: 'transparent', border: 'none', textAlign: 'left', cursor: 'pointer', borderRadius: 'var(--radius-sm)', color: 'var(--text-main)', fontSize: '0.875rem', fontWeight: 500, textDecoration: 'none' }}
            >
              <Settings size={18} /> Pengaturan
            </Link>
            <div style={{ height: '1px', background: 'var(--glass-border)', margin: '0.25rem 0' }} />
            <button 
              style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem 1rem', background: 'transparent', border: 'none', textAlign: 'left', cursor: 'pointer', borderRadius: 'var(--radius-sm)', color: 'var(--danger)', fontSize: '0.875rem', fontWeight: 500 }}
              onClick={() => {
                setIsMenuOpen(false);
                if (logout) logout();
              }}
            >
              <LogOut size={18} /> Keluar
            </button>
          </div>
        )}
      </div>

      {/* Points Card */}
      <div className="glass-panel" style={{ 
        background: 'linear-gradient(135deg, var(--primary-color), var(--primary-hover))',
        color: 'white',
        border: 'none',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Decorative circle */}
        <div style={{
          position: 'absolute',
          top: '-20px',
          right: '-20px',
          width: '100px',
          height: '100px',
          background: 'rgba(255,255,255,0.1)',
          borderRadius: '50%'
        }}></div>

        <p style={{ color: 'rgba(255,255,255,0.8)', margin: 0, fontSize: '0.875rem', fontWeight: 500 }}>Total Poin Ngolab</p>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: '0.25rem 0 1rem 0' }}>
          <h2 style={{ color: 'white', fontSize: '2.5rem', margin: 0 }}>{points}</h2>
          <Coins size={36} color="#FCD34D" style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))' }} />
        </div>
        
        <Link to="/member/promos" style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          color: 'white',
          textDecoration: 'none',
          fontSize: '0.875rem',
          fontWeight: 600,
          background: 'rgba(255,255,255,0.2)',
          padding: '0.5rem 1rem',
          borderRadius: 'var(--radius-full)'
        }}>
          Tukarkan Poin <ChevronRight size={16} />
        </Link>
      </div>

      {/* Quick Action - Order Now */}
      <div className="glass-panel" style={{ position: 'relative', padding: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {hasNewMenu && (
          <span style={{
            position: 'absolute',
            top: '-8px',
            right: '12px',
            background: 'linear-gradient(to bottom, var(--danger), rgba(239, 68, 68, 0.2))',
            color: 'white',
            fontSize: '0.6rem',
            fontWeight: 'bold',
            padding: '0.15rem 0.4rem',
            borderRadius: '8px 8px 8px 2px',
            border: '2px solid var(--bg-color)'
          }}>
            Baru
          </span>
        )}
        <div>
          <h3 style={{ fontSize: '1.125rem', marginBottom: '0.25rem' }}>Pesan Makanan Esok</h3>
          <p style={{ fontSize: '0.875rem', margin: 0 }}>Pilih 1 Sarapan & 1 Makan Siang</p>
        </div>
        <Link to="/member/preorder" className="btn btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}>
          Pesan
        </Link>
      </div>

      {/* Pratinjau Menu Harian (Grid 2x2) */}
      {previewMenus.length > 0 && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1.125rem', margin: 0 }}>Menu Pilihan Esok Hari</h3>
            <Link to="/member/preorder" style={{ fontSize: '0.875rem', color: 'var(--primary-color)', textDecoration: 'none', fontWeight: 600 }}>Lihat Semua</Link>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem', width: '100%', boxSizing: 'border-box' }}>
            {previewMenus.map(menu => (
              <div key={menu.id} className="glass-panel" style={{ minWidth: 0, padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', alignItems: 'flex-start', textAlign: 'left', boxSizing: 'border-box' }}>
                <div style={{ 
                  width: '100%', 
                  height: '100px', 
                  borderRadius: 'var(--radius-sm)', 
                  overflow: 'hidden',
                  background: menu.image_url ? 'transparent' : 'rgba(0,0,0,0.03)',
                  border: menu.image_url ? 'none' : '1px dashed var(--surface-border)',
                  position: 'relative'
                }}>
                  {menu.image_url ? (
                    <img src={`${API_URL}${menu.image_url}`} alt={menu.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>No Image</span>
                    </div>
                  )}

                  {/* Badge Kategori Overlay */}
                  <span style={{
                    position: 'absolute',
                    top: '6px',
                    left: '6px',
                    fontSize: '0.65rem',
                    fontWeight: 700,
                    textTransform: 'capitalize',
                    padding: '0.2rem 0.5rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'rgba(0, 0, 0, 0.65)',
                    backdropFilter: 'blur(4px)',
                    color: 'white',
                    zIndex: 1,
                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                  }}>
                    {menu.category === 'breakfast' || menu.category === 'sarapan' ? 'Sarapan' : 'Makan Siang'}
                  </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem', width: '100%', minWidth: 0 }}>
                  <h4 style={{ 
                    margin: 0, 
                    fontSize: '0.85rem', 
                    fontWeight: 600,
                    lineHeight: '1.3',
                    height: '2.6em',
                    overflow: 'hidden',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    textOverflow: 'ellipsis',
                    wordBreak: 'break-word'
                  }} title={menu.name}>
                    {menu.name}
                  </h4>
                  <span style={{ fontSize: '0.75rem', color: 'var(--primary-color)', fontWeight: 600, alignSelf: 'flex-end' }}>
                    Rp {menu.price.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Orders Section (Replacing Promo) */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ fontSize: '1.125rem', margin: 0 }}>Riwayat Pesanan Terbaru</h3>
          <Link to="/member/history" style={{ fontSize: '0.875rem', color: 'var(--primary-color)', textDecoration: 'none', fontWeight: 600 }}>Lihat Semua</Link>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>Memuat pesanan...</div>
        ) : recentOrders.length === 0 ? (
          <div className="glass-panel" style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-muted)' }}>
            Belum ada pesanan terbaru.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {recentOrders.map(order => (
              <div key={order.id} className="glass-panel" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--surface-border)', paddingBottom: '0.5rem' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                    {new Date(order.date).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' })}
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
                      Silakan unggah bukti bayar (jika transfer/QRIS) agar segera diverifikasi.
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
            
            <Link to="/member/history" className="btn btn-secondary" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
              Lihat Seluruh Riwayat <ArrowRight size={16} />
            </Link>
          </div>
        )}
      </div>

    </div>
  );
}
