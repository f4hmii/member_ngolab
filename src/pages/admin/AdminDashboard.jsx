import { useState, useEffect } from 'react';
import { Users, Utensils, Gift, Loader2 } from 'lucide-react';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await fetch('http://localhost:3000/api/admin/dashboard', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const result = await response.json();
        if (response.ok) {
          setData(result);
        }
      } catch (err) {
        console.error('Failed to fetch dashboard data', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}><Loader2 className="spin" size={32} /></div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', animation: 'fadeIn var(--transition-normal)' }}>
      <div>
        <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Dashboard Admin</h1>
        <p>Ringkasan aktivitas hari ini.</p>
      </div>

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem' }}>
        <StatCard title="Total Member" value={data?.totalMember || 0} icon={<Users size={24} />} color="var(--primary-color)" />
        <StatCard title="Pesanan Esok (Sarapan)" value={data?.ordersBreakfast || 0} icon={<Utensils size={24} />} color="var(--success)" />
        <StatCard title="Pesanan Esok (Makan Siang)" value={data?.ordersLunch || 0} icon={<Utensils size={24} />} color="var(--warning)" />
        <StatCard title="Promo Aktif" value={data?.activePromos || 0} icon={<Gift size={24} />} color="var(--secondary-color)" />
      </div>

      {/* Quick Menu Overview */}
      <div className="glass-panel">
        <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>Menu Tersedia Esok Hari</h3>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
          <div>
            <h4 style={{ marginBottom: '1rem', color: 'var(--text-muted)' }}>Sarapan</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {data?.menus?.breakfast?.length > 0 ? data.menus.breakfast.map(m => (
                <div key={m.id} style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  <img src={m.image_url ? `http://localhost:3000${m.image_url}` : 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&h=300&fit=crop'} alt={m.name} style={{ width: '60px', height: '60px', borderRadius: '8px', objectFit: 'cover' }} />
                  <div>
                    <h5 style={{ margin: '0 0 0.25rem 0' }}>{m.name}</h5>
                    <span className="badge badge-primary">Rp. {m.price.toLocaleString('id-ID')}</span>
                  </div>
                </div>
              )) : <span style={{ color: 'var(--text-muted)' }}>Belum ada menu sarapan aktif.</span>}
            </div>
          </div>
          <div>
            <h4 style={{ marginBottom: '1rem', color: 'var(--text-muted)' }}>Makan Siang</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {data?.menus?.lunch?.length > 0 ? data.menus.lunch.map(m => (
                <div key={m.id} style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  <img src={m.image_url ? `http://localhost:3000${m.image_url}` : 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&h=300&fit=crop'} alt={m.name} style={{ width: '60px', height: '60px', borderRadius: '8px', objectFit: 'cover' }} />
                  <div>
                    <h5 style={{ margin: '0 0 0.25rem 0' }}>{m.name}</h5>
                    <span className="badge badge-primary">Rp. {m.price.toLocaleString('id-ID')}</span>
                  </div>
                </div>
              )) : <span style={{ color: 'var(--text-muted)' }}>Belum ada menu makan siang aktif.</span>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, color }) {
  return (
    <div className="glass-panel" style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', padding: '1.5rem' }}>
      <div style={{
        width: '64px', height: '64px',
        borderRadius: 'var(--radius-full)',
        background: `color-mix(in srgb, ${color} 15%, transparent)`,
        color: color,
        display: 'flex', alignItems: 'center', justifyContent: 'center'
      }}>
        {icon}
      </div>
      <div>
        <p style={{ margin: '0 0 0.25rem 0', fontSize: '0.875rem', color: 'var(--text-muted)' }}>{title}</p>
        <h3 style={{ margin: 0, fontSize: '1.75rem' }}>{value}</h3>
      </div>
    </div>
  );
}
