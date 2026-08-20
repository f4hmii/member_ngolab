import { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import Login from './pages/Login';
import MemberLayout from './layouts/MemberLayout';
import AdminLayout from './layouts/AdminLayout';
import MemberDashboard from './pages/member/MemberDashboard';
import PreOrder from './pages/member/PreOrder';
import Promos from './pages/member/Promos';
import MyVouchers from './pages/member/MyVouchers';
import AdminDashboard from './pages/admin/AdminDashboard';
import MenuManagement from './pages/admin/MenuManagement';
import Orders from './pages/admin/Orders';
import PaymentVerification from './pages/admin/PaymentVerification';
import OrderHistory from './pages/member/OrderHistory';
import Profile from './pages/member/Profile';
import Settings from './pages/member/Settings';

import Register from './pages/Register';
import MembersList from './pages/admin/MembersList';
import AdminLogin from './pages/admin/AdminLogin';
import PromoManagement from './pages/admin/PromoManagement';
import VoucherManagement from './pages/admin/VoucherManagement';

function App() {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    
    if (savedUser && token) {
      try {
        // Cek apakah token sudah kadaluarsa
        const payload = JSON.parse(atob(token.split('.')[1]));
        const isExpired = payload.exp * 1000 < Date.now();
        
        if (isExpired) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          return null;
        }
        return JSON.parse(savedUser);
      } catch (e) {
        // Jika token tidak valid, kembalikan null
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        return null;
      }
    }
    return null;
  });
  const navigate = useNavigate();
  const location = useLocation();

  // Simple routing protection
  useEffect(() => {
    if (!user && location.pathname !== '/login' && location.pathname !== '/register' && location.pathname !== '/admin/login') {
      if (location.pathname.startsWith('/admin')) {
        navigate('/admin/login');
      } else {
        navigate('/login');
      }
    }
  }, [user, location, navigate]);

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login setAuth={setUser} />} />
      <Route path="/register" element={<Register />} />
      <Route path="/admin/login" element={<AdminLogin setAuth={setUser} />} />

      {/* Member Routes */}
      <Route path="/member" element={user && user.role !== 'admin' ? <MemberLayout /> : <Navigate to="/login" replace />}>
        <Route index element={<MemberDashboard user={user} logout={handleLogout} />} />
        <Route path="preorder" element={<PreOrder />} />
        <Route path="promos" element={<Promos />} />
        <Route path="vouchers" element={<MyVouchers />} />
        <Route path="history" element={<OrderHistory />} />
        <Route path="profile" element={<Profile user={user} />} />
        <Route path="settings" element={<Settings />} />
      </Route>

      {/* Admin Routes */}
      <Route path="/admin" element={user && user.role === 'admin' ? <AdminLayout logout={handleLogout} /> : <Navigate to="/admin/login" replace />}>
        <Route index element={<AdminDashboard />} />
        <Route path="orders" element={<Orders />} />
        <Route path="payments" element={<PaymentVerification />} />
        <Route path="menus" element={<MenuManagement />} />
        <Route path="promos" element={<PromoManagement />} />
        <Route path="vouchers" element={<VoucherManagement />} />
        <Route path="members" element={<MembersList />} />
      </Route>

      {/* Catch all */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;
