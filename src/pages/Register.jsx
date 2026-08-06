import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Phone, Lock, User, ArrowRight, Star, Coffee, Gift, AlertCircle, CheckCircle2 } from 'lucide-react';
import API_URL from '../utils/api';

export default function Register() {
  const [name, setName] = useState('');
  const [waNumber, setWaNumber] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!name.trim() || !waNumber.trim() || !password.trim()) {
      setError('Semua kolom wajib diisi');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wa_number: waNumber, name, password })
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Gagal mendaftar');
        setLoading(false);
        return;
      }

      setSuccess('Pendaftaran berhasil! Mengalihkan ke halaman login...');
      setTimeout(() => {
        navigate('/login');
      }, 2000);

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
          <h1 className="auth-hero-title">Gabung Sekarang!</h1>
          <p className="auth-hero-subtitle">Jadilah bagian dari member kami dan mulailah perjalanan Anda menikmati kemudahan dalam memesan serta kumpulkan poin reward.</p>
          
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
            <h2>Daftar Akun Baru</h2>
            <p>Lengkapi formulir di bawah ini untuk membuat akun Anda.</p>
          </div>

          <form onSubmit={handleRegister} className="auth-form">
            <div className="input-group-modern">
              <label>Nama Lengkap</label>
              <div className="input-wrapper">
                <User className="input-icon" size={20} />
                <input 
                  type="text" 
                  placeholder="Contoh: Budi Santoso" 
                  value={name}
                  onChange={(e) => { setName(e.target.value); setError(''); }}
                  className="input-field-modern"
                />
              </div>
            </div>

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
                  placeholder="Buat password..." 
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

            {success && (
              <div className="auth-success">
                <CheckCircle2 size={18} />
                <span>{success}</span>
              </div>
            )}
            
            <button type="submit" className="btn-modern btn-primary-modern" disabled={loading || success}>
              {loading ? 'Mendaftar...' : (
                <>Daftar Sekarang <ArrowRight size={20} /></>
              )}
            </button>
          </form>

          <div className="auth-footer">
            <p>Sudah punya akun? <a href="/login" onClick={(e) => { e.preventDefault(); navigate('/login'); }}>Masuk di sini</a></p>
          </div>
        </div>
      </div>
    </div>
  );
}
