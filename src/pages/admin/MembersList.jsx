import { useState, useEffect } from 'react';
import { Users, Search, PlusCircle, MinusCircle, KeyRound, Trash2, X, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import API_URL from '../../utils/api';

export default function MembersList() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modal state
  // type: 'changePassword' | 'delete'
  // step: 'form' (isi data) | 'verify' (verifikasi sandi admin)
  const [modal, setModal] = useState(null);
  const [step, setStep] = useState('form');
  const [adminPassword, setAdminPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showAdminPass, setShowAdminPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [inputKey, setInputKey] = useState(0);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState('');

  // Toast
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchMembers = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/api/admin/users`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data)) {
        setMembers(data);
      } else {
        setMembers([]);
      }
    } catch (err) {
      console.error('Failed to fetch members:', err);
      setMembers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchMembers(); }, []);

  const openModal = (type, memberId, memberName) => {
    setModal({ type, memberId, memberName });
    setStep('form');
    setAdminPassword('');
    setNewPassword('');
    setShowAdminPass(false);
    setShowNewPass(false);
    setModalError('');
    setInputKey(Date.now());
  };

  const closeModal = () => {
    setModal(null);
    setStep('form');
    setAdminPassword('');
    setNewPassword('');
    setModalError('');
    setModalLoading(false);
  };

  // Dari form → ke verifikasi sandi admin
  const handleProceedToVerify = () => {
    setModalError('');
    if (modal.type === 'changePassword') {
      if (!newPassword || newPassword.length < 6) {
        setModalError('Sandi baru minimal 6 karakter.');
        return;
      }
    }
    setStep('verify');
    setAdminPassword('');
    setShowAdminPass(false);
    setInputKey(Date.now());
  };

  // Final submit setelah verifikasi sandi admin
  const handleFinalSubmit = async () => {
    if (!adminPassword) {
      setModalError('Masukkan sandi admin terlebih dahulu.');
      return;
    }
    setModalLoading(true);
    setModalError('');
    const token = localStorage.getItem('token');

    try {
      if (modal.type === 'changePassword') {
        const res = await fetch(`${API_URL}/api/admin/users/${modal.memberId}/password`, {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ adminPassword, newPassword })
        });
        const data = await res.json();
        if (!res.ok) {
          setModalError(data.error || 'Gagal mengubah sandi.');
          return;
        }
        showToast(`Sandi ${modal.memberName} berhasil diubah.`);
        closeModal();

      } else if (modal.type === 'delete') {
        const res = await fetch(`${API_URL}/api/admin/users/${modal.memberId}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ adminPassword })
        });
        const data = await res.json();
        if (!res.ok) {
          setModalError(data.error || 'Gagal menghapus akun.');
          return;
        }
        showToast(`Akun ${modal.memberName} berhasil dihapus.`);
        closeModal();
        fetchMembers();
      }
    } catch (err) {
      setModalError('Koneksi gagal. Coba lagi.');
    } finally {
      setModalLoading(false);
    }
  };

  const handleAddPoints = async (id, name) => {
    const pointsToAdd = window.prompt(`Berapa poin yang ingin ditambahkan untuk ${name}?`);
    if (!pointsToAdd || isNaN(pointsToAdd)) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/api/admin/users/${id}/points`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ points: parseInt(pointsToAdd) })
      });
      if (res.ok) { await fetchMembers(); } else { alert('Gagal menambah poin'); }
    } catch (err) { alert('Koneksi gagal'); }
  };

  const handleReducePoints = async (id, name) => {
    const pointsToReduce = window.prompt(`Berapa poin yang ingin dikurangi dari ${name}?`);
    if (!pointsToReduce || isNaN(pointsToReduce)) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/api/admin/users/${id}/points`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ points: -Math.abs(parseInt(pointsToReduce)) })
      });
      if (res.ok) { await fetchMembers(); } else { alert('Gagal mengurangi poin'); }
    } catch (err) { alert('Koneksi gagal'); }
  };

  const filteredMembers = Array.isArray(members) ? members.filter(member =>
    member.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    member.wa_number.includes(searchTerm)
  ) : [];

  /* ─── Styles ─── */
  const inputStyle = {
    width: '100%', padding: '0.75rem 0.875rem',
    borderRadius: '0.5rem', border: '1px solid var(--surface-border)',
    background: 'var(--bg-color, #12121e)', color: 'var(--text-main)',
    fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box'
  };
  const inputWithIconStyle = { ...inputStyle, paddingRight: '2.75rem' };
  const labelStyle = {
    fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)',
    marginBottom: '0.4rem', display: 'block', textTransform: 'uppercase', letterSpacing: '0.04em'
  };
  const eyeBtnStyle = {
    position: 'absolute', right: '0.75rem', top: '50%',
    transform: 'translateY(-50%)', background: 'none',
    border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 0
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', animation: 'fadeIn var(--transition-normal)' }}>

      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed', top: '1.5rem', right: '1.5rem', zIndex: 9999,
          background: toast.type === 'success' ? 'var(--success, #22c55e)' : 'var(--danger, #ef4444)',
          color: 'white', padding: '0.875rem 1.25rem', borderRadius: '0.75rem',
          boxShadow: '0 8px 24px rgba(0,0,0,0.2)', fontSize: '0.9rem', fontWeight: 500,
          animation: 'fadeIn 0.3s ease'
        }}>
          {toast.message}
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Daftar Member</h1>
          <p>Kelola dan pantau seluruh member yang terdaftar.</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--surface-color)', padding: '0.5rem 1rem', borderRadius: 'var(--radius-full)', border: '1px solid var(--surface-border)' }}>
          <Search size={18} color="var(--text-muted)" />
          <input
            type="search"
            name="search_member"
            id="search_member"
            placeholder="Cari nama atau nomor WA..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            autoComplete="new-password"
            style={{ border: 'none', background: 'transparent', outline: 'none', color: 'var(--text-main)', width: '200px' }}
          />
        </div>
      </div>

      {/* Table */}
      <div className="glass-panel" style={{ overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--surface-border)', color: 'var(--text-muted)' }}>
                <th style={{ padding: '1rem' }}>Nama</th>
                <th style={{ padding: '1rem' }}>Nomor WA</th>
                <th style={{ padding: '1rem' }}>Poin</th>
                <th style={{ padding: '1rem' }}>Tanggal Bergabung</th>
                <th style={{ padding: '1rem', textAlign: 'center' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="5" style={{ padding: '2rem', textAlign: 'center' }}>Memuat data member...</td></tr>
              ) : filteredMembers.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                    {searchTerm ? 'Tidak ada member yang cocok dengan pencarian.' : 'Belum ada member yang terdaftar.'}
                  </td>
                </tr>
              ) : (
                filteredMembers.map((member) => (
                  <tr key={member.id} style={{ borderBottom: '1px solid var(--surface-border)' }}>
                    <td style={{ padding: '1rem', fontWeight: 600 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--primary-color)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <Users size={16} />
                        </div>
                        {member.name}
                      </div>
                    </td>
                    <td style={{ padding: '1rem' }}>{member.wa_number}</td>
                    <td style={{ padding: '1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <span className="badge badge-warning" style={{ marginRight: '0.5rem' }}>{member.points} Pts</span>
                        <button onClick={() => handleAddPoints(member.id, member.name)} className="btn btn-secondary"
                          style={{ padding: '0.25rem', color: 'var(--success)', border: 'none', background: 'transparent' }} title="Tambah Poin">
                          <PlusCircle size={16} />
                        </button>
                        <button onClick={() => handleReducePoints(member.id, member.name)} className="btn btn-secondary"
                          style={{ padding: '0.25rem', color: 'var(--danger)', border: 'none', background: 'transparent' }} title="Kurangi Poin">
                          <MinusCircle size={16} />
                        </button>
                      </div>
                    </td>
                    <td style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                      {new Date(member.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'center' }}>
                      <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem' }}>
                        <button onClick={() => openModal('changePassword', member.id, member.name)} title="Ganti Sandi"
                          style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.4rem 0.75rem', borderRadius: '0.5rem', border: '1px solid var(--surface-border)', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 500, transition: 'all 0.2s ease' }}
                          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(99,102,241,0.1)'; e.currentTarget.style.color = '#818cf8'; e.currentTarget.style.borderColor = '#818cf8'; }}
                          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.borderColor = 'var(--surface-border)'; }}>
                          <KeyRound size={14} /> Sandi
                        </button>
                        <button onClick={() => openModal('delete', member.id, member.name)} title="Hapus Akun"
                          style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.4rem 0.75rem', borderRadius: '0.5rem', border: '1px solid var(--surface-border)', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 500, transition: 'all 0.2s ease' }}
                          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.1)'; e.currentTarget.style.color = '#f87171'; e.currentTarget.style.borderColor = '#f87171'; }}
                          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.borderColor = 'var(--surface-border)'; }}>
                          <Trash2 size={14} /> Hapus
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

      {/* ─── MODAL ─── */}
      {modal && (
        <div onClick={closeModal} style={{
          position: 'fixed', inset: 0, zIndex: 1000,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
        }}>
          <div onClick={e => e.stopPropagation()} style={{
            background: 'var(--surface-color, #1e1e2e)', borderRadius: '1rem',
            border: '1px solid var(--surface-border)', width: '100%', maxWidth: '440px',
            boxShadow: '0 24px 60px rgba(0,0,0,0.4)', overflow: 'hidden',
            animation: 'fadeIn 0.2s ease'
          }}>

            {/* Modal Header */}
            <div style={{ padding: '1.5rem 1.75rem 1.25rem', borderBottom: '1px solid var(--surface-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
                  {modal.type === 'delete'
                    ? <Trash2 size={18} color="#f87171" />
                    : <KeyRound size={18} color="#818cf8" />
                  }
                  <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>
                    {modal.type === 'delete' ? 'Hapus Akun Member' : 'Ganti Sandi Member'}
                  </h2>
                </div>
                <p style={{ fontSize: '0.83rem', color: 'var(--text-muted)' }}>
                  {modal.memberName}
                </p>
              </div>
              <button onClick={closeModal} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '0.15rem' }}>
                <X size={18} />
              </button>
            </div>

            {/* Step Indicator */}
            <div style={{ padding: '0.875rem 1.75rem', background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--surface-border)', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              {['form', 'verify'].map((s, i) => (
                <div key={s} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{
                    width: '22px', height: '22px', borderRadius: '50%',
                    background: step === s ? 'var(--primary-color, #6366f1)' : (i === 0 && step === 'verify') ? 'rgba(99,102,241,0.3)' : 'rgba(255,255,255,0.08)',
                    color: step === s ? 'white' : (i === 0 && step === 'verify') ? '#818cf8' : 'var(--text-muted)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.7rem', fontWeight: 700, transition: 'all 0.3s ease'
                  }}>
                    {i === 0 && step === 'verify' ? '✓' : i + 1}
                  </div>
                  <span style={{ fontSize: '0.78rem', color: step === s ? 'var(--text-main)' : 'var(--text-muted)', fontWeight: step === s ? 600 : 400 }}>
                    {i === 0
                      ? (modal.type === 'delete' ? 'Konfirmasi' : 'Sandi Baru')
                      : 'Verifikasi Admin'
                    }
                  </span>
                  {i === 0 && <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>→</span>}
                </div>
              ))}
            </div>

            {/* Modal Body */}
            <div style={{ padding: '1.75rem' }}>

              {/* Error */}
              {modalError && (
                <div style={{
                  background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)',
                  color: '#f87171', padding: '0.7rem 1rem', borderRadius: '0.5rem',
                  fontSize: '0.84rem', marginBottom: '1.25rem'
                }}>
                  {modalError}
                </div>
              )}

              {/* ── STEP 1: FORM ── */}
              {step === 'form' && modal.type === 'changePassword' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <div>
                    <label style={labelStyle}>Sandi Baru untuk {modal.memberName}</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={showNewPass ? 'text' : 'password'}
                        value={newPassword}
                        onChange={e => setNewPassword(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleProceedToVerify()}
                        placeholder="Minimal 6 karakter..."
                        autoComplete="new-password"
                        autoFocus
                        style={inputWithIconStyle}
                      />
                      <button onClick={() => setShowNewPass(v => !v)} style={eyeBtnStyle}>
                        {showNewPass ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                    <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>
                      Sandi baru akan langsung aktif setelah disimpan.
                    </p>
                  </div>
                  <button onClick={handleProceedToVerify} style={{
                    padding: '0.8rem', borderRadius: '0.5rem',
                    background: 'var(--primary-color, #6366f1)', color: 'white',
                    border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem'
                  }}>
                    Lanjutkan →
                  </button>
                </div>
              )}

              {step === 'form' && modal.type === 'delete' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <div style={{
                    background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)',
                    borderRadius: '0.75rem', padding: '1rem 1.15rem'
                  }}>
                    <p style={{ fontSize: '0.875rem', color: '#fca5a5', lineHeight: 1.6, margin: 0 }}>
                      Akun <strong>{modal.memberName}</strong> akan dihapus secara permanen beserta seluruh data yang terkait. Tindakan ini tidak dapat dibatalkan.
                    </p>
                  </div>
                  <button onClick={handleProceedToVerify} style={{
                    padding: '0.8rem', borderRadius: '0.5rem',
                    background: '#ef4444', color: 'white',
                    border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem'
                  }}>
                    Lanjutkan →
                  </button>
                </div>
              )}

              {/* ── STEP 2: VERIFIKASI SANDI ADMIN ── */}
              {step === 'verify' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  {/* Ringkasan aksi */}
                  <div style={{
                    background: 'rgba(255,255,255,0.03)', border: '1px solid var(--surface-border)',
                    borderRadius: '0.6rem', padding: '0.75rem 1rem',
                    display: 'flex', alignItems: 'center', gap: '0.6rem'
                  }}>
                    <ShieldCheck size={16} color="#818cf8" />
                    <span style={{ fontSize: '0.83rem', color: 'var(--text-muted)' }}>
                      {modal.type === 'changePassword'
                        ? `Sandi ${modal.memberName} akan diperbarui.`
                        : `Akun ${modal.memberName} akan dihapus permanen.`
                      }
                    </span>
                  </div>

                  {/* Input sandi admin — terpisah dengan garis */}
                  <div style={{ borderTop: '1px dashed var(--surface-border)', paddingTop: '1.25rem' }}>
                    <label style={{ ...labelStyle, color: '#818cf8' }}>
                      Konfirmasi Sandi Admin
                    </label>
                    <div style={{ position: 'relative' }}>
                      {/* Hidden dummy input to trick browser autofill into not using the search bar as username */}
                      <input type="text" name="dummy_username" style={{ display: 'none' }} autoComplete="username" />
                      <input
                        key={inputKey}
                        type={showAdminPass ? 'text' : 'password'}
                        value={adminPassword}
                        onChange={e => setAdminPassword(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleFinalSubmit()}
                        placeholder="Masukkan sandi akun admin..."
                        autoComplete="off"
                        autoFocus
                        style={{
                          ...inputWithIconStyle,
                          borderColor: 'rgba(129,140,248,0.4)',
                          background: 'rgba(99,102,241,0.05)'
                        }}
                      />
                      <button onClick={() => setShowAdminPass(v => !v)} style={eyeBtnStyle}>
                        {showAdminPass ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                    <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>
                      Diperlukan untuk memastikan aksi ini dilakukan oleh admin.
                    </p>
                  </div>

                  {/* Buttons */}
                  <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <button onClick={() => { setStep('form'); setModalError(''); setAdminPassword(''); }}
                      style={{ flex: 1, padding: '0.75rem', borderRadius: '0.5rem', background: 'transparent', color: 'var(--text-muted)', border: '1px solid var(--surface-border)', cursor: 'pointer', fontWeight: 500, fontSize: '0.875rem' }}>
                      ← Kembali
                    </button>
                    <button onClick={handleFinalSubmit} disabled={modalLoading}
                      style={{ flex: 2, padding: '0.75rem', borderRadius: '0.5rem', border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '0.875rem', opacity: modalLoading ? 0.7 : 1,
                        background: modal.type === 'delete' ? '#ef4444' : '#6366f1',
                        color: 'white'
                      }}>
                      {modalLoading
                        ? (modal.type === 'delete' ? 'Menghapus...' : 'Menyimpan...')
                        : (modal.type === 'delete' ? 'Ya, Hapus Akun' : 'Simpan Perubahan')
                      }
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
