import { useState, useEffect } from 'react';
import { Plus, Trash2, X, Upload, Edit, Power, Image as ImageIcon } from 'lucide-react';
import API_URL from '../../utils/api';

export default function MenuManagement() {
  const [activeTab, setActiveTab] = useState('breakfast');
  const [menus, setMenus] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingMenuId, setEditingMenuId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Form State
  const [formData, setFormData] = useState({
    name: '',
    category: 'breakfast',
    price: '',
    date: '',
    is_active: true,
    is_everyday: false,
    imgFile: null,
    imgPreview: ''
  });

  const fetchMenus = async () => {
    try {
      const response = await fetch(`${API_URL}/api/admin/menus`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await response.json();
      if (response.ok && Array.isArray(data)) {
        setMenus(data);
      } else {
        setMenus([]);
      }
      setLoading(false);
    } catch (err) {
      console.error('Failed to fetch menus', err);
      setMenus([]);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMenus();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const previewUrl = URL.createObjectURL(file);
      setFormData(prev => ({ 
        ...prev, 
        imgFile: file, 
        imgPreview: previewUrl 
      }));
    }
  };

  const handleEditClick = (menu) => {
    setEditingMenuId(menu.id);
    setFormData({
      name: menu.name,
      category: menu.category,
      price: menu.price,
      date: menu.date ? menu.date.split('T')[0] : '',
      is_active: menu.is_active === 1 || menu.is_active === true,
      is_everyday: menu.is_everyday === 1 || menu.is_everyday === true,
      imgFile: null,
      imgPreview: menu.image_url ? `${API_URL}${menu.image_url}` : ''
    });
    setShowAddModal(true);
  };

  const handleToggleActive = async (menu) => {
    const token = localStorage.getItem('token');
    const newStatus = !(menu.is_active === 1 || menu.is_active === true);
    try {
      const submitData = new FormData();
      submitData.append('name', menu.name);
      submitData.append('category', menu.category);
      submitData.append('price', menu.price);
      submitData.append('date', menu.is_everyday ? '' : (menu.date ? menu.date.split('T')[0] : ''));
      submitData.append('is_active', newStatus);
      submitData.append('is_everyday', menu.is_everyday === 1 || menu.is_everyday === true);

      const response = await fetch(`${API_URL}/api/admin/menus/${menu.id}`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` },
        body: submitData
      });
      if (response.ok) await fetchMenus();
      else alert('Gagal mengubah status menu');
    } catch (err) {
      alert('Koneksi gagal');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const token = localStorage.getItem('token');
    const submitData = new FormData();
    submitData.append('name', formData.name);
    submitData.append('category', formData.category);
    submitData.append('price', parseInt(formData.price.toString().replace(/\D/g, '') || 0));
    submitData.append('date', formData.is_everyday ? '' : formData.date);
    submitData.append('is_active', formData.is_active);
    submitData.append('is_everyday', formData.is_everyday);
    if (formData.imgFile) {
      submitData.append('image', formData.imgFile);
    }

    try {
      const url = editingMenuId ? `${API_URL}/api/admin/menus/${editingMenuId}` : `${API_URL}/api/admin/menus`;
      const method = editingMenuId ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method: method,
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: submitData
      });

      if (response.ok) {
        await fetchMenus(); // Refresh data
        // Reset and close
        setFormData({ name: '', category: 'breakfast', price: '', date: '', is_active: true, is_everyday: false, imgFile: null, imgPreview: '' });
        setShowAddModal(false);
        setEditingMenuId(null);
      } else {
        const errorData = await response.json();
        alert('Gagal menyimpan menu: ' + (errorData.error || 'Unknown error'));
      }
    } catch (err) {
      alert('Koneksi ke server gagal');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Yakin ingin menghapus menu ini?')) return;
    const token = localStorage.getItem('token');
    
    try {
      const response = await fetch(`${API_URL}/api/admin/menus/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        await fetchMenus();
      } else {
        const errorData = await response.json();
        alert('Gagal menghapus menu: ' + (errorData.error || 'Unknown error'));
      }
    } catch (err) {
      alert('Koneksi ke server gagal');
    }
  };

  // Filter menus based on tab (categories from MySQL: 'sarapan' / 'makan_siang' or 'breakfast' / 'lunch')
  // Depending on what we seed, let's normalize check
  const filteredMenus = Array.isArray(menus) ? menus.filter(m => {
    if (activeTab === 'breakfast') return m.category === 'breakfast' || m.category === 'sarapan';
    if (activeTab === 'lunch') return m.category === 'lunch' || m.category === 'makan_siang';
    return false;
  }) : [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', animation: 'fadeIn var(--transition-normal)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Manajemen Menu</h1>
          <p>Atur pilihan menu untuk esok hari.</p>
        </div>
        <button className="btn btn-primary" onClick={() => {
          setEditingMenuId(null);
          setFormData({ name: '', category: 'breakfast', price: '', date: '', is_active: true, is_everyday: false, imgFile: null, imgPreview: '' });
          setShowAddModal(true);
        }}>
          <Plus size={20} /> Tambah Menu Baru
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '1rem', borderBottom: '2px solid var(--surface-border)' }}>
        <TabButton active={activeTab === 'breakfast'} onClick={() => setActiveTab('breakfast')}>Sarapan</TabButton>
        <TabButton active={activeTab === 'lunch'} onClick={() => setActiveTab('lunch')}>Makan Siang</TabButton>
      </div>

      {/* Menu List */}
      <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <h3 style={{ fontSize: '1.25rem', margin: 0 }}>
          Opsi Menu {activeTab === 'breakfast' ? 'Sarapan' : 'Makan Siang'}
        </h3>
        
        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>Memuat data menu...</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {filteredMenus.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                {/* Menu Harian */}
                {filteredMenus.filter(m => !m.is_everyday).length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--primary-color)', textTransform: 'uppercase', letterSpacing: '0.05em', borderLeft: '3px solid var(--primary-color)', paddingLeft: '0.5rem', marginBottom: '0.25rem' }}>
                      Menu Harian
                    </div>
                    {filteredMenus.filter(m => !m.is_everyday).map(menu => (
                      <div key={menu.id} style={{
                        display: 'flex', gap: '1.5rem', alignItems: 'center', padding: '1rem',
                        border: '1px solid var(--surface-border)', borderRadius: 'var(--radius-md)',
                        background: 'var(--surface-color)'
                      }}>
                        <div style={{ 
                          width: '80px', 
                          height: '80px', 
                          borderRadius: '8px', 
                          overflow: 'hidden', 
                          flexShrink: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: menu.image_url ? 'transparent' : 'rgba(0,0,0,0.03)',
                          border: menu.image_url ? 'none' : '1px dashed var(--surface-border)'
                        }}>
                          {menu.image_url ? (
                            <img 
                              src={`${API_URL}${menu.image_url}`} 
                              alt={menu.name} 
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                            />
                          ) : (
                            <ImageIcon size={28} color="var(--text-muted)" style={{ opacity: 0.6 }} />
                          )}
                        </div>
                        <div style={{ flex: 1, opacity: (menu.is_active === 1 || menu.is_active === true) ? 1 : 0.5 }}>
                          <h4 style={{ fontSize: '1.125rem', marginBottom: '0.25rem' }}>
                            {menu.name}
                            {!(menu.is_active === 1 || menu.is_active === true) && <span style={{ marginLeft: '0.5rem', fontSize: '0.75rem', color: 'var(--danger)', border: '1px solid var(--danger)', padding: '0.1rem 0.4rem', borderRadius: '4px' }}>Nonaktif</span>}
                          </h4>
                          <p style={{ margin: '0 0 0.5rem 0', color: 'var(--text-muted)', fontSize: '0.875rem' }}>Berlaku untuk: {menu.is_everyday ? 'Setiap Hari' : (menu.date ? menu.date.split('T')[0] : '')}</p>
                          <span className="badge badge-primary">Rp. {menu.price.toLocaleString('id-ID')}</span>
                        </div>
                        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                          <label className="switch" title={(menu.is_active === 1 || menu.is_active === true) ? "Nonaktifkan" : "Aktifkan"}>
                            <input 
                              type="checkbox" 
                              checked={menu.is_active === 1 || menu.is_active === true}
                              onChange={() => handleToggleActive(menu)}
                            />
                            <span className="slider"></span>
                          </label>
                          <button 
                            onClick={() => handleEditClick(menu)}
                            className="btn btn-secondary" 
                            style={{ padding: '0.75rem', color: 'var(--primary-color)' }}
                            title="Edit Menu"
                          >
                            <Edit size={20} />
                          </button>
                          <button 
                            onClick={() => handleDelete(menu.id)}
                            className="btn btn-secondary" 
                            style={{ color: 'var(--danger)', borderColor: 'var(--danger)', padding: '0.75rem' }}
                            title="Hapus Menu"
                          >
                            <Trash2 size={20} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Menu Selalu Ready */}
                {filteredMenus.filter(m => m.is_everyday).length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', borderLeft: '3px solid var(--text-muted)', paddingLeft: '0.5rem', marginBottom: '0.25rem' }}>
                      Menu Selalu Ready (Tetap)
                    </div>
                    {filteredMenus.filter(m => m.is_everyday).map(menu => (
                      <div key={menu.id} style={{
                        display: 'flex', gap: '1.5rem', alignItems: 'center', padding: '1rem',
                        border: '1px solid var(--surface-border)', borderRadius: 'var(--radius-md)',
                        background: 'var(--surface-color)'
                      }}>
                        <div style={{ 
                          width: '80px', 
                          height: '80px', 
                          borderRadius: '8px', 
                          overflow: 'hidden', 
                          flexShrink: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: menu.image_url ? 'transparent' : 'rgba(0,0,0,0.03)',
                          border: menu.image_url ? 'none' : '1px dashed var(--surface-border)'
                        }}>
                          {menu.image_url ? (
                            <img 
                              src={`${API_URL}${menu.image_url}`} 
                              alt={menu.name} 
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                            />
                          ) : (
                            <ImageIcon size={28} color="var(--text-muted)" style={{ opacity: 0.6 }} />
                          )}
                        </div>
                        <div style={{ flex: 1, opacity: (menu.is_active === 1 || menu.is_active === true) ? 1 : 0.5 }}>
                          <h4 style={{ fontSize: '1.125rem', marginBottom: '0.25rem' }}>
                            {menu.name}
                            {!(menu.is_active === 1 || menu.is_active === true) && <span style={{ marginLeft: '0.5rem', fontSize: '0.75rem', color: 'var(--danger)', border: '1px solid var(--danger)', padding: '0.1rem 0.4rem', borderRadius: '4px' }}>Nonaktif</span>}
                          </h4>
                          <p style={{ margin: '0 0 0.5rem 0', color: 'var(--text-muted)', fontSize: '0.875rem' }}>Berlaku untuk: {menu.is_everyday ? 'Setiap Hari' : (menu.date ? menu.date.split('T')[0] : '')}</p>
                          <span className="badge badge-primary">Rp. {menu.price.toLocaleString('id-ID')}</span>
                        </div>
                        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                          <label className="switch" title={(menu.is_active === 1 || menu.is_active === true) ? "Nonaktifkan" : "Aktifkan"}>
                            <input 
                              type="checkbox" 
                              checked={menu.is_active === 1 || menu.is_active === true}
                              onChange={() => handleToggleActive(menu)}
                            />
                            <span className="slider"></span>
                          </label>
                          <button 
                            onClick={() => handleEditClick(menu)}
                            className="btn btn-secondary" 
                            style={{ padding: '0.75rem', color: 'var(--primary-color)' }}
                            title="Edit Menu"
                          >
                            <Edit size={20} />
                          </button>
                          <button 
                            onClick={() => handleDelete(menu.id)}
                            className="btn btn-secondary" 
                            style={{ color: 'var(--danger)', borderColor: 'var(--danger)', padding: '0.75rem' }}
                            title="Hapus Menu"
                          >
                            <Trash2 size={20} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                Belum ada menu di kategori ini.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal Tambah Menu */}
      {showAddModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)',
          zIndex: 9999,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '1rem',
          animation: 'fadeIn 0.2s ease'
        }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '500px', padding: '2rem', position: 'relative' }}>
            <button 
              onClick={() => setShowAddModal(false)}
              style={{
                position: 'absolute', top: '1.5rem', right: '1.5rem',
                background: 'transparent', border: 'none', color: 'var(--text-muted)',
                cursor: 'pointer'
              }}
            >
              <X size={24} />
            </button>
            
            <h2 style={{ marginTop: 0, marginBottom: '1.5rem' }}>{editingMenuId ? 'Edit Menu' : 'Tambah Menu Baru'}</h2>
            
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <label style={{ fontSize: '0.875rem', fontWeight: 600 }}>Nama Menu</label>
                <input 
                  required
                  type="text" 
                  name="name" 
                  value={formData.name} 
                  onChange={handleInputChange}
                  placeholder="Misal: Nasi Goreng Spesial"
                  style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--surface-border)', background: 'var(--bg-color)', color: 'var(--text-main)' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '1rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', flex: 1 }}>
                  <label style={{ fontSize: '0.875rem', fontWeight: 600 }}>Kategori</label>
                  <select 
                    name="category" 
                    value={formData.category} 
                    onChange={handleInputChange}
                    style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--surface-border)', background: 'var(--bg-color)', color: 'var(--text-main)' }}
                  >
                    <option value="breakfast">Sarapan</option>
                    <option value="lunch">Makan Siang</option>
                  </select>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', flex: 1 }}>
                  <label style={{ fontSize: '0.875rem', fontWeight: 600 }}>Harga</label>
                  <input 
                    required
                    type="number" 
                    name="price" 
                    value={formData.price} 
                    onChange={handleInputChange}
                    placeholder="Misal: 15000"
                    style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--surface-border)', background: 'var(--bg-color)', color: 'var(--text-main)' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input 
                  type="checkbox" 
                  name="is_everyday" 
                  checked={formData.is_everyday} 
                  onChange={(e) => setFormData(prev => ({ ...prev, is_everyday: e.target.checked }))}
                  id="isEverydayCheck"
                />
                <label htmlFor="isEverydayCheck" style={{ fontSize: '0.875rem', fontWeight: 600 }}>Menu Selalu Ready (Setiap Hari)</label>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', opacity: formData.is_everyday ? 0.5 : 1 }}>
                <label style={{ fontSize: '0.875rem', fontWeight: 600 }}>Tanggal Berlaku</label>
                <input 
                  required={!formData.is_everyday}
                  disabled={formData.is_everyday}
                  type="date" 
                  name="date" 
                  value={formData.is_everyday ? '' : formData.date} 
                  onChange={handleInputChange}
                  style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--surface-border)', background: 'var(--bg-color)', color: 'var(--text-main)' }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input 
                  type="checkbox" 
                  name="is_active" 
                  checked={formData.is_active} 
                  onChange={(e) => setFormData(prev => ({ ...prev, is_active: e.target.checked }))}
                  id="isActiveCheck"
                />
                <label htmlFor="isActiveCheck" style={{ fontSize: '0.875rem', fontWeight: 600 }}>Menu Aktif (Tampil di Aplikasi Member)</label>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <label style={{ fontSize: '0.875rem', fontWeight: 600 }}>Gambar Menu (Opsional)</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  {formData.imgPreview ? (
                    <img src={formData.imgPreview} alt="Preview" style={{ width: '60px', height: '60px', borderRadius: '8px', objectFit: 'cover', border: '1px solid var(--surface-border)' }} />
                  ) : (
                    <div style={{ width: '60px', height: '60px', borderRadius: '8px', background: 'var(--surface-color)', border: '1px dashed var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Upload size={20} color="var(--text-muted)" />
                    </div>
                  )}
                  <input 
                    type="file" 
                    accept="image/*" 
                    onChange={handleFileChange}
                    style={{ flex: 1 }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                <button type="button" onClick={() => setShowAddModal(false)} className="btn btn-secondary" style={{ flex: 1 }} disabled={isSubmitting}>Batal</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={isSubmitting}>
                  {isSubmitting ? 'Menyimpan...' : 'Simpan Menu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function TabButton({ active, onClick, children }) {
  return (
    <button 
      onClick={onClick}
      style={{
        background: 'transparent',
        border: 'none',
        padding: '0.75rem 1.5rem',
        fontSize: '1rem',
        fontWeight: 600,
        color: active ? 'var(--primary-color)' : 'var(--text-muted)',
        borderBottom: active ? '2px solid var(--primary-color)' : '2px solid transparent',
        marginBottom: '-2px',
        cursor: 'pointer',
        transition: 'all 0.2s ease'
      }}
    >
      {children}
    </button>
  );
}
