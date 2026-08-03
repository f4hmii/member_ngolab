import { User, Mail, Phone, MapPin } from 'lucide-react';

export default function Profile({ user }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', animation: 'fadeIn var(--transition-normal)' }}>
      <div>
        <h1 style={{ fontSize: '1.5rem' }}>Profil Saya</h1>
        <p>Informasi detail akun Anda.</p>
      </div>

      <div className="glass-panel" style={{ textAlign: 'center', padding: '2rem 1rem' }}>
        <div style={{
          background: 'var(--primary-color)',
          color: 'white',
          width: '80px',
          height: '80px',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: 'bold',
          fontSize: '2.5rem',
          margin: '0 auto 1rem auto'
        }}>
          {user?.name?.charAt(0)?.toUpperCase() || 'M'}
        </div>
        <h2 style={{ margin: '0 0 0.5rem 0' }}>{user?.name || 'Member'}</h2>
        <p style={{ margin: 0, color: 'var(--primary-color)', fontWeight: 600 }}>{user?.points || 0} Poin Ngolab</p>
      </div>

      <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '1.5rem' }}>
        <h3 style={{ fontSize: '1.125rem', margin: '0 0 0.5rem 0' }}>Detail Kontak</h3>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ color: 'var(--text-muted)' }}><User size={20} /></div>
          <div>
            <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)' }}>Nama Lengkap</p>
            <p style={{ margin: 0, fontWeight: 500 }}>{user?.name || 'Member'}</p>
          </div>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ color: 'var(--text-muted)' }}><Mail size={20} /></div>
          <div>
            <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)' }}>Email</p>
            <p style={{ margin: 0, fontWeight: 500 }}>
              {user?.name ? `${user.name.split(' ')[0].toLowerCase()}@ngolab.com` : 'member@ngolab.com'}
            </p>
          </div>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ color: 'var(--text-muted)' }}><Phone size={20} /></div>
          <div>
            <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)' }}>Nomor Telepon (WA)</p>
            <p style={{ margin: 0, fontWeight: 500 }}>{user?.wa_number || '-'}</p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ color: 'var(--text-muted)' }}><MapPin size={20} /></div>
          <div>
            <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)' }}>Alamat</p>
            <p style={{ margin: 0, fontWeight: 500, color: 'var(--text-muted)', fontStyle: 'italic' }}>Belum diatur</p>
          </div>
        </div>
      </div>
      
      <button className="btn btn-secondary" style={{ width: '100%' }}>Edit Profil</button>
    </div>
  );
}
