import { useState } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { Home, Utensils, Gift, Ticket } from 'lucide-react';

export default function MemberLayout() {
  const [isDarkMode, setIsDarkMode] = useState(false);

  return (
    <div className={`theme-wrapper ${isDarkMode ? 'dark-mode' : ''}`}>
      <div style={{ paddingBottom: '80px', minHeight: '100vh' }}>
      {/* Main Content Area */}
      <main className="container" style={{ padding: '1.5rem', maxWidth: '600px' }}>
        <Outlet context={{ isDarkMode, setIsDarkMode }} />
      </main>

      {/* Bottom Navigation for Mobile Feel */}
      <nav style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        background: 'var(--glass-bg)',
        backdropFilter: 'var(--glass-blur)',
        borderTop: 'var(--glass-border)',
        display: 'flex',
        justifyContent: 'space-around',
        padding: '0.75rem 0',
        zIndex: 50,
        boxShadow: '0 -4px 20px rgba(0,0,0,0.05)'
      }}>
        <NavItem to="/member" icon={<Home size={24} />} label="Beranda" end />
        <NavItem to="/member/preorder" icon={<Utensils size={24} />} label="Menu" />
        <NavItem to="/member/promos" icon={<Gift size={24} />} label="Promo" />
        <NavItem to="/member/vouchers" icon={<Ticket size={24} />} label="Voucher" />
      </nav>
      </div>
    </div>
  );
}

function NavItem({ to, icon, label, end }) {
  return (
    <NavLink 
      to={to} 
      end={end}
      style={({ isActive }) => ({
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '4px',
        color: isActive ? 'var(--primary-color)' : 'var(--text-muted)',
        textDecoration: 'none',
        fontSize: '0.75rem',
        fontWeight: isActive ? '600' : '500',
        transition: 'color var(--transition-fast)'
      })}
    >
      {icon}
      <span>{label}</span>
    </NavLink>
  );
}
