// Mock Data for UI Designing

export const mockUser = {
  id: 'u1',
  username: 'fahmi',
  name: 'Fahmi',
  points: 1250,
  role: 'member' // 'member' or 'admin'
};

export const mockAdmin = {
  id: 'a1',
  username: 'admin',
  name: 'Admin Ngolab',
  role: 'admin'
};

export const mockPromos = [
  { id: 'p1', title: 'Diskon 50% Es Teh', desc: 'Tukarkan 500 poin untuk es teh manis segar.', pointsRequired: 500 },
  { id: 'p2', title: 'Gratis Snack Sore', desc: 'Beli makan siang hari ini, dapatkan gratis snack sore.', pointsRequired: 0 }
];

export const mockMenus = {
  breakfast: [
    { id: 'b1', name: 'Nasi Kuning Ngolab', price: 'Rp 15.000', img: '/images/nasi_kuning.png', date: '2026-07-30' },
    { id: 'b2', name: 'Lontong Sayur Padang', price: 'Rp 18.000', img: '/images/lontong_sayur.png', date: '2026-07-30' }
  ],
  lunch: [
    { id: 'l1', name: 'Ayam Geprek Sambal Matah', price: 'Rp 25.000', img: '/images/ayam_geprek.png', date: '2026-07-30' },
    { id: 'l2', name: 'Ricebowl Beef Teriyaki', price: 'Rp 35.000', img: '/images/beef_teriyaki.png', date: '2026-07-30' }
  ]
};

export const mockOrders = [
  // 30 Juli 2026
  { id: 'o1', memberName: 'Fahmi', menuName: 'Nasi Kuning Ngolab (Sarapan)', date: '2026-07-30', paymentProof: '/images/qris/qrisngolab.jpeg' },
  { id: 'o2', memberName: 'Fahmi', menuName: 'Ricebowl Beef Teriyaki (Makan Siang)', date: '2026-07-30', paymentProof: null },
  { id: 'o3', memberName: 'Budi Santoso', menuName: 'Ayam Geprek Sambal Matah (Makan Siang)', date: '2026-07-30', paymentProof: '/images/qris/qrisngolab.jpeg' },
  { id: 'o4', memberName: 'Andi', menuName: 'Lontong Sayur Padang (Sarapan)', date: '2026-07-30', paymentProof: null },
  
  // 31 Juli 2026
  { id: 'o5', memberName: 'Andi', menuName: 'Nasi Kuning Ngolab (Sarapan)', date: '2026-07-31', paymentProof: '/images/qris/qrisngolab.jpeg' },
  { id: 'o6', memberName: 'Fahmi', menuName: 'Ayam Geprek Sambal Matah (Makan Siang)', date: '2026-07-31', paymentProof: null },
  
  // 01 Agustus 2026
  { id: 'o7', memberName: 'Budi Santoso', menuName: 'Ricebowl Beef Teriyaki (Makan Siang)', date: '2026-08-01', paymentProof: '/images/qris/qrisngolab.jpeg' }
];
