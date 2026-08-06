import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, ArrowRight, AlertCircle } from 'lucide-react';
import API_URL from '../../utils/api';

export default function AdminLogin({ setAuth }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!password.trim()) {
      setError('Password tidak boleh kosong');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${API_URL}/api/auth/admin-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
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
      navigate('/admin');
    } catch (err) {
      setError('Koneksi ke server gagal. Pastikan server aktif.');
      setLoading(false);
    }
  };

  return (
    <div className="auth-container" style={{ justifyContent: 'center' }}>
      <div className="auth-right" style={{ width: '100%', maxWidth: '500px', margin: '0 auto' }}>
        <div className="auth-form-wrapper glass-panel">
          <div className="auth-header">
            <h2>Admin Login</h2>
            <p>Masukkan kata sandi admin untuk mengakses dasbor.</p>
          </div>

          <form onSubmit={handleLogin} className="auth-form">
            <div className="input-group-modern">
              <label>Password Admin</label>
              <div className="input-wrapper">
                <Lock className="input-icon" size={20} />
                <input 
                  type="password" 
                  placeholder="Masukkan password admin" 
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
                <>Akses Dasbor <ArrowRight size={20} /></>
              )}
            </button>
          </form>
          
          <div className="auth-footer">
            <p>Bukan admin? <a href="/login" onClick={(e) => { e.preventDefault(); navigate('/login'); }}>Kembali ke Login Member</a></p>
          </div>
        </div>
      </div>
    </div>
  );
}
