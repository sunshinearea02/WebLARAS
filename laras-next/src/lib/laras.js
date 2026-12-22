/**
 * Konfigurasi wilayah LARAS: salinan config/laras.php versi Laravel.
 * Kontak darurat mengikuti situs resmi BPBD Provinsi Jawa Timur
 * (web.bpbd.jatimprov.go.id: beranda, /kedudukan-alamat/, /bpbd-kab-kota/), dicek 25 Nov 2026.
 */
export const LARAS = {
  desa: process.env.LARAS_DESA || 'Kemiri',
  kecamatan: process.env.LARAS_KECAMATAN || 'Pacet',
  kabupaten: process.env.LARAS_KABUPATEN || 'Mojokerto',

  center: [-7.661646, 112.516094],
  zoom: 16,

  stasiun: {
    nama: 'Stasiun Utama LARAS',
    lokasi: 'Desa Kemiri, Kec. Pacet',
    ket: 'Raspberry Pi: gateway LoRa, analisis AI, dan pengirim data ke server',
    lat: -7.661646,
    lng: 112.516094,
  },

  jenisPosko: {
    utama: {
      label: 'Posko Utama', ikon: '/images/icons/posko-utama.svg', warna: '#1d2a62',
      fungsi: 'Pusat koordinasi petugas dan kader: mengatur bantuan, logistik, dan data pengungsi. Warga juga bisa mengungsi di sini.',
    },
    evakuasi: {
      label: 'Posko Evakuasi', ikon: '/images/icons/posko.png', warna: '#c2410c',
      fungsi: 'Tempat warga berkumpul dan mengungsi saat bahaya.',
    },
  },

  posko: [
    {
      id: 'Posko Utara Barat Kemiri', nama: 'Posko Utara Barat Kemiri',
      lokasi: 'Sisi utara-barat lereng Desa Kemiri, 506 mdpl, +-270 m dari Stasiun Utama',
      lat: -7.659701, lng: 112.514685, kapasitas: 100,
    },
    {
      id: 'Posko Barat Laut Kemiri', nama: 'Posko Barat Laut Kemiri',
      lokasi: 'Sisi barat laut Desa Kemiri, area relatif datar, 536 mdpl, +-390 m dari Stasiun Utama',
      lat: -7.660199, lng: 112.512923, kapasitas: 100,
    },
  ],

  // Buku panduan (user manual) kader di Google Drive. Kosong = tombol tidak ditampilkan.
  bukuPanduan: '',

  kontak: {
    darurat: { nomor: '117', tel: 'tel:117' },
    darurat_umum: { nomor: '112', tel: 'tel:112' },
    pusdalops_wa: [
      { nomor: '+62 812 317 80000', wa: 'https://wa.me/6281231780000' },
      { nomor: '+62 813 3200 9050', wa: 'https://wa.me/6281332009050' },
    ],
    bpbd_jatim: {
      nama: 'BPBD Provinsi Jawa Timur',
      alamat: 'Jalan S. Parman No. 55, Waru, Sidoarjo',
      telp: '(031) 8550222', tel: 'tel:+62318550222',
      email: 'mail@bpbd.jatimprov.go.id', website: 'https://bpbd.jatimprov.go.id',
      lat: -7.360407, lng: 112.7268324,
    },
    bpbd_kab: {
      nama: 'BPBD Kabupaten Mojokerto',
      alamat: 'Jalan Raya Jabon, Jabon, Gayaman, Kec. Mojoanyar, Mojokerto, Jawa Timur 61364',
      telp: '(0321) 325470', tel: 'tel:+62321325470',
      pusdalops: '0811-3639-887', pusdalops_tel: 'tel:08113639887',
    },
    kader: { nomor: '0812-4578-9740', tel: 'tel:081245789740' },
    sumber_alamat: 'https://web.bpbd.jatimprov.go.id/kedudukan-alamat/',
    sumber_kabkota: 'https://web.bpbd.jatimprov.go.id/bpbd-kab-kota/',
  },
};

/** Alamat web Laravel lama, untuk halaman yang belum dipindah ke Next.js. */
export const LEGACY = (process.env.NEXT_PUBLIC_LARAS_LEGACY_URL || '').replace(/\/$/, '');
export const legacy = (path) => LEGACY + path;
