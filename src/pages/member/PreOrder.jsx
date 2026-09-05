import { useState, useEffect } from 'react';
import { Check, Upload, CheckCircle, Coffee, Utensils, Inbox, ArrowLeft, Loader2, Image as ImageIcon, X } from 'lucide-react';
import API_URL from '../../utils/api';

export default function PreOrder() {
  const [menus, setMenus] = useState({ breakfast: [], lunch: [] });
  const [pastOrders, setPastOrders] = useState([]);
  const [activeVouchers, setActiveVouchers] = useState([]);
  const [loadingMenus, setLoadingMenus] = useState(true);

  const [selectedBreakfast, setSelectedBreakfast] = useState(null);
  const [selectedLunch, setSelectedLunch] = useState(null);
  const [breakfastQty, setBreakfastQty] = useState(1);
  const [lunchQty, setLunchQty] = useState(1);
  const [breakfastNote, setBreakfastNote] = useState('');
  const [lunchNote, setLunchNote] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [proofFile, setProofFile] = useState(null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState(null);
  const [isUploaded, setIsUploaded] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  
  const [selectedVoucherId, setSelectedVoucherId] = useState('');
  const [menuTypeTab, setMenuTypeTab] = useState('preorder');

  useEffect(() => {
    if (!selectedBreakfast) setBreakfastQty(1);
  }, [selectedBreakfast]);

  useEffect(() => {
    if (!selectedLunch) setLunchQty(1);
  }, [selectedLunch]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    
    Promise.all([
      fetch(`${API_URL}/api/menus`).then(res => res.json()),
      fetch(`${API_URL}/api/orders`, {
        headers: { 'Authorization': `Bearer ${token}` }
      }).then(res => res.json()),
      fetch(`${API_URL}/api/user/vouchers`, {
        headers: { 'Authorization': `Bearer ${token}` }
      }).then(res => res.json())
    ])
    .then(([menuData, orderData, voucherData]) => {
      const breakfast = menuData.filter(m => m.category === 'breakfast' || m.category === 'sarapan');
      const lunch = menuData.filter(m => m.category === 'lunch' || m.category === 'makan_siang');
      setMenus({ breakfast, lunch });
      setPastOrders(orderData || []);
      
      const usableVouchers = (voucherData || []).filter(v => v.status === 'active' && v.discount > 0);
      setActiveVouchers(usableVouchers);
      
      setLoadingMenus(false);
    })
    .catch(err => {
      console.error(err);
      setLoadingMenus(false);
    });
  }, []);

  const handleOrder = () => {
    if (selectedBreakfast || selectedLunch) {
      setIsSubmitted(true);
    }
  };

  const submitOrderToServer = async () => {
    setIsUploading(true);
    const token = localStorage.getItem('token');
    
    try {
      const getTomorrowDateString = () => {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const year = tomorrow.getFullYear();
        const month = String(tomorrow.getMonth() + 1).padStart(2, '0');
        const day = String(tomorrow.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      };

      const menuIds = [];
      let orderDate = '';
      const dailyMenu = [...menus.breakfast, ...menus.lunch].find(m => m.date && !m.is_everyday);
      const defaultOrderDate = dailyMenu ? dailyMenu.date.split('T')[0] : getTomorrowDateString();

      if (selectedBreakfast) {
        menuIds.push(selectedBreakfast);
        const bfMenu = menus.breakfast.find(m => m.id === selectedBreakfast);
        if (bfMenu && !bfMenu.is_everyday) {
          orderDate = bfMenu.date ? bfMenu.date.split('T')[0] : '';
        }
      }
      if (selectedLunch) {
        menuIds.push(selectedLunch);
        const lMenu = menus.lunch.find(m => m.id === selectedLunch);
        if (lMenu && !lMenu.is_everyday) {
          orderDate = orderDate || (lMenu.date ? lMenu.date.split('T')[0] : '');
        }
      }

      orderDate = orderDate || defaultOrderDate;

      const quantities = {};
      const notes = {};
      if (selectedBreakfast) {
        quantities[selectedBreakfast] = breakfastQty;
        if (breakfastNote) notes[selectedBreakfast] = breakfastNote;
      }
      if (selectedLunch) {
        quantities[selectedLunch] = lunchQty;
        if (lunchNote) notes[selectedLunch] = lunchNote;
      }

      const formData = new FormData();
      formData.append('menu_ids', JSON.stringify(menuIds));
      formData.append('quantities', JSON.stringify(quantities));
      if (Object.keys(notes).length > 0) formData.append('notes', JSON.stringify(notes));
      formData.append('order_date', orderDate);
      
      if (selectedVoucherId) {
        formData.append('voucher_id', selectedVoucherId);
        formData.append('discount_applied', selectedVoucher ? selectedVoucher.discount : 0);
      }
      if (proofFile) formData.append('paymentProof', proofFile);

      const res = await fetch(`${API_URL}/api/orders/checkout`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });
      
      if (res.ok) {
        setIsUploaded(true);
      } else {
        const err = await res.json();
        alert(err.error || 'Gagal mengirim pesanan');
      }
    } catch (err) {
      alert('Koneksi gagal');
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (proofPreviewUrl) URL.revokeObjectURL(proofPreviewUrl);
      setProofFile(file);
      const url = URL.createObjectURL(file);
      setProofPreviewUrl(url);
    }
  };

  const handleRemoveFile = () => {
    if (proofPreviewUrl) URL.revokeObjectURL(proofPreviewUrl);
    setProofFile(null);
    setProofPreviewUrl(null);
  };

  const parsePrice = (priceVal) => {
    if (typeof priceVal === 'number') return priceVal;
    if (!priceVal) return 0;
    return parseInt(priceVal.toString().replace(/[^0-9]/g, ''), 10);
  };

  const breakfastMenu = menus.breakfast.find(m => m.id === selectedBreakfast);
  const lunchMenu = menus.lunch.find(m => m.id === selectedLunch);
  
  const totalPrice = (breakfastMenu ? parsePrice(breakfastMenu.price) * breakfastQty : 0) + 
                     (lunchMenu ? parsePrice(lunchMenu.price) * lunchQty : 0);

  const formatPrice = (price) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(price);
  };

  const selectedVoucher = activeVouchers.find(v => v.id === parseInt(selectedVoucherId));
  const discountAmount = selectedVoucher ? selectedVoucher.discount : 0;
  const finalPrice = Math.max(0, totalPrice - discountAmount);

  const getTomorrowDateString = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const year = tomorrow.getFullYear();
    const month = String(tomorrow.getMonth() + 1).padStart(2, '0');
    const day = String(tomorrow.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const dailyMenu = [...menus.breakfast, ...menus.lunch].find(m => m.date && !m.is_everyday);
  const menuDateStr = dailyMenu ? dailyMenu.date : '';
  const menuDateOnly = menuDateStr ? menuDateStr.split('T')[0] : getTomorrowDateString();

  const hasOrderedBreakfast = pastOrders.some(o => {
    const isSameDate = o.date.split('T')[0] === menuDateOnly;
    const isBreakfast = o.category === 'breakfast' || o.category === 'sarapan';
    const isNotCancelled = o.status !== 'cancelled' && o.status !== 'rejected';
    return isSameDate && isBreakfast && isNotCancelled;
  });

  const hasOrderedLunch = pastOrders.some(o => {
    const isSameDate = o.date.split('T')[0] === menuDateOnly;
    const isLunch = o.category === 'lunch' || o.category === 'makan_siang';
    const isNotCancelled = o.status !== 'cancelled' && o.status !== 'rejected';
    return isSameDate && isLunch && isNotCancelled;
  });

  if (isSubmitted) {
    return (
      <div style={{ animation: 'fadeIn 0.3s ease', maxWidth: '500px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(var(--success-rgb), 0.1)', color: 'var(--success)', marginBottom: '1rem' }}>
            <CheckCircle size={32} />
          </div>
          <h2 style={{ fontSize: '1.5rem', margin: '0 0 0.5rem 0', fontWeight: 700 }}>Selesaikan Pembayaran</h2>
          <p style={{ fontSize: '0.9rem', margin: 0, color: 'var(--text-muted)' }}>Silakan periksa detail pesanan Anda dan lakukan pembayaran.</p>
        </div>
        
        <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '1.5rem', borderRadius: 'var(--radius-lg)' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: '0 0 1rem 0', borderBottom: '1px solid var(--surface-border)', paddingBottom: '0.5rem' }}>Detail Pesanan</h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {breakfastMenu && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ color: 'var(--text-main)', fontWeight: 500 }}>{breakfastMenu.name}</span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{breakfastQty}x @ {formatPrice(parsePrice(breakfastMenu.price))}</span>
                </div>
                <span style={{ color: 'var(--text-main)', fontWeight: 600 }}>{formatPrice(parsePrice(breakfastMenu.price) * breakfastQty)}</span>
              </div>
            )}
            {lunchMenu && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ color: 'var(--text-main)', fontWeight: 500 }}>{lunchMenu.name}</span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{lunchQty}x @ {formatPrice(parsePrice(lunchMenu.price))}</span>
                </div>
                <span style={{ color: 'var(--text-main)', fontWeight: 600 }}>{formatPrice(parsePrice(lunchMenu.price) * lunchQty)}</span>
              </div>
            )}
          </div>
          
          <div style={{ borderTop: '1px dashed var(--surface-border)', margin: '1.25rem 0' }}></div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Subtotal</span>
            <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>{formatPrice(totalPrice)}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: discountAmount > 0 ? '0.75rem' : '1.25rem' }}>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Voucher Diskon</span>
            <select 
              value={selectedVoucherId}
              onChange={(e) => setSelectedVoucherId(e.target.value)}
              style={{ padding: '0.4rem 0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--primary-color)', background: 'rgba(var(--primary-rgb), 0.05)', color: 'var(--primary-color)', fontSize: '0.85rem', fontWeight: 600, outline: 'none', cursor: 'pointer' }}
            >
              <option value="">-- Pilih Voucher --</option>
              {activeVouchers.map(v => (
                <option key={v.id} value={v.id}>{v.title}</option>
              ))}
            </select>
          </div>

          {discountAmount > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem', color: 'var(--success)', background: 'rgba(var(--success-rgb), 0.05)', padding: '0.5rem 0.75rem', borderRadius: 'var(--radius-sm)' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>Potongan</span>
              <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>- {formatPrice(discountAmount)}</span>
            </div>
          )}

          <div style={{ borderTop: '1px solid var(--surface-border)', paddingTop: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '1rem', fontWeight: 600 }}>Total Tagihan</span>
            <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--primary-color)' }}>
              {formatPrice(finalPrice)}
            </span>
          </div>
        </div>

        <div style={{ background: 'var(--surface-color)', padding: '2rem', borderRadius: '24px', boxShadow: '0 10px 40px rgba(0,0,0,0.06)', border: '1px solid var(--surface-border)' }}>
          <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: '0 0 0.5rem 0', color: 'var(--text-main)' }}>Metode Pembayaran</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>
              Scan QRIS di bawah ini, atau lewati upload bukti jika ingin membayar langsung di lokasi.
            </p>
          </div>

          <div style={{ position: 'relative', width: '100%', maxWidth: '240px', margin: '0 auto 2.5rem auto' }}>
            <div style={{ 
              width: '100%', 
              aspectRatio: proofFile ? 'auto' : '1/1',
              maxHeight: '320px',
              borderRadius: '20px', 
              overflow: 'hidden', 
              border: proofFile ? '3px solid var(--success)' : '2px dashed var(--surface-border)', 
              padding: proofFile ? '0' : '1rem', 
              background: proofFile ? 'var(--surface-color)' : 'var(--bg-color)',
              transition: 'all 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)',
              boxShadow: proofFile ? '0 8px 24px rgba(var(--success-rgb), 0.15)' : 'none',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              {proofFile && proofPreviewUrl ? (
                <img src={proofPreviewUrl} alt="Bukti pembayaran" style={{ width: '100%', maxHeight: '320px', objectFit: 'contain', background: '#f8f9fa' }} />
              ) : (
                <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff', borderRadius: '12px' }}>
                  <img src="/images/qris/qrisngolabminisize.jpeg" alt="QRIS" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                </div>
              )}
            </div>
            {proofFile && (
              <div style={{ 
                position: 'absolute', bottom: '-14px', left: '50%', transform: 'translateX(-50%)', 
                background: 'var(--success)', color: 'white', padding: '0.4rem 1.25rem', borderRadius: '20px',
                display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', fontWeight: 700,
                boxShadow: '0 4px 12px rgba(var(--success-rgb), 0.3)', whiteSpace: 'nowrap', zIndex: 10
              }}>
                <CheckCircle size={16} strokeWidth={2.5} /> Bukti Terlampir
              </div>
            )}
          </div>
          
          {isUploaded ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ color: 'var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem', fontWeight: 700, fontSize: '1rem', padding: '1.25rem', background: 'rgba(var(--success-rgb), 0.1)', borderRadius: '16px', border: '1px solid rgba(var(--success-rgb), 0.2)' }}>
                <CheckCircle size={24} /> Pesanan Berhasil Terkirim!
              </div>
              <button onClick={() => window.location.reload()} className="btn btn-primary" style={{ width: '100%', padding: '1rem', fontWeight: 700, borderRadius: '14px', fontSize: '1.05rem' }}>
                Kembali ke Beranda
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'flex', gap: '1rem' }}>
                {proofFile && (
                  <button
                    onClick={handleRemoveFile}
                    disabled={isUploading}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem',
                      background: 'rgba(var(--danger-rgb), 0.05)', color: 'var(--danger)', border: '1px solid rgba(var(--danger-rgb), 0.3)',
                      borderRadius: '14px', cursor: 'pointer', transition: 'all 0.2s', flexShrink: 0
                    }}
                  >
                    <X size={24} />
                  </button>
                )}
                <label style={{ 
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem',
                  padding: '1rem', background: proofFile ? 'var(--surface-color)' : 'rgba(var(--primary-rgb), 0.05)', color: proofFile ? 'var(--text-main)' : 'var(--primary-color)', 
                  border: proofFile ? '1px solid rgba(0, 0, 0, 0.15)' : '1px dashed var(--primary-color)', borderRadius: '14px', 
                  cursor: 'pointer', fontWeight: 700, fontSize: '1rem', flex: 1,
                  transition: 'all 0.2s ease'
                }}>
                  <Upload size={20} /> {proofFile ? 'Ganti Bukti Bayar' : 'Upload Bukti Bayar'}
                  <input type="file" accept="image/*" onChange={handleFileUpload} style={{ display: 'none' }} disabled={isUploading} />
                </label>
              </div>
              
              <button 
                onClick={submitOrderToServer} 
                disabled={isUploading}
                className="btn btn-primary" 
                style={{ width: '100%', padding: '1rem', fontWeight: 700, fontSize: '1.1rem', borderRadius: '14px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.75rem', boxShadow: '0 8px 24px rgba(var(--primary-rgb), 0.3)' }}
              >
                {isUploading ? <><Loader2 size={20} className="spin" /> Sedang Memproses...</> : 'Konfirmasi & Kirim Pesanan'}
              </button>

              <button 
                onClick={() => setIsSubmitted(false)} 
                disabled={isUploading}
                style={{ width: '100%', padding: '0.75rem', background: 'transparent', border: 'none', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.95rem', cursor: 'pointer', transition: 'color 0.2s' }}
              >
                Batal / Kembali
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  const getMenuDate = () => {
    if (!menuDateStr) return 'Esok hari';
    const dateObj = new Date(menuDateStr);
    return dateObj.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', animation: 'fadeIn var(--transition-normal)' }}>
      {/* Elegant Header */}
      <div style={{ background: 'var(--surface-color)', padding: '1.5rem', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-sm)', display: 'flex', flexDirection: 'column', gap: '0.5rem', border: '1px solid var(--surface-border)' }}>
        <h1 style={{ fontSize: '1.75rem', margin: 0, fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.5px' }}>Pre-order Menu</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--primary-color)', fontWeight: 600, fontSize: '0.95rem' }}>
          <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--primary-color)' }}></div>
          Jadwal Menu: {menuTypeTab === 'ready' ? 'Setiap Hari' : (loadingMenus ? 'Memuat...' : getMenuDate())}
        </div>
        <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>Pilih menu makanan Anda untuk esok hari. Maksimal 1 per kategori.</p>
      </div>

      {loadingMenus ? (
         <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '4rem 0', color: 'var(--primary-color)', gap: '1rem' }}>
           <Loader2 size={32} className="spin" />
           <span style={{ fontWeight: 500 }}>Menyiapkan menu terbaik...</span>
         </div>
      ) : (
        <>
          {/* Refined Tab Switcher */}
          <div style={{ display: 'flex', background: 'var(--surface-color)', padding: '0.3rem', borderRadius: '100px', border: '1px solid var(--surface-border)', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', margin: '0 auto', maxWidth: '100%' }}>
            <button 
              onClick={() => setMenuTypeTab('preorder')}
              style={{
                flex: 1, padding: '0.75rem 0.5rem', borderRadius: '100px', border: 'none',
                background: menuTypeTab === 'preorder' ? 'var(--primary-color)' : 'transparent',
                color: menuTypeTab === 'preorder' ? '#fff' : 'var(--text-main)',
                fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', transition: 'all 0.3s ease',
                boxShadow: menuTypeTab === 'preorder' ? '0 4px 12px rgba(var(--primary-rgb), 0.3)' : 'none',
                whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}
            >
              Harian (Pre-order)
            </button>
            <button 
              onClick={() => setMenuTypeTab('ready')}
              style={{
                flex: 1, padding: '0.75rem 0.5rem', borderRadius: '100px', border: 'none',
                background: menuTypeTab === 'ready' ? 'var(--primary-color)' : 'transparent',
                color: menuTypeTab === 'ready' ? '#fff' : 'var(--text-main)',
                fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', transition: 'all 0.3s ease',
                boxShadow: menuTypeTab === 'ready' ? '0 4px 12px rgba(var(--primary-rgb), 0.3)' : 'none',
                whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}
            >
              Menu Ready (Tetap)
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
            {/* Sarapan Section */}
            <section>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', paddingBottom: '0.5rem', borderBottom: '2px solid var(--surface-color)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ background: 'rgba(var(--primary-rgb), 0.1)', color: 'var(--primary-color)', padding: '0.5rem', borderRadius: 'var(--radius-sm)' }}>
                    <Coffee size={20} />
                  </div>
                  <h2 style={{ fontSize: '1.35rem', margin: 0, fontWeight: 700 }}>Sarapan</h2>
                </div>
                {selectedBreakfast && <span style={{ background: 'rgba(var(--success-rgb), 0.1)', color: 'var(--success)', padding: '0.25rem 0.75rem', borderRadius: 'var(--radius-full)', fontSize: '0.8rem', fontWeight: 600 }}>1 Terpilih</span>}
              </div>
              
              {menuTypeTab === 'preorder' && hasOrderedBreakfast ? (
                <div style={{ padding: '2rem', textAlign: 'center', background: 'rgba(var(--success-rgb), 0.05)', borderRadius: 'var(--radius-lg)', border: '1px dashed rgba(var(--success-rgb), 0.3)', color: 'var(--success)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
                  <CheckCircle size={36} />
                  <div>
                    <p style={{ margin: '0 0 0.25rem 0', fontWeight: 600, fontSize: '1.1rem' }}>Anda sudah memesan Sarapan</p>
                    <p style={{ margin: 0, fontSize: '0.85rem', opacity: 0.8 }}>Silakan cek Riwayat Pesanan Anda.</p>
                  </div>
                </div>
              ) : menus.breakfast.filter(m => menuTypeTab === 'preorder' ? !m.is_everyday : m.is_everyday).length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center', background: 'var(--surface-color)', borderRadius: 'var(--radius-lg)', color: 'var(--text-muted)', border: '1px dashed var(--surface-border)' }}>
                  <Inbox size={32} style={{ opacity: 0.5, marginBottom: '0.5rem' }} />
                  <p style={{ margin: 0 }}>Belum ada menu sarapan yang tersedia di kategori ini.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {menus.breakfast.filter(m => menuTypeTab === 'preorder' ? !m.is_everyday : m.is_everyday).map(menu => (
                    <MenuCard 
                      key={menu.id} 
                      menu={menu} 
                      isSelected={selectedBreakfast === menu.id}
                      onSelect={() => setSelectedBreakfast(menu.id)}
                      quantity={breakfastQty}
                      onQtyChange={(newQty) => {
                        if (newQty < 1) {
                          setSelectedBreakfast(null);
                        } else {
                          setBreakfastQty(newQty);
                        }
                      }}
                      note={breakfastNote}
                      onNoteChange={setBreakfastNote}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Makan Siang Section */}
            <section>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', paddingBottom: '0.5rem', borderBottom: '2px solid var(--surface-color)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ background: 'rgba(var(--primary-rgb), 0.1)', color: 'var(--primary-color)', padding: '0.5rem', borderRadius: 'var(--radius-sm)' }}>
                    <Utensils size={20} />
                  </div>
                  <h2 style={{ fontSize: '1.35rem', margin: 0, fontWeight: 700 }}>Makan Siang</h2>
                </div>
                {selectedLunch && <span style={{ background: 'rgba(var(--success-rgb), 0.1)', color: 'var(--success)', padding: '0.25rem 0.75rem', borderRadius: 'var(--radius-full)', fontSize: '0.8rem', fontWeight: 600 }}>1 Terpilih</span>}
              </div>
              
              {menuTypeTab === 'preorder' && hasOrderedLunch ? (
                <div style={{ padding: '2rem', textAlign: 'center', background: 'rgba(var(--success-rgb), 0.05)', borderRadius: 'var(--radius-lg)', border: '1px dashed rgba(var(--success-rgb), 0.3)', color: 'var(--success)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
                  <CheckCircle size={36} />
                  <div>
                    <p style={{ margin: '0 0 0.25rem 0', fontWeight: 600, fontSize: '1.1rem' }}>Anda sudah memesan Makan Siang</p>
                    <p style={{ margin: 0, fontSize: '0.85rem', opacity: 0.8 }}>Silakan cek Riwayat Pesanan Anda.</p>
                  </div>
                </div>
              ) : menus.lunch.filter(m => menuTypeTab === 'preorder' ? !m.is_everyday : m.is_everyday).length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center', background: 'var(--surface-color)', borderRadius: 'var(--radius-lg)', color: 'var(--text-muted)', border: '1px dashed var(--surface-border)' }}>
                  <Inbox size={32} style={{ opacity: 0.5, marginBottom: '0.5rem' }} />
                  <p style={{ margin: 0 }}>Belum ada menu makan siang yang tersedia di kategori ini.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {menus.lunch.filter(m => menuTypeTab === 'preorder' ? !m.is_everyday : m.is_everyday).map(menu => (
                    <MenuCard 
                      key={menu.id} 
                      menu={menu} 
                      isSelected={selectedLunch === menu.id}
                      onSelect={() => setSelectedLunch(menu.id)}
                      quantity={lunchQty}
                      onQtyChange={(newQty) => {
                        if (newQty < 1) {
                          setSelectedLunch(null);
                        } else {
                          setLunchQty(newQty);
                        }
                      }}
                      note={lunchNote}
                      onNoteChange={setLunchNote}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}

      {/* Premium Sticky Checkout Bar */}
      {(menuTypeTab === 'ready' || !hasOrderedBreakfast || !hasOrderedLunch) && (selectedBreakfast || selectedLunch) && (
        <div style={{
          position: 'sticky',
          bottom: '90px', /* Ditinggikan agar tidak tertutup bottom navigation */
          left: 0, right: 0,
          background: 'rgba(var(--surface-rgb), 0.85)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          padding: '1.25rem 1.5rem',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid rgba(255,255,255,0.1)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          zIndex: 40,
          animation: 'slideUp 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          transition: 'all 0.3s ease'
        }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 500, marginBottom: '0.25rem' }}>
              Total ({(selectedBreakfast ? breakfastQty : 0) + (selectedLunch ? lunchQty : 0)} Porsi)
            </span>
            <span style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--primary-color)', lineHeight: 1 }}>
              {formatPrice(totalPrice)}
            </span>
          </div>
          <button 
            className="btn btn-primary"
            style={{ 
              padding: '0.85rem 1.5rem', 
              fontSize: '1rem', 
              fontWeight: 600, 
              borderRadius: 'var(--radius-full)',
              boxShadow: '0 4px 12px rgba(var(--primary-rgb), 0.3)'
            }}
            onClick={handleOrder}
          >
            Checkout
          </button>
        </div>
      )}
    </div>
  );
}

function MenuCard({ menu, isSelected, onSelect, quantity, onQtyChange, note, onNoteChange }) {
  const priceFormatted = typeof menu.price === 'number' ? `Rp${menu.price.toLocaleString('id-ID')}` : menu.price;

  return (
    <div 
      onClick={onSelect}
      style={{ 
        padding: '1.25rem 0', 
        display: 'flex', 
        flexDirection: 'column',
        cursor: 'pointer',
        borderBottom: '1px solid rgba(0,0,0,0.06)',
        background: isSelected ? 'rgba(var(--primary-rgb), 0.02)' : 'transparent',
        transition: 'background 0.2s ease',
      }}
    >
      <div style={{ display: 'flex', gap: '1rem', alignItems: 'stretch' }}>
        <div style={{ 
          width: '90px', 
          height: '90px', 
          borderRadius: '12px', 
          overflow: 'hidden', 
          flexShrink: 0,
          background: menu.image_url ? 'transparent' : 'var(--surface-color)',
          border: menu.image_url ? 'none' : '1px solid var(--surface-border)',
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          {menu.image_url ? (
            <img src={`${API_URL}${menu.image_url}`} alt={menu.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <ImageIcon size={28} color="var(--text-muted)" style={{ opacity: 0.4 }} />
          )}
        </div>
        
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <h4 style={{ fontSize: '1.05rem', margin: '0 0 0.35rem 0', fontWeight: 500, color: 'var(--text-main)', lineHeight: 1.3 }}>{menu.name}</h4>
            {menu.stock !== undefined && (
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>
                {menu.stock} porsi
              </p>
            )}
          </div>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '0.5rem' }}>
            <p style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--primary-color)', margin: 0 }}>
              {priceFormatted}
            </p>
            
            {!isSelected ? (
              <button 
                style={{
                  width: '28px', height: '28px',
                  borderRadius: '4px', background: 'var(--primary-color)', color: 'white',
                  border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer'
                }}
              >
                <span style={{ fontSize: '1.4rem', lineHeight: 1, fontWeight: 'normal', marginTop: '-2px' }}>+</span>
              </button>
            ) : (
              <div 
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
                onClick={(e) => e.stopPropagation()}
              >
                <button 
                  onClick={() => onQtyChange(quantity - 1)}
                  style={{ width: '28px', height: '28px', borderRadius: '4px', border: '1px solid var(--primary-color)', background: 'transparent', color: 'var(--primary-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                >
                  <span style={{ fontSize: '1.4rem', lineHeight: 1, fontWeight: 'normal', marginTop: '-3px' }}>-</span>
                </button>
                <span style={{ fontSize: '0.95rem', fontWeight: 600, minWidth: '20px', textAlign: 'center', color: 'var(--text-main)' }}>{quantity}</span>
                <button 
                  onClick={() => onQtyChange(quantity + 1)}
                  style={{ width: '28px', height: '28px', borderRadius: '4px', border: 'none', background: 'var(--primary-color)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                >
                  <span style={{ fontSize: '1.4rem', lineHeight: 1, fontWeight: 'normal', marginTop: '-2px' }}>+</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      
      {isSelected && onNoteChange && (
        <textarea 
          placeholder="Catatan pesanan (opsional)..."
          value={note || ''}
          onChange={(e) => onNoteChange(e.target.value)}
          onClick={(e) => e.stopPropagation()}
          style={{ 
            width: '100%', 
            marginTop: '1rem', 
            padding: '0.75rem', 
            borderRadius: '8px', 
            border: '1px solid var(--surface-border)', 
            background: 'var(--bg-color)',
            color: 'var(--text-main)', 
            fontSize: '0.85rem', 
            resize: 'none', 
            height: '44px',
            fontFamily: 'inherit',
            boxSizing: 'border-box',
            outline: 'none',
            transition: 'border-color 0.2s'
          }}
          onFocus={(e) => e.target.style.borderColor = 'var(--primary-color)'}
          onBlur={(e) => e.target.style.borderColor = 'var(--surface-border)'}
        />
      )}
    </div>
  );
}
