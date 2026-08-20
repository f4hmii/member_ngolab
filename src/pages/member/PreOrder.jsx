import { useState, useEffect } from 'react';
import { Check, Upload, CheckCircle, Coffee, Utensils, Inbox, ArrowLeft, Loader2, Image as ImageIcon } from 'lucide-react';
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
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [proofFile, setProofFile] = useState(null);
  const [isUploaded, setIsUploaded] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  
  const [selectedVoucherId, setSelectedVoucherId] = useState('');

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
      const menuIds = [];
      let orderDate = '';
      if (selectedBreakfast) {
        menuIds.push(selectedBreakfast);
        orderDate = menus.breakfast.find(m => m.id === selectedBreakfast).date;
      }
      if (selectedLunch) {
        menuIds.push(selectedLunch);
        orderDate = orderDate || menus.lunch.find(m => m.id === selectedLunch).date;
      }

      const quantities = {};
      if (selectedBreakfast) {
        quantities[selectedBreakfast] = breakfastQty;
      }
      if (selectedLunch) {
        quantities[selectedLunch] = lunchQty;
      }

      const formData = new FormData();
      formData.append('menu_ids', JSON.stringify(menuIds));
      formData.append('quantities', JSON.stringify(quantities));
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
      setProofFile(file);
    }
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

  const menuDateStr = menus.breakfast?.[0]?.date || menus.lunch?.[0]?.date;
  const menuDateOnly = menuDateStr ? menuDateStr.split('T')[0] : '';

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
      <div className="glass-panel" style={{ textAlign: 'center', padding: '1.25rem 1rem' }}>
        <h2 style={{ fontSize: '1.15rem', margin: '0 0 0.25rem 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
          <CheckCircle size={20} color="var(--success)" /> Selesaikan Pembayaran
        </h2>
        <p style={{ fontSize: '0.75rem', margin: '0 0 1rem 0', color: 'var(--text-muted)' }}>Pesanan Anda sudah siap dikirim.</p>
        
        <div style={{ margin: '0 0 1rem 0', padding: '0.75rem', background: 'var(--surface-color)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--surface-border)', textAlign: 'left' }}>
          {breakfastMenu && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', fontSize: '0.8rem' }}>
              <span style={{ color: 'var(--text-main)' }}>{breakfastMenu.name} <span style={{ color: 'var(--primary-color)', fontWeight: 600 }}>({breakfastQty}x)</span></span>
              <span style={{ color: 'var(--text-muted)' }}>{formatPrice(parsePrice(breakfastMenu.price) * breakfastQty)}</span>
            </div>
          )}
          {lunchMenu && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', fontSize: '0.8rem' }}>
              <span style={{ color: 'var(--text-main)' }}>{lunchMenu.name} <span style={{ color: 'var(--primary-color)', fontWeight: 600 }}>({lunchQty}x)</span></span>
              <span style={{ color: 'var(--text-muted)' }}>{formatPrice(parsePrice(lunchMenu.price) * lunchQty)}</span>
            </div>
          )}
          {(breakfastMenu || lunchMenu) && <div style={{ borderTop: '1px dashed var(--surface-border)', margin: '0.5rem 0' }}></div>}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Subtotal</span>
            <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{formatPrice(totalPrice)}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: discountAmount > 0 ? '0.5rem' : '0.75rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Voucher</span>
            <select 
              value={selectedVoucherId}
              onChange={(e) => setSelectedVoucherId(e.target.value)}
              style={{ padding: '0.25rem 0.5rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--primary-color)', background: 'var(--bg-color)', fontSize: '0.75rem', maxWidth: '160px' }}
            >
              <option value="">-- Tanpa Voucher --</option>
              {activeVouchers.map(v => (
                <option key={v.id} value={v.id}>{v.title}</option>
              ))}
            </select>
          </div>

          {discountAmount > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', color: 'var(--success)' }}>
              <span style={{ fontSize: '0.75rem' }}>Potongan Diskon</span>
              <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>- {formatPrice(discountAmount)}</span>
            </div>
          )}

          <div style={{ borderTop: '1px solid var(--surface-border)', paddingTop: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Total Tagihan</span>
            <span style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--primary-color)' }}>
              {formatPrice(finalPrice)}
            </span>
          </div>
        </div>

        <p style={{ fontSize: '0.85rem', fontWeight: 600, margin: '0 0 0.5rem 0' }}>Scan QRIS untuk Pembayaran:</p>
        <div style={{ 
          width: '250px', height: '250px', 
          borderRadius: 'var(--radius-sm)', 
          overflow: 'hidden', 
          border: '2px solid var(--surface-border)', 
          padding: '0.5rem', 
          background: 'white',
          boxShadow: 'var(--shadow-sm)',
          margin: '0 auto 0.75rem auto'
        }}>
          <img src="/images/qris/qrisngolabminisize.jpeg" alt="QRIS Pembayaran Ngolab" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
        </div>
        
        {isUploaded ? (
          <div style={{ color: 'var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', fontWeight: 600, fontSize: '0.85rem', padding: '0.75rem', background: 'var(--surface-color)', borderRadius: 'var(--radius-sm)' }}>
            <Check size={18} /> Pesanan dan Bukti Terkirim!
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', alignItems: 'center' }}>
            <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.3 }}>
              Upload bukti transfer sekarang, atau <b>kosongi</b> jika bayar di lokasi.
            </p>
            <label style={{ 
              display: 'inline-flex', 
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              padding: '0.65rem 1rem', 
              background: 'var(--primary-color)', 
              color: 'white', 
              borderRadius: 'var(--radius-full)', 
              cursor: 'pointer', 
              fontWeight: 600,
              fontSize: '0.85rem',
              width: '100%',
              transition: 'all 0.2s ease',
              opacity: (proofFile || isUploading) ? 0.7 : 1
            }}>
              <Upload size={16} /> {proofFile ? 'File Terpilih' : 'Upload Bukti Bayar'}
              <input 
                type="file" 
                accept="image/*" 
                onChange={handleFileUpload} 
                style={{ display: 'none' }} 
                disabled={!!proofFile || isUploading}
              />
            </label>
              {proofFile && <p style={{ margin: 0, fontSize: '0.75rem' }}>{proofFile.name}</p>}
              
              <button 
                onClick={submitOrderToServer} 
                disabled={isUploading}
                className="btn btn-primary" 
                style={{ width: '100%', marginTop: '0.5rem' }}
              >
                {isUploading ? 'Mengirim...' : 'Kirim Pesanan Sekarang'}
              </button>
            </div>
          )}

        <button onClick={() => { 
          window.location.reload();
        }} className="btn btn-secondary" style={{ marginTop: '0.5rem', width: '100%', padding: '0.75rem' }}>
          Kembali ke Menu Utama
        </button>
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
      <div>
        <h1 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>Pre-order Menu</h1>
        <p style={{ margin: '0 0 0.5rem 0', fontWeight: 600, color: 'var(--primary-color)' }}>
          Jadwal Menu: {loadingMenus ? 'Memuat...' : getMenuDate()}
        </p>
        <p style={{ margin: 0, fontSize: '0.875rem' }}>Pilih menu makanan Anda. Maksimal 1 per kategori.</p>
      </div>

      {loadingMenus ? (
         <div style={{ textAlign: 'center', padding: '2rem' }}>Memuat menu dari database...</div>
      ) : (
        <>
          <section>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Sarapan</h2>
              {selectedBreakfast && <span className="badge badge-success">1 Dipilih</span>}
            </div>
            
            {menus.breakfast.length === 0 ? (
              <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                <p style={{ margin: 0 }}>Belum ada menu sarapan yang tersedia saat ini.</p>
              </div>
            ) : hasOrderedBreakfast ? (
              <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--success)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                <CheckCircle size={32} />
                <p style={{ margin: 0, fontWeight: 600 }}>Anda sudah memesan Sarapan</p>
                <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)' }}>Silakan cek Riwayat Pesanan Anda.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {menus.breakfast.map(menu => (
                  <MenuCard 
                    key={menu.id} 
                    menu={menu} 
                    isSelected={selectedBreakfast === menu.id}
                    onSelect={() => setSelectedBreakfast(menu.id)}
                    quantity={breakfastQty}
                    onQtyChange={setBreakfastQty}
                  />
                ))}
              </div>
            )}
          </section>

          <section>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Makan Siang</h2>
              {selectedLunch && <span className="badge badge-success">1 Dipilih</span>}
            </div>
            
            {menus.lunch.length === 0 ? (
              <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                <p style={{ margin: 0 }}>Belum ada menu makan siang yang tersedia saat ini.</p>
              </div>
            ) : hasOrderedLunch ? (
              <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--success)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                <CheckCircle size={32} />
                <p style={{ margin: 0, fontWeight: 600 }}>Anda sudah memesan Makan Siang</p>
                <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)' }}>Silakan cek Riwayat Pesanan Anda.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {menus.lunch.map(menu => (
                  <MenuCard 
                    key={menu.id} 
                    menu={menu} 
                    isSelected={selectedLunch === menu.id}
                    onSelect={() => setSelectedLunch(menu.id)}
                    quantity={lunchQty}
                    onQtyChange={setLunchQty}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {(!hasOrderedBreakfast || !hasOrderedLunch) && (
        <div style={{
          position: 'sticky',
          bottom: '80px',
          left: 0, right: 0,
          background: 'var(--glass-bg)',
          backdropFilter: 'var(--glass-blur)',
          padding: '1rem',
          borderRadius: 'var(--radius-md)',
          border: 'var(--glass-border)',
          boxShadow: 'var(--glass-shadow)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          zIndex: 20,
          marginTop: '1rem'
        }}>
          <div>
            <p style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>{formatPrice(totalPrice)}</p>
            <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              {(selectedBreakfast ? breakfastQty : 0) + (selectedLunch ? lunchQty : 0)} Porsi Terpilih
            </p>
          </div>
          <button 
            className="btn btn-primary"
            disabled={!selectedBreakfast && !selectedLunch}
            onClick={handleOrder}
          >
            Lanjut Pembayaran
          </button>
        </div>
      )}
    </div>
  );
}

