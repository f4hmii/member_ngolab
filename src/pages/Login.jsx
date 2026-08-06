import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Phone, Lock, ArrowRight, Star, Coffee, Gift, AlertCircle } from 'lucide-react';
import API_URL from '../utils/api';

export default function Login({ setAuth }) {
  const [waNumber, setWaNumber] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!waNumber.trim() || !password.trim()) {
      setError('Nomor WA dan Password tidak boleh kosong');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wa_number: waNumber, password })
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Gagal login');
        setLoading(false);
        return;
      }

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));

      setAuth(data.user);
      
      if (data.user.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/member');
      }
    } catch (err) {
      setError('Koneksi ke server gagal. Pastikan server aktif.');
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-left">
        <div className="auth-left-decoration"></div>
        <div className="auth-left-decoration-2"></div>
        <div className="auth-left-content">
          <img src="/images/logo/logo.png" alt="Ngolab Logo" className="auth-logo-large" />
          <h1 className="auth-hero-title">Selamat Datang di Ngolab</h1>
          <p className="auth-hero-subtitle">Platform manajemen member eksklusif. Dapatkan poin untuk setiap transaksi dan nikmati berbagai keuntungan menarik lainnya.</p>
          
          <div className="auth-feature-list">
             <div className="auth-feature-item">
               <div className="auth-feature-icon"><Star size={24} color="var(--warning)" fill="var(--warning)" /></div>
               <span>Kumpulkan Poin Reward</span>
             </div>
             <div className="auth-feature-item">
               <div className="auth-feature-icon"><Coffee size={24} color="#6366f1" /></div>
               <span>Pesan Menu Lebih Mudah</span>
             </div>
             <div className="auth-feature-item">
               <div className="auth-feature-icon"><Gift size={24} color="var(--secondary-color)" /></div>
               <span>Promo Spesial Member</span>
             </div>
          </div>
        </div>
      </div>
      
      <div className="auth-right">
        <div className="auth-form-wrapper glass-panel">
          <div className="auth-mobile-logo">
            <img src="/images/logo/logo.png" alt="Ngolab Logo" />
          </div>
          <div className="auth-header">
            <h2>Masuk ke Akun</h2>
            <p>Silakan masukkan detail login Anda untuk melanjutkan.</p>
          </div>

          <form onSubmit={handleLogin} className="auth-form">
            <div className="input-group-modern">
              <label>Nomor WhatsApp</label>
              <div className="input-wrapper">
                <Phone className="input-icon" size={20} />
                <input 
                  type="text" 
                  placeholder="Contoh: 081234567890" 
                  value={waNumber}
                  onChange={(e) => { setWaNumber(e.target.value); setError(''); }}
                  className="input-field-modern"
                />
              </div>
            </div>
            
            <div className="input-group-modern">
              <label>Password</label>
              <div className="input-wrapper">
                <Lock className="input-icon" size={20} />
                <input 
                  type="password" 
                  placeholder="Masukkan password Anda" 
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(''); }}
                  className="input-field-modern"
                />
              </div>
            </div>

            {error && (
              <div className="auth-error">
                <AlertCircle size={18} />
                <span>{error}</span>
              </div>
            )}
            
            <button type="submit" className="btn-modern btn-primary-modern" disabled={loading}>
              {loading ? 'Memeriksa...' : (
                <>Masuk <ArrowRight size={20} /></>
              )}
            </button>
          </form>

          <div className="auth-footer">
            <p>Belum punya akun? <a href="/register" onClick={(e) => { e.preventDefault(); navigate('/register'); }}>Daftar Sekarang</a></p>
          </div>
        </div>
      </div>
    </div>
  );
}
