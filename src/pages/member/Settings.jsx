import { useState } from 'react';
import { Bell, Lock, CircleHelp, Moon, X, Loader2 } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import API_URL from '../../utils/api';

export default function Settings() {
  const { isDarkMode, setIsDarkMode } = useOutletContext();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword !== confirmPassword) {
      return setError('Kata sandi baru dan konfirmasi tidak cocok.');
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/users/me/password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ newPassword })
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Gagal mengubah kata sandi');
      } else {
        setSuccess(data.message || 'Kata sandi berhasil diubah.');
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => setIsModalOpen(false), 2000);
      }
    } catch (err) {
      setError('Terjadi kesalahan jaringan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', animation: 'fadeIn var(--transition-normal)' }}>
      <div>
        <h1 style={{ fontSize: '1.5rem' }}>Pengaturan</h1>
        <p>Kelola preferensi akun dan aplikasi Anda.</p>
      </div>

      <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', padding: '1rem' }}>
        <h3 style={{ fontSize: '1rem', margin: '0 0 0.5rem 0', color: 'var(--text-muted)' }}>Akun</h3>
        
        <SettingItem icon={<Lock size={20} />} label="Ubah Kata Sandi" onClick={() => { setIsModalOpen(true); setError(''); setSuccess(''); }} />
        <SettingItem icon={<Bell size={20} />} label="Notifikasi" hasToggle={true} defaultChecked={true} />
      </div>

      <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', padding: '1rem' }}>
        <h3 style={{ fontSize: '1rem', margin: '0 0 0.5rem 0', color: 'var(--text-muted)' }}>Tampilan</h3>
        
        <SettingItem 
          icon={<Moon size={20} />} 
          label="Mode Gelap" 
          hasToggle={true} 
          checked={isDarkMode}
          onChange={(e) => setIsDarkMode(e.target.checked)}
        />
      </div>

      <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', padding: '1rem' }}>
        <h3 style={{ fontSize: '1rem', margin: '0 0 0.5rem 0', color: 'var(--text-muted)' }}>Bantuan & Dukungan</h3>
        
        <SettingItem icon={<CircleHelp size={20} />} label="Pusat Bantuan" />
        <SettingItem icon={<CircleHelp size={20} />} label="Syarat & Ketentuan" />
      </div>

      {isModalOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: '1rem'
        }}>
          <div className="glass-panel" style={{
            width: '100%', maxWidth: '400px', background: 'var(--surface-color)', padding: '2rem'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Ubah Kata Sandi</h2>
              <button onClick={() => setIsModalOpen(false)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={24} />
              </button>
            </div>

            {error && <div className="auth-error" style={{ marginBottom: '1rem' }}>{error}</div>}
            {success && <div className="auth-success" style={{ marginBottom: '1rem' }}>{success}</div>}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="input-group-modern">
                <label>Kata Sandi Baru</label>
                <input 
                  type="password" 
                  className="input-field-modern" 
                  style={{ paddingLeft: '1rem' }}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required 
                />
              </div>
              <div className="input-group-modern">
                <label>Konfirmasi Kata Sandi Baru</label>
                <input 
                  type="password" 
                  className="input-field-modern" 
                  style={{ paddingLeft: '1rem' }}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required 
                />
              </div>

              <button type="submit" className="btn btn-primary-modern" disabled={loading} style={{ marginTop: '0.5rem' }}>
                {loading ? <><Loader2 className="spin" size={20} /> Menyimpan...</> : 'Simpan Kata Sandi'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function SettingItem({ icon, label, hasToggle, checked, defaultChecked, onChange, onClick }) {
  return (
    <div 
      onClick={onClick}
      style={{ 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'space-between',
      padding: '0.75rem 0',
      borderBottom: '1px solid var(--glass-border)',
      cursor: onClick ? 'pointer' : 'default'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <div style={{ color: 'var(--primary-color)' }}>{icon}</div>
        <span style={{ fontWeight: 500 }}>{label}</span>
      </div>
      
      {hasToggle ? (
        <label style={{
          position: 'relative',
          display: 'inline-block',
          width: '44px',
          height: '24px'
        }}>
          <input 
            type="checkbox" 
            checked={checked !== undefined ? checked : undefined}
            defaultChecked={checked === undefined ? defaultChecked : undefined}
            onChange={onChange}
            style={{ opacity: 0, width: 0, height: 0 }} 
          />
          <span style={{
            position: 'absolute',
            cursor: 'pointer',
            top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: (checked !== undefined ? checked : defaultChecked) ? 'var(--primary-color)' : 'var(--text-muted)',
            transition: '.4s',
            borderRadius: '24px'
          }}>
            <span style={{
              position: 'absolute',
              content: '""',
              height: '16px',
              width: '16px',
              left: (checked !== undefined ? checked : defaultChecked) ? '24px' : '4px',
              bottom: '4px',
              backgroundColor: 'white',
              transition: '.4s',
              borderRadius: '50%'
            }}></span>
          </span>
        </label>
      ) : (
        <span style={{ color: 'var(--text-muted)' }}>›</span>
      )}
    </div>
  );
}