function MenuCard({ menu, isSelected, onSelect, quantity, onQtyChange }) {
  const priceFormatted = typeof menu.price === 'number' ? `Rp. ${menu.price.toLocaleString('id-ID')}` : menu.price;

  return (
    <div 
      className="glass-panel" 
      onClick={onSelect}
      style={{ 
        padding: '0.75rem', 
        display: 'flex', 
        gap: '1rem', 
        cursor: 'pointer',
        border: isSelected ? '2px solid var(--primary-color)' : 'var(--glass-border)',
        background: isSelected ? 'var(--surface-color)' : 'var(--glass-bg)',
        position: 'relative',
        transition: 'all 0.2s ease'
      }}
    >
      <div style={{ 
        width: '80px', 
        height: '80px', 
        borderRadius: 'var(--radius-sm)', 
        overflow: 'hidden', 
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: menu.image_url ? 'transparent' : 'rgba(0,0,0,0.03)',
        border: menu.image_url ? 'none' : '1px dashed var(--surface-border)',
        boxSizing: 'border-box'
      }}>
        {menu.image_url ? (
          <img src={`${API_URL}${menu.image_url}`} alt={menu.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <ImageIcon size={28} color="var(--text-muted)" style={{ opacity: 0.6 }} />
        )}
      </div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <h4 style={{ fontSize: '1rem', margin: '0 0 0.25rem 0' }}>{menu.name}</h4>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
          <p style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--primary-color)', margin: 0 }}>
            {priceFormatted}
          </p>
          
          {isSelected && onQtyChange && (
            <div 
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--bg-color)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--surface-border)', padding: '0.15rem' }}
              onClick={(e) => e.stopPropagation()}
            >
              <button 
                onClick={() => onQtyChange(Math.max(1, quantity - 1))}
                style={{ width: '24px', height: '24px', borderRadius: 'var(--radius-sm)', border: 'none', background: 'var(--surface-color)', color: 'var(--text-main)', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
              >
                -
              </button>
              <span style={{ fontSize: '0.875rem', fontWeight: 600, minWidth: '16px', textAlign: 'center' }}>{quantity}</span>
              <button 
                onClick={() => onQtyChange(quantity + 1)}
                style={{ width: '24px', height: '24px', borderRadius: 'var(--radius-sm)', border: 'none', background: 'var(--surface-color)', color: 'var(--text-main)', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
              >
                +
              </button>
            </div>
          )}
        </div>
      </div>
      
      <div style={{
        width: '24px', height: '24px',
        borderRadius: '50%',
        border: isSelected ? 'none' : '2px solid var(--text-muted)',
        background: isSelected ? 'var(--primary-color)' : 'transparent',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: 'white',
        alignSelf: 'center'
      }}>
        {isSelected && <Check size={16} />}
      </div>
    </div>
  );
}
