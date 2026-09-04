import { useState, useEffect } from 'react';
import { Download, Coffee, Utensils, Pin, Calendar as CalendarIcon, User } from 'lucide-react';
import API_URL from '../../utils/api';

export default function Orders() {
  const [activeTab, setActiveTab] = useState('breakfast');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const getTodayString = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };
  const [selectedDate, setSelectedDate] = useState(getTodayString());

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/admin/orders`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok && Array.isArray(data)) {
        setOrders(data);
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

  const handleExport = (isFiltered = false) => {
    let csvContent = "Kategori,Nama Member,Nomor WA,Menu,Porsi,Catatan,Tanggal,Status\n";
    const dataToExport = isFiltered ? filteredOrders : (Array.isArray(orders) ? orders : []);
    
    dataToExport.forEach(order => {
      const category = (order.category === 'breakfast' || order.category === 'sarapan') ? 'Sarapan' : 'Makan Siang';
      const name = `"${order.memberName}"`;
      const wa = `"${order.memberWa}"`;
      const menu = `"${order.menuName}"`;
      const porsi = order.quantity || 1;
      const dateObj = new Date(order.date);
      const date = `"${dateObj.toLocaleDateString('id-ID')}"`;
      const status = `"${order.status}"`;
      const note = `"${order.notes || ''}"`;
      csvContent += `${category},${name},${wa},${menu},${porsi},${note},${date},${status}\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = isFiltered ? `Data_Pesanan_${selectedDate}.csv` : 'Data_Pesanan_Ngolab.csv';
    link.click();
  };

  const isBreakfast = (cat) => cat === 'breakfast' || cat === 'sarapan';

  const filteredOrders = Array.isArray(orders) ? orders.filter(o => {
    if (!selectedDate) return true;
    // Assuming o.date is in YYYY-MM-DD or ISO string format
    return o.date && o.date.startsWith(selectedDate);
  }) : [];

  const breakfastOrders = filteredOrders.filter(o => isBreakfast(o.category));
  const lunchOrders = filteredOrders.filter(o => !isBreakfast(o.category));

  const calculateTotals = (currentOrdersList) => {
    const totals = {};
    currentOrdersList.forEach(o => {
      totals[o.menuName] = (totals[o.menuName] || 0) + (o.quantity || 1);
    });
    return totals;
  };

  const currentOrders = activeTab === 'breakfast' ? breakfastOrders : lunchOrders;
  const currentTotals = calculateTotals(currentOrders);
  const activeColor = activeTab === 'breakfast' ? 'var(--warning)' : 'var(--success)';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', animation: 'fadeIn var(--transition-normal)' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Daftar Pesanan Keseluruhan</h1>
          <p>Detail seluruh pesanan dan rekapitulasi porsi dari database.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {selectedDate && (
            <button onClick={() => handleExport(true)} className="btn btn-secondary" style={{ borderColor: 'var(--primary-color)', color: 'var(--primary-color)', padding: '0.4rem 0.75rem', fontSize: '0.875rem' }}>
              <Download size={16} /> Ekspor Tgl {selectedDate}
            </button>
          )}
          <button onClick={() => handleExport(false)} className="btn btn-primary" style={{ padding: '0.4rem 0.75rem', fontSize: '0.875rem' }}>
            <Download size={16} /> {selectedDate ? 'Ekspor Semua' : 'Ekspor Spreadsheet'}
          </button>
        </div>
      </div>

      {/* Date Filter */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--surface-color)', padding: '0.5rem 1rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--surface-border)', width: 'fit-content' }}>
        <CalendarIcon size={18} color="var(--text-muted)" />
        <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-muted)', marginRight: '0.5rem' }}>Filter Tanggal:</span>
        <input 
          type="date" 
          value={selectedDate} 
          onChange={(e) => setSelectedDate(e.target.value)}
          style={{ border: 'none', background: 'transparent', color: 'var(--text-main)', outline: 'none', fontSize: '0.875rem' }}
        />
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '1rem', borderBottom: '2px solid var(--surface-border)' }}>
        <button 
          onClick={() => setActiveTab('breakfast')}
          style={{
            padding: '0.75rem 1.5rem',
            background: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'breakfast' ? '3px solid var(--warning)' : '3px solid transparent',
            color: activeTab === 'breakfast' ? 'var(--warning)' : 'var(--text-muted)',
            fontWeight: activeTab === 'breakfast' ? 700 : 500,
            fontSize: '1rem',
            cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            transition: 'all 0.2s ease',
            marginBottom: '-2px'
          }}
        >
          <Coffee size={18} /> Sarapan
        </button>
        <button 
          onClick={() => setActiveTab('lunch')}
          style={{
            padding: '0.75rem 1.5rem',
            background: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'lunch' ? '3px solid var(--success)' : '3px solid transparent',
            color: activeTab === 'lunch' ? 'var(--success)' : 'var(--text-muted)',
            fontWeight: activeTab === 'lunch' ? 700 : 500,
            fontSize: '1rem',
            cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            transition: 'all 0.2s ease',
            marginBottom: '-2px'
          }}
        >
          <Utensils size={18} /> Makan Siang
        </button>
      </div>

      {loading ? (
        <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>Memuat data pesanan...</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          {/* Statistics Cards */}
          <div>
            <h3 style={{ fontSize: '1.125rem', marginBottom: '1rem', color: 'var(--text-muted)' }}>Rekapitulasi Porsi Dimasak</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1rem' }}>
              {Object.keys(currentTotals).length > 0 ? (
                Object.entries(currentTotals).map(([menuName, count]) => (
                  <div key={menuName} className="glass-panel" style={{ padding: '1.5rem', borderTop: `4px solid ${activeColor}` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                      <h4 style={{ margin: 0, fontSize: '1rem', lineHeight: 1.4, color: 'var(--text-muted)' }}>
                        {menuName}
                      </h4>
                      <div style={{ background: `color-mix(in srgb, ${activeColor} 15%, transparent)`, color: activeColor, width: '32px', height: '32px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Pin size={16} />
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.25rem' }}>
                      <span style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1 }}>{count}</span>
                      <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-muted)' }}>Porsi</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', gridColumn: '1 / -1', color: 'var(--text-muted)' }}>
                  Belum ada pesanan untuk kategori ini.
                </div>
              )}
            </div>
          </div>

          {/* Detailed Table */}
          <div>
            <h3 style={{ fontSize: '1.125rem', marginBottom: '1rem', color: 'var(--text-muted)' }}>Rincian Pemesan</h3>
            <div style={{ background: 'var(--surface-color)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--surface-border)', overflow: 'hidden' }}>
              
              {/* Header Bar */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr 1fr', gap: '1rem', padding: '1rem 1.5rem', borderBottom: '1px solid var(--surface-border)', fontWeight: 600, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                <div>Nama Member</div>
                <div>Menu Dipesan</div>
                <div>Tanggal Pesanan</div>
              </div>

              {/* List Items */}
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {currentOrders.length > 0 ? (
                  currentOrders.sort((a, b) => new Date(b.date) - new Date(a.date)).map((order, idx) => (
                    <div key={order.id} style={{ 
                      display: 'grid', 
                      gridTemplateColumns: '1fr 2fr 1fr', 
                      gap: '1rem', 
                      alignItems: 'center', 
                      padding: '1rem 1.5rem', 
                      borderBottom: idx !== currentOrders.length - 1 ? '1px solid var(--surface-border)' : 'none',
                      background: 'var(--bg-color)',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'color-mix(in srgb, var(--primary-color) 15%, transparent)', color: 'var(--primary-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <User size={14} />
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{order.memberName}</span>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{order.memberWa}</span>
                        </div>
                      </div>

                      <div style={{ fontSize: '0.875rem', color: 'var(--text-main)', fontWeight: 500 }}>
                        {order.menuName} <span style={{ color: 'var(--primary-color)', fontWeight: 600 }}>({order.quantity || 1} Porsi)</span>
                        {order.notes && (
                          <div style={{ marginTop: '0.25rem', fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic', display: 'flex', alignItems: 'flex-start', gap: '0.25rem' }}>
                            <span style={{ fontWeight: 600 }}>Catatan:</span> {order.notes}
                          </div>
                        )}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                        <CalendarIcon size={14} />
                        {new Date(order.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </div>
                    </div>
                  ))
                ) : (
                  <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                    Tidak ada data pesanan.
                  </div>
                )}
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
}
