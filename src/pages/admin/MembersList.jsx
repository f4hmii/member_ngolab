import { useState, useEffect } from 'react';
import { Users, Search, PlusCircle, MinusCircle } from 'lucide-react';

export default function MembersList() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchMembers = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('http://localhost:3000/api/admin/users', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        setMembers(data);
      } catch (err) {
        console.error('Failed to fetch members:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchMembers();
  }, []);

  const handleAddPoints = async (id, name) => {
    const pointsToAdd = window.prompt(`Berapa poin yang ingin ditambahkan untuk ${name}?`);
    if (!pointsToAdd || isNaN(pointsToAdd)) return;

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:3000/api/admin/users/${id}/points`, {
        method: 'PUT',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ points: parseInt(pointsToAdd) })
      });
      if (res.ok) {
        // Refresh data
        const res2 = await fetch('http://localhost:3000/api/admin/users', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res2.json();
        setMembers(data);
      } else {
        alert('Gagal menambah poin');
      }
    } catch (err) {
      alert('Koneksi gagal');
    }
  };

  const handleReducePoints = async (id, name) => {
    const pointsToReduce = window.prompt(`Berapa poin yang ingin dikurangi dari ${name}?`);
    if (!pointsToReduce || isNaN(pointsToReduce)) return;

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:3000/api/admin/users/${id}/points`, {
        method: 'PUT',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ points: -Math.abs(parseInt(pointsToReduce)) })
      });
      if (res.ok) {
        // Refresh data
        const res2 = await fetch('http://localhost:3000/api/admin/users', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res2.json();
        setMembers(data);
      } else {
        alert('Gagal mengurangi poin');
      }
    } catch (err) {
      alert('Koneksi gagal');
    }
  };

  const filteredMembers = members.filter(member => 
    member.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    member.wa_number.includes(searchTerm)
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', animation: 'fadeIn var(--transition-normal)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Daftar Member</h1>
          <p>Kelola dan pantau seluruh member yang terdaftar.</p>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--surface-color)', padding: '0.5rem 1rem', borderRadius: 'var(--radius-full)', border: '1px solid var(--surface-border)' }}>
          <Search size={18} color="var(--text-muted)" />
          <input 
            type="text"
            placeholder="Cari nama atau nomor WA..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ border: 'none', background: 'transparent', outline: 'none', color: 'var(--text-main)', width: '200px' }}
          />
        </div>
      </div>

      <div className="glass-panel" style={{ overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--surface-border)', color: 'var(--text-muted)' }}>
                <th style={{ padding: '1rem' }}>Nama</th>
                <th style={{ padding: '1rem' }}>Nomor WA</th>
                <th style={{ padding: '1rem' }}>Poin</th>
                <th style={{ padding: '1rem' }}>Tanggal Bergabung</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="4" style={{ padding: '2rem', textAlign: 'center' }}>Memuat data member...</td>
                </tr>
              ) : filteredMembers.length === 0 ? (
                <tr>
                  <td colSpan="4" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                    {searchTerm ? 'Tidak ada member yang cocok dengan pencarian.' : 'Belum ada member yang terdaftar.'}
                  </td>
                </tr>
              ) : (
                filteredMembers.map((member) => (
                  <tr key={member.id} style={{ borderBottom: '1px solid var(--surface-border)' }}>
                    <td style={{ padding: '1rem', fontWeight: 600 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--primary-color)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.875rem' }}>
                          <Users size={16} />
                        </div>
                        {member.name}
                      </div>
                    </td>
                    <td style={{ padding: '1rem' }}>{member.wa_number}</td>
                    <td style={{ padding: '1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <span className="badge badge-warning" style={{ marginRight: '0.5rem' }}>{member.points} Pts</span>
                        <button 
                          onClick={() => handleAddPoints(member.id, member.name)}
                          className="btn btn-secondary" 
                          style={{ padding: '0.25rem', color: 'var(--success)', border: 'none', background: 'transparent' }}
                          title="Tambah Poin Manual"
                        >
                          <PlusCircle size={16} />
                        </button>
                        <button 
                          onClick={() => handleReducePoints(member.id, member.name)}
                          className="btn btn-secondary" 
                          style={{ padding: '0.25rem', color: 'var(--danger)', border: 'none', background: 'transparent' }}
                          title="Kurangi Poin Manual"
                        >
                          <MinusCircle size={16} />
                        </button>
                      </div>
                    </td>
                    <td style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                      {new Date(member.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
