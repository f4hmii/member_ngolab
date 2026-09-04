import { useState, useEffect, useMemo } from 'react';
import { Download, Image, Calendar as CalendarIcon, User, X, ChevronLeft, ChevronRight, CheckCircle, XCircle } from 'lucide-react';
import API_URL from '../../utils/api';

export default function PaymentVerification() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [previewImage, setPreviewImage] = useState(null);
  const [showCalendar, setShowCalendar] = useState(false);

  const [selectedDate, setSelectedDate] = useState('');
  const [calendarViewDate, setCalendarViewDate] = useState(new Date());

  const fetchOrders = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/admin/orders`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok && Array.isArray(data)) {
        setOrders(data);
        
        // Auto select latest date if none selected
        if (!selectedDate && data.length > 0) {
          const uniqueDates = [...new Set(data.map(o => o.date ? o.date.split('T')[0] : ''))].filter(Boolean).sort((a, b) => new Date(b) - new Date(a));
          const initialDate = uniqueDates.find(dateStr => {
            const day = new Date(dateStr).getDay();
            return day !== 0 && day !== 6;
          }) || uniqueDates[0] || '';
          
          setSelectedDate(initialDate);
          if (initialDate) setCalendarViewDate(new Date(initialDate));
        }
      } else {
        setOrders([]);
      }
      setLoading(false);
    } catch (err) {
      console.error('Failed to fetch orders', err);
      setOrders([]);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const uniqueDates = Array.isArray(orders) ? [...new Set(orders.map(o => o.date ? o.date.split('T')[0] : ''))].filter(Boolean) : [];

  // Kalender Navigation
  const currentYear = calendarViewDate.getFullYear();
  const currentMonth = calendarViewDate.getMonth();

  const handlePrevMonth = (e) => {
    e.stopPropagation();
    setCalendarViewDate(new Date(currentYear, currentMonth - 1, 1));
  };

  const handleNextMonth = (e) => {
    e.stopPropagation();
    setCalendarViewDate(new Date(currentYear, currentMonth + 1, 1));
  };

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay(); // 0 is Sunday
  
  const calendarDays = [];
  for (let i = 0; i < firstDayOfMonth; i++) {
    calendarDays.push(null);
  }
  for (let i = 1; i <= daysInMonth; i++) {
    calendarDays.push(i);
  }

  const handleExport = () => {
    let csvContent = "Kategori,Nama Member,Menu,Porsi,Tanggal,Status\n";
    const dataToExport = Array.isArray(orders) ? orders : [];
    dataToExport.forEach(order => {
      const category = (order.category === 'breakfast' || order.category === 'sarapan') ? 'Sarapan' : 'Makan Siang';
      const name = `"${order.memberName}"`;
      const menu = `"${order.menuName}"`;
      const porsi = order.quantity || 1;
      const date = `"${order.date ? order.date.split('T')[0] : ''}"`;
      const status = `"${order.status}"`;
      csvContent += `${category},${name},${menu},${porsi},${date},${status}\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'Data_Pembayaran_Ngolab.csv';
    link.click();
  };

  const formatDateString = (day) => {
    return `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  };

  // Group Orders by Member
  const filteredOrders = Array.isArray(orders) ? orders.filter(o => o.date && o.date.split('T')[0] === selectedDate) : [];
  const groupedOrders = useMemo(() => {
    const groups = {};
    filteredOrders.forEach(o => {
      if (!groups[o.memberName]) {
        groups[o.memberName] = [];
      }
      groups[o.memberName].push(o);
    });
    return groups;
  }, [filteredOrders]);

  const calculateTotal = (userOrders) => {
    let total = 0;
    let totalDiscount = 0;
    userOrders.forEach(order => {
      total += (parseInt(order.price) || 0) * (order.quantity || 1);
      totalDiscount += parseInt(order.discount_applied) || 0;
    });
    // Ensure total isn't negative just in case
    const finalTotal = Math.max(0, total - totalDiscount);
    return { finalTotal, totalDiscount };
  };

  const handleVerifyGroup = async (userOrders, newStatus) => {
    const token = localStorage.getItem('token');
    try {
      await Promise.all(userOrders.map(order => 
        fetch(`${API_URL}/api/admin/orders/${order.id}/verify`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ status: newStatus })
        })
      ));
      
      // Refresh
      fetchOrders();
    } catch (err) {
      alert('Gagal memverifikasi pesanan');
    }
  };

  const handleVerifyAll = async () => {
    // Ambil semua pesanan yang belum lunas (termasuk pending atau ditolak)
    const pendingOrders = filteredOrders.filter(o => o.status !== 'approved');
    
    if (pendingOrders.length === 0) {
      alert('Tidak ada pesanan yang bisa di-Acc (semua sudah Lunas).');
      return;
    }

    if (!window.confirm(`Yakin ingin menyetujui (Acc) ${pendingOrders.length} pesanan sekaligus?`)) {
      return;
    }

    const token = localStorage.getItem('token');
    try {
      await Promise.all(pendingOrders.map(order => 
        fetch(`${API_URL}/api/admin/orders/${order.id}/verify`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ status: 'approved' })
        })
      ));
      
      fetchOrders();
    } catch (err) {
      alert('Gagal memverifikasi pesanan secara massal');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', animation: 'fadeIn var(--transition-normal)' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Verifikasi Pembayaran</h1>
          <p>Verifikasi bukti pembayaran pesanan member per tanggal.</p>
        </div>
        <button onClick={handleExport} className="btn btn-primary">
          <Download size={20} /> Ekspor Spreadsheet
        </button>
      </div>

      {/* Main Container */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', alignItems: 'stretch' }}>
        
        {/* Date Header (Clickable to open calendar) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Data Pesanan:</h2>
          <button 
            onClick={() => setShowCalendar(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem',
              padding: '0.5rem 1rem',
              background: 'var(--surface-color)',
              border: '1px solid var(--primary-color)',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--primary-color)',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
            }}
          >
            <CalendarIcon size={18} />
            {selectedDate ? new Date(selectedDate).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : 'Pilih Tanggal'}
          </button>
        </div>

        {/* Calendar Popup Modal */}
        {showCalendar && (
          <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.5)',
            zIndex: 9999,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '1rem',
            animation: 'fadeIn 0.2s ease'
          }} onClick={() => setShowCalendar(false)}>
            <div className="glass-panel" style={{ padding: '1.5rem', width: '320px', maxWidth: '100%', position: 'relative' }} onClick={(e) => e.stopPropagation()}>
              <button 
                onClick={() => setShowCalendar(false)}
                style={{
                  position: 'absolute', top: '1.25rem', right: '1.25rem',
                  background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer'
                }}
              >
                <X size={20} />
              </button>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', borderBottom: '1px solid var(--surface-border)', paddingBottom: '0.75rem', paddingRight: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <CalendarIcon size={18} color="var(--primary-color)" />
                  <h3 style={{ margin: 0, fontSize: '1.125rem' }}>
                    {calendarViewDate.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}
                  </h3>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button onClick={handlePrevMonth} style={{ background: 'var(--surface-color)', border: '1px solid var(--surface-border)', borderRadius: 'var(--radius-sm)', padding: '0.25rem', cursor: 'pointer', display: 'flex', color: 'var(--text-main)' }}>
                    <ChevronLeft size={16} />
                  </button>
                  <button onClick={handleNextMonth} style={{ background: 'var(--surface-color)', border: '1px solid var(--surface-border)', borderRadius: 'var(--radius-sm)', padding: '0.25rem', cursor: 'pointer', display: 'flex', color: 'var(--text-main)' }}>
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '0.25rem', textAlign: 'center', marginBottom: '0.5rem' }}>
                {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((day, idx) => (
                  <div key={day} style={{ fontSize: '0.75rem', fontWeight: 600, color: (idx === 0 || idx === 6) ? 'var(--danger)' : 'var(--text-muted)' }}>{day}</div>
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '0.25rem' }}>
                {calendarDays.map((day, idx) => {
                  if (!day) return <div key={idx} />;
                  
                  const dateStr = formatDateString(day);
                  const isSelected = selectedDate === dateStr;
                  const hasOrder = uniqueDates.includes(dateStr);
                  const dayOfWeek = new Date(dateStr).getDay();
                  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

                  return (
                    <button
                      key={idx}
                      disabled={isWeekend}
                      onClick={() => {
                         // Let them select any valid day even if no orders
                        setSelectedDate(dateStr);
                        setShowCalendar(false);
                      }}
                      style={{
                        aspectRatio: '1',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        borderRadius: 'var(--radius-sm)',
                        border: '1px solid ' + (isSelected ? 'var(--primary-color)' : (hasOrder ? 'var(--primary-color)' : 'var(--surface-border)')),
                        background: isSelected ? 'var(--primary-color)' : (isWeekend ? 'var(--surface-color)' : 'transparent'),
                        color: isWeekend ? 'var(--text-muted)' : (isSelected ? 'white' : 'var(--text-main)'),
                        fontWeight: isSelected ? 700 : 500,
                        fontSize: '0.875rem',
                        cursor: isWeekend ? 'not-allowed' : 'pointer',
                        opacity: isWeekend ? 0.6 : 1,
                        transition: 'all 0.2s ease',
                        position: 'relative'
                      }}
                      title={isWeekend ? 'Libur Akhir Pekan' : (hasOrder ? 'Ada Pesanan' : 'Tidak ada pesanan')}
                    >
                      {day}
                      {hasOrder && !isSelected && !isWeekend && (
                        <div style={{ position: 'absolute', bottom: '2px', width: '4px', height: '4px', borderRadius: '50%', background: 'var(--primary-color)' }} />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Orders Section */}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          
          {loading ? (
             <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>Memuat data pesanan...</div>
          ) : Object.keys(groupedOrders).length === 0 ? (
             <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
               Belum ada pesanan masuk di tanggal {selectedDate ? new Date(selectedDate).toLocaleDateString('id-ID') : 'ini'}.
             </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', background: 'var(--surface-color)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--surface-border)', overflow: 'hidden' }}>
              
              {/* Header Bar */}
              <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 2fr 1fr 2fr', gap: '1rem', padding: '0.75rem 1.25rem', borderBottom: '1px solid var(--surface-border)', fontWeight: 600, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', alignItems: 'center' }}>
                <div>Nama Member</div>
                <div>Menu Dipesan</div>
                <div>Status</div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '1rem' }}>
                  <span>Bukti & Aksi</span>
                  <button 
                    onClick={handleVerifyAll}
                    className="btn btn-primary" 
                    style={{ background: 'var(--success)', borderColor: 'var(--success)', padding: '0.35rem 0.75rem', fontSize: '0.7rem', color: 'white', borderRadius: 'var(--radius-full)' }}
                  >
                    Acc Semua
                  </button>
                </div>
              </div>

              {/* List Items */}
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {Object.entries(groupedOrders).map(([memberName, userOrders], groupIdx) => {
                  return (
                    <div key={memberName} style={{ display: 'flex', flexDirection: 'column', borderTop: groupIdx !== 0 ? '1px solid var(--surface-border)' : 'none', paddingBottom: '0' }}>
                      {userOrders.map((order, idx) => (
                        <div key={order.id} style={{ 
                          display: 'grid', 
                          gridTemplateColumns: '1.5fr 2fr 1fr 2fr', 
                          gap: '1rem', 
                          alignItems: 'center', 
                          padding: '0.75rem 1.25rem', 
                          borderBottom: idx !== userOrders.length - 1 ? '1px solid var(--surface-border)' : 'none',
                          background: 'var(--bg-color)',
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            {idx === 0 ? (
                              <>
                                <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'color-mix(in srgb, var(--primary-color) 15%, transparent)', color: 'var(--primary-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                  <User size={14} />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                  <span style={{ fontWeight: 600, fontSize: '0.875rem', lineHeight: 1.2 }}>{memberName}</span>
                                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                                    Tagihan: <strong style={{ color: 'var(--text-main)' }}>Rp {calculateTotal(userOrders).finalTotal.toLocaleString('id-ID')}</strong>
                                  </span>
                                  {calculateTotal(userOrders).totalDiscount > 0 && (
                                    <span style={{ fontSize: '0.65rem', color: 'var(--success)', marginTop: '2px', fontWeight: 600 }}>
                                      (Termasuk Diskon Rp {calculateTotal(userOrders).totalDiscount.toLocaleString('id-ID')})
                                    </span>
                                  )}
                                </div>
                              </>
                            ) : (
                              <span style={{ paddingLeft: '40px', fontSize: '0.875rem', color: 'var(--text-muted)' }}>↳</span>
                            )}
                          </div>

                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontSize: '0.875rem', color: 'var(--text-main)', fontWeight: 500 }}>
                              {order.menuName} <span style={{ color: 'var(--primary-color)', fontWeight: 600 }}>({order.quantity || 1} Porsi)</span>
                            </span>
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                              {(order.category === 'breakfast' || order.category === 'sarapan') ? 'Sarapan' : 'Makan Siang'}
                            </span>
                            {order.notes && (
                              <span style={{ 
                                fontSize: '0.7rem', 
                                color: 'var(--primary-color)', 
                                marginTop: '3px',
                                fontStyle: 'italic',
                                display: 'flex',
                                alignItems: 'flex-start',
                                gap: '0.25rem',
                                lineHeight: 1.4
                              }}>
                                <span style={{ fontWeight: 700, fontStyle: 'normal' }}>📝</span> {order.notes}
                              </span>
                            )}
                          </div>

                          <div>
                            <span className={`badge ${
                              order.status === 'approved' ? 'badge-success' : 
                              order.status === 'pending' ? 'badge-warning' : 
                              order.status === 'rejected' ? 'badge-danger' : 'badge-secondary'
                            }`} style={{ 
                              fontSize: '0.65rem', 
                              padding: '0.2rem 0.5rem', 
                              fontWeight: 600,
                              whiteSpace: 'nowrap',
                              display: 'inline-block',
                              textAlign: 'center'
                            }}>
                              {order.status === 'approved' ? 'LUNAS' : order.status === 'pending' ? 'MENUNGGU' : order.status === 'rejected' ? 'DITOLAK' : 'BELUM BAYAR'}
                            </span>
                          </div>
                          
                          <div style={{ textAlign: 'right', display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', alignItems: 'center' }}>
                            {order.paymentProof ? (
                              <button className="btn btn-secondary" style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem', whiteSpace: 'nowrap', borderRadius: 'var(--radius-full)' }} onClick={() => setPreviewImage(`${API_URL}${order.paymentProof}`)}>
                                <Image size={12} style={{ marginRight: '0.25rem' }} /> Bukti
                              </button>
                            ) : (
                              <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontStyle: 'italic', marginRight: '0.5rem' }}>Tanpa Bukti</span>
                            )}

                            {order.status !== 'rejected' && (
                              <button 
                                className="btn btn-secondary" 
                                style={{ color: 'var(--danger)', borderColor: 'var(--danger)', padding: '0.35rem 0.75rem', fontSize: '0.75rem', borderRadius: 'var(--radius-full)' }}
                                onClick={() => handleVerifyGroup([order], 'rejected')}
                              >
                                <XCircle size={14} style={{ marginRight: '0.25rem' }} /> Tolak
                              </button>
                            )}
                            {order.status !== 'approved' && (
                              <button 
                                className="btn btn-primary" 
                                style={{ background: 'var(--success)', borderColor: 'var(--success)', padding: '0.35rem 0.75rem', fontSize: '0.75rem', color: 'white', borderRadius: 'var(--radius-full)' }}
                                onClick={() => handleVerifyGroup([order], 'approved')}
                              >
                                <CheckCircle size={14} style={{ marginRight: '0.25rem' }} /> Lunas
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Image Preview Modal */}
      {previewImage && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.8)',
          zIndex: 9999,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '2rem',
          animation: 'fadeIn 0.2s ease'
        }} onClick={() => setPreviewImage(null)}>
          <div style={{ position: 'relative', maxWidth: '90%', maxHeight: '90%' }} onClick={(e) => e.stopPropagation()}>
            <button 
              onClick={() => setPreviewImage(null)}
              style={{
                position: 'absolute', top: '-40px', right: 0,
                background: 'transparent', border: 'none', color: 'white',
                cursor: 'pointer', padding: '0.5rem', display: 'flex'
              }}
            >
              <X size={32} />
            </button>
            <img src={previewImage} alt="Bukti Pembayaran" style={{ maxWidth: '100%', maxHeight: '80vh', borderRadius: 'var(--radius-sm)', objectFit: 'contain', background: 'white' }} />
          </div>
        </div>
      )}
    </div>
  );
}
