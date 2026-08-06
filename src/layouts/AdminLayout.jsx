import { useState, useEffect } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { LayoutDashboard, UtensilsCrossed, Gift, Users, LogOut, ListOrdered, Wallet, Clock, ChevronLeft, Menu, Settings, X, Ticket } from 'lucide-react';
import API_URL from '../utils/api';

function LiveClock() {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];

  const dayName = days[time.getDay()];
  const date = time.getDate();
  const monthName = months[time.getMonth()];
  const year = time.getFullYear();
  const hours = time.getHours().toString().padStart(2, '0');
  const minutes = time.getMinutes().toString().padStart(2, '0');
  const seconds = time.getSeconds().toString().padStart(2, '0');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', color: 'var(--text-main)', marginTop: '0.25rem' }}>
      <span style={{ fontSize: '0.875rem', fontWeight: 600, whiteSpace: 'nowrap' }}>{dayName}, {date} {monthName} {year}</span>
      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.125rem' }}>
        <Clock size={12} /> {hours}:{minutes}:{seconds}
      </span>
    </div>
  );
}

export default function AdminLayout({ logout }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [newWaNumber, setNewWaNumber] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch current WA number when modal opens
  useEffect(() => {
    if (showSettingsModal) {
      fetch(`${API_URL}/api/users/me`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      })
      .then(res => res.json())
      .then(data => {
        if (data.wa_number) setNewWaNumber(data.wa_number);
      })
      .catch(console.error);
    }
  }, [showSettingsModal]);

  const handleUpdateSettings = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      
      // Update WA Number
      if (newWaNumber) {
        const resProfile = await fetch(`${API_URL}/api/users/me/profile`, {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ wa_number: newWaNumber })
        });
        if (!resProfile.ok) {
          const errData = await resProfile.json();
          alert(errData.error || 'Gagal mengubah Nomor WA');
          setIsSubmitting(false);
          return;
        }
      }

      // Update Password
      if (newPassword) {
        const resPass = await fetch(`${API_URL}/api/users/me/password`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ newPassword })
        });
        if (!resPass.ok) {
          const errData = await resPass.json();
          alert(errData.error || 'Gagal mengubah kata sandi');
          setIsSubmitting(false);
          return;
        }
      }
      
      alert('Pengaturan akun berhasil disimpan!');
      setNewPassword('');
      setShowSettingsModal(false);
    } catch (err) {
      alert('Koneksi ke server gagal');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="app-wrapper">
      {/* Sidebar for Admin */}
      <aside style={{
        width: isSidebarOpen ? '280px' : '88px',
        transition: 'width 0.3s ease',
        background: 'var(--glass-bg)',
        backdropFilter: 'var(--glass-blur)',
        borderRight: 'var(--glass-border)',
        padding: isSidebarOpen ? '1.5rem' : '1.5rem 1rem',
        display: 'flex',
        flexDirection: 'column',
        position: 'sticky',
        top: 0,
        height: '100vh',
        overflowX: 'hidden'
      }}>
        <div style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', justifyContent: isSidebarOpen ? 'space-between' : 'center' }}>
          {isSidebarOpen && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <img src="/images/logo/logo.png" alt="Ngolab Logo" style={{ height: '35px', objectFit: 'contain', alignSelf: 'flex-start' }} />
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--primary-color)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>Panel Admin</span>
            </div>
          )}
          <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="btn btn-secondary" style={{ padding: '0.5rem', border: 'none', background: 'transparent' }}>
            {isSidebarOpen ? <ChevronLeft size={24} /> : <Menu size={24} />}
          </button>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
          <SidebarItem to="/admin" icon={<LayoutDashboard size={20} />} label="Dashboard" end isSidebarOpen={isSidebarOpen} />
          <SidebarItem to="/admin/orders" icon={<ListOrdered size={20} />} label="Daftar Pesanan" isSidebarOpen={isSidebarOpen} />
          <SidebarItem to="/admin/payments" icon={<Wallet size={20} />} label="Verifikasi Pembayaran" isSidebarOpen={isSidebarOpen} />
          <SidebarItem to="/admin/menus" icon={<UtensilsCrossed size={20} />} label="Kelola Menu" isSidebarOpen={isSidebarOpen} />
          <SidebarItem to="/admin/promos" icon={<Gift size={20} />} label="Kelola Promo" isSidebarOpen={isSidebarOpen} />
          <SidebarItem to="/admin/vouchers" icon={<Ticket size={20} />} label="Verifikasi Voucher" isSidebarOpen={isSidebarOpen} />
          <SidebarItem to="/admin/members" icon={<Users size={20} />} label="Daftar Member" isSidebarOpen={isSidebarOpen} />
          
          {isSidebarOpen && (
            <div style={{ marginTop: 'auto', padding: '1rem', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--surface-border)', display: 'flex', justifyContent: 'center', textAlign: 'center' }}>
              <LiveClock />
            </div>
          )}
        </nav>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '1rem' }}>
          <button 
            onClick={() => setShowSettingsModal(true)}
            className="btn btn-secondary" 
            style={{ width: '100%', display: 'flex', justifyContent: isSidebarOpen ? 'flex-start' : 'center', color: 'var(--text-main)', borderColor: 'transparent', padding: isSidebarOpen ? '0.75rem 1.5rem' : '0.75rem 0' }}
            title="Pengaturan Akun"
          >
            <Settings size={20} />
            {isSidebarOpen && <span>Pengaturan Akun</span>}
          </button>

          <button 
            onClick={logout}
            className="btn btn-secondary" 
            style={{ width: '100%', display: 'flex', justifyContent: isSidebarOpen ? 'flex-start' : 'center', color: 'var(--danger)', borderColor: 'transparent', padding: isSidebarOpen ? '0.75rem 1.5rem' : '0.75rem 0' }}
            title="Keluar"
          >
            <LogOut size={20} />
            {isSidebarOpen && <span>Keluar</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main style={{ flex: 1, padding: '2rem', overflowY: 'auto', background: 'var(--bg-color)' }}>
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
          <Outlet />
        </div>
      </main>
      {/* Modal Pengaturan Akun */}
      {showSettingsModal && (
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
              onClick={() => setShowSettingsModal(false)}
              style={{
                position: 'absolute', top: '1.5rem', right: '1.5rem',
                background: 'transparent', border: 'none', color: 'var(--text-muted)',
                cursor: 'pointer'
              }}
            >
              <X size={24} />
            </button>
            
            <h2 style={{ marginTop: 0, marginBottom: '1.5rem' }}>Pengaturan Akun</h2>
            
            <form onSubmit={handleUpdateSettings} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <label style={{ fontSize: '0.875rem', fontWeight: 600 }}>Ubah Nomor WA</label>
                <input 
                  required
                  type="text" 
                  value={newWaNumber} 
                  onChange={(e) => setNewWaNumber(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--surface-border)', background: 'var(--bg-color)', color: 'var(--text-main)' }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <label style={{ fontSize: '0.875rem', fontWeight: 600 }}>Ubah Kata Sandi (Kosongkan jika tidak diganti)</label>
                <input 
                  type="password" 
                  value={newPassword} 
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Masukkan sandi baru"
                  style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--surface-border)', background: 'var(--bg-color)', color: 'var(--text-main)' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
                <button type="button" onClick={() => setShowSettingsModal(false)} className="btn btn-secondary" style={{ flex: 1 }} disabled={isSubmitting}>Batal</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={isSubmitting}>
                  {isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function SidebarItem({ to, icon, label, end, isSidebarOpen }) {
  return (
    <NavLink 
      to={to} 
      end={end}
      title={label}
      style={({ isActive }) => ({
        display: 'flex',
        alignItems: 'center',
        justifyContent: isSidebarOpen ? 'flex-start' : 'center',
        gap: '0.75rem',
        padding: isSidebarOpen ? '0.875rem 1rem' : '0.875rem 0',
        borderRadius: 'var(--radius-sm)',
        color: isActive ? 'white' : 'var(--text-main)',
        background: isActive ? 'var(--primary-color)' : 'transparent',
        textDecoration: 'none',
        fontWeight: isActive ? '600' : '500',
        transition: 'all var(--transition-fast)',
        overflow: 'hidden',
        whiteSpace: 'nowrap'
      })}
    >
      <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center' }}>{icon}</div>
      {isSidebarOpen && <span style={{ opacity: isSidebarOpen ? 1 : 0, transition: 'opacity 0.2s ease' }}>{label}</span>}
    </NavLink>
  );
}
