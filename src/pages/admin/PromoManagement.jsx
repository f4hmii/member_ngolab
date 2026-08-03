import { useState, useEffect } from 'react';
import { Gift, Plus, Trash2, Loader2, Sparkles, Eye, EyeOff } from 'lucide-react';

export default function PromoManagement() {
  const [promos, setPromos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [newPromo, setNewPromo] = useState({ title: '', description: '', points_required: 100, monthly_limit_per_user: 0, discount: 0 });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setNewPromo(prev => ({ ...prev, [name]: value }));
  };

  const fetchPromos = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:3000/api/admin/promos', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        setPromos(data);
      }
    } catch (err) {
      console.error('Failed to fetch promos', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPromos();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newPromo.title || !newPromo.points_required) {
      return alert('Judul dan Poin dibutuhkan harus diisi');
    }

    setIsSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:3000/api/admin/promos', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(newPromo)
      });
      
      const data = await res.json();
      if (res.ok) {
        alert('Promo berhasil diterbitkan!');
        setPromos([{...newPromo, id: data.id, is_active: 1, created_at: new Date().toISOString()}, ...promos]);
        setNewPromo({ title: '', description: '', points_required: 100, monthly_limit_per_user: 0, discount: 0 });
        setIsModalOpen(false);
      } else {
        alert('Gagal menerbitkan promo');
      }
    } catch (err) {
      alert('Koneksi gagal');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Yakin ingin menghapus promo ini?')) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:3000/api/admin/promos/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (res.ok) {
        setPromos(prev => prev.filter(p => p.id !== id));
      } else {
        alert('Gagal menghapus promo');
      }
    } catch (err) {
      alert('Koneksi gagal');
    }
  };

  const handleToggleStatus = async (id, currentStatus) => {
    try {
      const token = localStorage.getItem('token');
      const newStatus = !currentStatus;
      const res = await fetch(`http://localhost:3000/api/admin/promos/${id}/status`, {
        method: 'PUT',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ is_active: newStatus })
      });
      
      if (res.ok) {
        setPromos(prev => prev.map(p => p.id === id ? { ...p, is_active: newStatus ? 1 : 0 } : p));
      } else {
        alert('Gagal mengubah status promo');
      }
    } catch (err) {
      alert('Koneksi gagal');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', animation: 'fadeIn var(--transition-normal)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Kelola Promo</h1>
          <p>Terbitkan promo menarik yang bisa ditukar dengan poin member.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsModalOpen(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Plus size={20} /> Tambah Promo
        </button>
      </div>

      {/* Table Layout */}
      <div className="glass-panel" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', tableLayout: 'fixed' }}>
            <colgroup>
              <col style={{ width: 'auto' }} />
              <col style={{ width: '90px' }} />
              <col style={{ width: '85px' }} />
              <col style={{ width: '120px' }} />
              <col style={{ width: '90px' }} />
              <col style={{ width: '110px' }} />
            </colgroup>
            <thead style={{ background: 'rgba(0,0,0,0.03)', borderBottom: '1px solid var(--surface-border)' }}>
              <tr>
                <th style={{ padding: '0.75rem 1rem', fontWeight: 600, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Promo</th>
                <th style={{ padding: '0.75rem 1rem', fontWeight: 600, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Poin</th>
                <th style={{ padding: '0.75rem 1rem', fontWeight: 600, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Limit/bln</th>
                <th style={{ padding: '0.75rem 1rem', fontWeight: 600, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Diskon</th>
                <th style={{ padding: '0.75rem 1rem', fontWeight: 600, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', width: '90px' }}>Status</th>
                <th style={{ padding: '0.75rem 1rem', fontWeight: 600, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="6" style={{ padding: '3rem', textAlign: 'center' }}><Loader2 className="spin" size={32} style={{ margin: '0 auto' }} /></td></tr>
              ) : promos.length === 0 ? (
                <tr><td colSpan="6" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                  <Gift size={40} style={{ opacity: 0.4, marginBottom: '0.5rem', display: 'block', margin: '0 auto 0.5rem' }} />
                  <p style={{ margin: 0 }}>Belum ada promo yang diterbitkan.</p>
                </td></tr>
              ) : (
                promos.map(promo => (
                  <tr key={promo.id} style={{ borderBottom: '1px solid var(--surface-border)', transition: 'background 0.15s' }}
                    onMouseOver={e => e.currentTarget.style.background = 'rgba(0,0,0,0.015)'}
                    onMouseOut={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <td style={{ padding: '0.75rem 1rem', maxWidth: '220px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div style={{ background: 'var(--primary-color)', color: 'white', width: '28px', height: '28px', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%' }}>
                          <Sparkles size={13} />
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{promo.title}</div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '180px' }}>{promo.description}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '0.75rem 1rem', textAlign: 'center' }}>
                      <span className="badge badge-warning" style={{ fontSize: '0.65rem', fontWeight: 700, whiteSpace: 'nowrap', display: 'inline-block' }}>{promo.points_required} Pts</span>
                    </td>
                    <td style={{ padding: '0.75rem 1rem', fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                      {promo.monthly_limit_per_user > 0 ? `${promo.monthly_limit_per_user}x` : '∞'}
                    </td>
                    <td style={{ padding: '0.75rem 1rem', fontSize: '0.8rem', color: promo.discount > 0 ? 'var(--success)' : 'var(--text-muted)', fontWeight: promo.discount > 0 ? 600 : 400 }}>
                      {promo.discount > 0 ? `Rp ${promo.discount.toLocaleString('id-ID')}` : '-'}
                    </td>
                    <td style={{ padding: '0.75rem 1rem', width: '100px' }}>
                      <span className={`badge ${promo.is_active ? 'badge-success' : 'badge-danger'}`} style={{ fontSize: '0.65rem', display: 'inline-block', textAlign: 'center', whiteSpace: 'nowrap', padding: '0.2rem 0.6rem' }}>
                        {promo.is_active ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td style={{ padding: '0.75rem 1rem' }}>
                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', justifyContent: 'flex-end' }}>
                        <label className="switch" title={promo.is_active ? 'Nonaktifkan' : 'Aktifkan'}>
                          <input type="checkbox" checked={promo.is_active === 1 || promo.is_active === true} onChange={() => handleToggleStatus(promo.id, promo.is_active)} />
                          <span className="slider"></span>
                        </label>
                        <button onClick={() => handleDelete(promo.id)} className="btn btn-secondary" style={{ padding: '0.3rem', color: 'var(--danger)', border: 'none', background: 'transparent' }} title="Hapus">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
          zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '1rem', animation: 'fadeIn 0.2s ease'
        }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '500px', padding: '2rem', position: 'relative' }}>
            <h2 style={{ marginTop: 0, marginBottom: '1.5rem' }}>Terbitkan Promo Baru</h2>
            
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label style={{ fontWeight: 600, fontSize: '0.875rem' }}>Nama Promo</label>
                <input 
                  type="text" 
                  name="title"
                  value={newPromo.title} 
                  onChange={handleChange}
                  required
                  placeholder="Cth: Diskon 50% Makan Siang"
                  style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--surface-border)', background: 'var(--bg-color)', color: 'var(--text-main)' }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label style={{ fontWeight: 600, fontSize: '0.875rem' }}>Deskripsi / Syarat & Ketentuan</label>
                <textarea 
                  name="description"
                  value={newPromo.description} 
                  onChange={handleChange}
                  placeholder="Cth: Berlaku khusus menu Ayam Bakar..."
                  rows="3"
                  style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--surface-border)', background: 'var(--bg-color)', color: 'var(--text-main)', resize: 'vertical' }}
                />
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label style={{ fontWeight: 600, fontSize: '0.875rem' }}>Poin yang Dibutuhkan</label>
                <div style={{ position: 'relative' }}>
                  <input 
                    type="number" 
                    name="points_required"
                    value={newPromo.points_required} 
                    onChange={handleChange}
                    required
                    min="1"
                    placeholder="100"
                    style={{ width: '100%', padding: '0.75rem 0.75rem 0.75rem 2.5rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--surface-border)', background: 'var(--bg-color)', color: 'var(--text-main)' }}
                  />
                  <Sparkles size={18} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--warning)' }} />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <label style={{ fontSize: '0.875rem', fontWeight: 600 }}>Batas Penukaran per Bulan</label>
                <input 
                  type="number" 
                  min="0"
                  name="monthly_limit_per_user"
                  value={newPromo.monthly_limit_per_user} 
                  onChange={handleChange}
                  style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--surface-border)', background: 'var(--bg-color)', color: 'var(--text-main)' }}
                />
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Isi 0 jika tanpa batas penukaran per pengguna.</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <label style={{ fontSize: '0.875rem', fontWeight: 600 }}>Nominal Diskon Voucher (Rp)</label>
                <input 
                  type="number" 
                  min="0"
                  name="discount"
                  value={newPromo.discount} 
                  onChange={handleChange}
                  placeholder="Cth: 10000"
                  style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--surface-border)', background: 'var(--bg-color)', color: 'var(--text-main)' }}
                />
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Isi nominal Rupiah pemotongan tagihan saat member menggunakan voucher ini (contoh: 10000). Isi 0 jika voucher bukan untuk pemotongan tagihan (contohnya voucher produk gratis).</span>
              </div>

              <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary" style={{ flex: 1 }} disabled={isSubmitting}>Batal</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={isSubmitting}>
                  {isSubmitting ? 'Menerbitkan...' : 'Terbitkan Promo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
