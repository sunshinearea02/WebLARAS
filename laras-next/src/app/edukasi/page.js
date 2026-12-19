/**
 * Edukasi: panduan umum kesiapsiagaan longsor (merujuk materi kesiapsiagaan BNPB),
 * disesuaikan dengan status dan fitur LARAS. Pindahan dari edukasi.blade.php.
 * Gaya "mengalir" seperti Beranda: tiap topik satu section, dibaca dari tanda awal sampai setelah kejadian.
 */
import Link from 'next/link';
import { Reveal } from '@/components/home/Motion';

export const metadata = { title: 'Edukasi Longsor — LARAS' };

const TOC = [
  ['tanda', 'warning', 'Kenali tanda longsor', 'Gejala awal di sekitar rumah'],
  ['status', 'traffic', 'Arti status LARAS', 'Aman, Waspada, Bahaya'],
  ['sebelum', 'event_note', 'Sebelum terjadi', 'Rencana keluarga'],
  ['tas', 'backpack', 'Isi tas siaga', 'Barang yang dibawa'],
  ['saat', 'directions_run', 'Saat terjadi longsor', 'Langkah evakuasi'],
  ['setelah', 'healing', 'Setelah kejadian', 'Tetap waspada'],
];
const TANDA = [
  'Retakan baru di tanah atau tembok, terutama sejajar lereng.',
  'Rembesan atau mata air baru di lereng, atau air sumur tiba-tiba keruh.',
  'Pohon, tiang listrik, atau pagar mulai miring ke satu arah.',
  'Suara gemuruh dari lereng saat atau setelah hujan deras.',
  'Pintu atau jendela tiba-tiba sulit dibuka atau ditutup.',
];
const STATUS = [
  ['Aman', 'check_circle', 'bg-emerald-600 text-white', 'Lereng stabil.', [
    'Beraktivitas seperti biasa.',
    'Tetap perhatikan lereng saat hujan deras.',
  ]],
  ['Waspada', 'warning', 'bg-amber-400 text-deep-900', 'Tanah mulai jenuh air.', [
    'Siapkan tas siaga di dekat pintu.',
    'Pantau pesan WhatsApp dan arahan kader.',
    'Hindari beraktivitas di bawah tebing.',
  ]],
  ['Bahaya', 'emergency_home', 'bg-rose-600 text-white', 'Risiko longsor tinggi.', [
    'Segera menuju posko evakuasi terdekat.',
    'Ikuti rute di Peta Evakuasi LARAS.',
    'Dahulukan lansia, anak, dan penyandang disabilitas.',
  ]],
];
const SEBELUM = [
  'Kenali rute evakuasi dan posko terdekat lewat Peta Evakuasi LARAS.',
  'Sepakati titik kumpul keluarga bila anggota keluarga terpisah.',
  'Simpan nomor darurat: 117, Pusdalops BPBD Jatim (WhatsApp), BPBD Kab. Mojokerto, dan kader desa.',
  'Daftarkan nomor WhatsApp keluarga ke kader agar dapat peringatan.',
  'Pantau status LARAS dan prakiraan cuaca BMKG saat musim hujan.',
];
const TAS = [
  ['description', 'Dokumen penting', 'KTP, KK, akta, ijazah dalam plastik kedap air'],
  ['water_drop', 'Air minum & makanan', 'Makanan siap santap untuk beberapa hari'],
  ['medication', 'Obat-obatan', 'Obat pribadi dan kotak P3K'],
  ['flashlight_on', 'Senter & baterai', 'Termasuk baterai cadangan'],
  ['checkroom', 'Pakaian & selimut', 'Pakaian ganti secukupnya'],
  ['payments', 'Uang tunai', 'Secukupnya, untuk kebutuhan darurat'],
  ['battery_charging_full', 'Power bank', 'Beserta kabel pengisi daya HP'],
  ['campaign', 'Peluit', 'Untuk memberi tanda bila butuh pertolongan'],
];
const SAAT = [
  'Status BAHAYA: segera ke posko lewat rute evakuasi. Jangan ambil jalan pintas.',
  'Menjauh dari lereng, tebing, dan aliran sungai di bawah lereng.',
  'Dahulukan lansia, anak-anak, dan penyandang disabilitas.',
  'Jangan kembali ke rumah untuk mengambil barang.',
  'Jalan tertutup? Cari jalan lain dan laporkan di Peta Evakuasi.',
];
const SETELAH = [
  'Check-in di posko agar tim SAR tahu Anda aman.',
  'Waspadai longsor susulan, terutama bila hujan masih turun.',
  'Jangan kembali sebelum BPBD atau kader menyatakan aman.',
  'Laporkan warga yang hilang atau terluka ke petugas posko.',
];

const TANDA_IKON = ['earthquake', 'water_drop', 'nature', 'volume_up', 'door_front'];

const WRAP = 'max-w-[1200px] mx-auto px-4 sm:px-6 py-16 sm:py-20';
const H2 = 'text-[1.8rem] sm:text-[2.2rem] leading-[1.1] font-extrabold tracking-tight';

/** Judul di kiri, isi di kanan (di HP: bertumpuk). */
function Bagian({ id, bg, gelap = false, judul, sub, children, aksi }) {
  return (
    <section id={id} className={bg}>
      <div className={`${WRAP} grid grid-cols-1 lg:grid-cols-12 gap-10`}>
        <Reveal className="lg:col-span-4">
          <h2 className={`${H2} ${gelap ? 'text-white' : 'text-deep-900'}`}>{judul}</h2>
          {sub && <p className={`mt-3 text-[15px] leading-relaxed ${gelap ? 'text-white/80' : 'text-deep-600'}`}>{sub}</p>}
          {aksi}
        </Reveal>
        <div className="lg:col-span-8">{children}</div>
      </div>
    </section>
  );
}

export default function Edukasi() {
  return (
    <div id="halaman-edukasi">
      {/* ============ PEMBUKA ============ */}
      <section className="bg-deep-900 text-white relative overflow-hidden">
        <div className="absolute -right-32 -top-40 w-[480px] h-[480px] rounded-full bg-teal-500/20 blur-3xl" aria-hidden="true" />
        <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 pt-12 pb-12 sm:pt-16 sm:pb-16">
          <Reveal>
            <h1 className="text-[1.9rem] sm:text-[2.4rem] lg:text-[2.8rem] leading-[1.1] font-extrabold tracking-tight max-w-[20ch]">Siap Menghadapi Longsor</h1>
            <p className="mt-3 text-[15px] text-deep-100 max-w-[58ch] leading-relaxed">
              Kenali tanda, siapkan diri, selamatkan keluarga. Selalu ikuti arahan BPBD dan kader.
            </p>
          </Reveal>
          <nav aria-label="Daftar isi edukasi" className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {TOC.map(([id, ic, judul, ket], i) => (
              <Reveal key={id} delay={i * 60}>
                <a href={`#${id}`} className="group h-full flex flex-col gap-2 rounded-2xl bg-white/10 hover:bg-white/20 px-4 py-4 transition">
                  <span className="material-symbols-outlined text-[24px] text-teal-300" aria-hidden="true">{ic}</span>
                  <span className="text-[14px] font-semibold leading-snug">{judul}</span>
                  <span className="text-[12px] text-deep-200 leading-snug">{ket}</span>
                </a>
              </Reveal>
            ))}
          </nav>
        </div>
      </section>

      {/* ============ TANDA ============ */}
      <Bagian id="tanda" bg="bg-cream-50" judul="Kenali tanda-tanda awal" sub="Lereng sering memberi tanda sebelum longsor. Perhatikan sekitar rumah, terutama saat musim hujan.">
        <ul className="border-t border-deep-900/10">
          {TANDA.map((li, i) => (
            <Reveal as="li" key={li} delay={i * 80} className="flex items-center gap-4 py-4 border-b border-deep-900/10">
              <span className="w-11 h-11 shrink-0 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">{TANDA_IKON[i]}</span>
              </span>
              <span className="text-[15px] text-deep-800 leading-relaxed">{li}</span>
            </Reveal>
          ))}
        </ul>
        <Reveal className="mt-6 flex items-start gap-3 border-l-4 border-amber-500 bg-amber-50 px-4 py-3 text-[14px] text-deep-800">
          <span className="material-symbols-outlined text-[22px] text-amber-600" aria-hidden="true">campaign</span>
          Lihat tanda ini? Segera lapor kader, walau status LARAS masih Aman.
        </Reveal>
      </Bagian>

      {/* ============ ARTI STATUS ============ */}
      <section id="status" className="bg-white">
        <div className={WRAP}>
          <Reveal className="max-w-2xl">
            <h2 className={`${H2} text-deep-900`}>Arti status LARAS</h2>
            <p className="mt-3 text-[15px] text-deep-600 leading-relaxed">Warna yang sama dipakai di peta dan di pesan WhatsApp peringatan.</p>
          </Reveal>
          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4">
            {STATUS.map(([nama, ikon, blok, arti, langkah], i) => (
              <Reveal key={nama} delay={i * 120} className={`rounded-2xl p-6 sm:p-7 ${blok}`}>
                <span className="material-symbols-outlined text-[30px]" aria-hidden="true">{ikon}</span>
                <p className="mt-4 font-heading font-extrabold uppercase text-[1.6rem] sm:text-[1.8rem] leading-none tracking-tight">{nama}</p>
                <p className="mt-2 text-[15px] font-semibold">{arti}</p>
                <ul className="mt-3 space-y-1.5 text-[14px] opacity-90">
                  {langkah.map((l) => <li key={l} className="flex gap-2"><span aria-hidden="true">›</span>{l}</li>)}
                </ul>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============ SEBELUM ============ */}
      <section id="sebelum" className="bg-cream-50">
        <div className={WRAP}>
          <Reveal className="max-w-2xl">
            <h2 className={`${H2} text-deep-900`}>Sebelum terjadi: siapkan rencana keluarga</h2>
            <p className="mt-3 text-[15px] text-deep-600 leading-relaxed">Lakukan saat cuaca masih aman, supaya semua orang tahu harus ke mana.</p>
          </Reveal>
          <ol className="mt-14 relative grid grid-cols-1 lg:grid-cols-5 gap-10 lg:gap-6">
            <span className="hidden lg:block absolute top-6 left-6 right-6 border-t-2 border-dashed border-teal-500/40" aria-hidden="true" />
            <span className="lg:hidden absolute top-6 bottom-6 left-6 border-l-2 border-dashed border-teal-500/40" aria-hidden="true" />
            {SEBELUM.map((li, i) => (
              <Reveal as="li" key={li} delay={i * 120} className="relative">
                <span className="absolute left-0 top-0 lg:static w-12 h-12 rounded-full bg-teal-500 text-white ring-4 ring-cream-50 flex items-center justify-center font-heading font-extrabold text-[18px]">{i + 1}</span>
                <p className="pl-16 lg:pl-0 lg:mt-5 text-[14.5px] text-deep-800 leading-relaxed">{li}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* ============ TAS SIAGA ============ */}
      <Bagian id="tas" bg="bg-white" judul="Isi tas siaga" sub="Simpan di tempat yang mudah dijangkau, misalnya dekat pintu keluar. Cek isinya tiap awal musim hujan.">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 border-t border-air-200">
          {TAS.map(([ic, judul, ket], i) => (
            <Reveal key={judul} delay={(i % 2) * 80} className="flex items-center gap-4 py-4 border-b border-air-200">
              <span className="w-11 h-11 shrink-0 rounded-full bg-air-100 text-teal-600 flex items-center justify-center">
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">{ic}</span>
              </span>
              <span>
                <span className="block text-[15px] font-semibold text-deep-900">{judul}</span>
                <span className="block text-[13px] text-deep-500">{ket}</span>
              </span>
            </Reveal>
          ))}
        </div>
      </Bagian>

      {/* ============ SAAT ============ */}
      <Bagian id="saat" bg="bg-rose-600 text-white" gelap judul="Saat terjadi longsor" sub="Keselamatan jiwa lebih penting dari barang."
        aksi={(
          <Link href="/peta-evakuasi" className="mt-6 inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white text-rose-700 hover:bg-rose-50 text-[14.5px] font-bold transition">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">map</span>Buka peta & rute evakuasi
          </Link>
        )}>
        <ul className="border-t border-white/25">
          {SAAT.map((li, i) => (
            <Reveal as="li" key={li} delay={i * 80} className="flex items-start gap-4 py-4 border-b border-white/25">
              <span className="material-symbols-outlined text-[22px] mt-0.5" aria-hidden="true">priority_high</span>
              <span className="text-[15px] leading-relaxed">{li}</span>
            </Reveal>
          ))}
        </ul>
      </Bagian>

      {/* ============ SETELAH ============ */}
      <Bagian id="setelah" bg="bg-deep-900 text-white" gelap judul="Setelah kejadian" sub="Bahaya belum tentu selesai. Tetap di posko sampai dinyatakan aman."
        aksi={(
          <Link href="/check-in" className="mt-6 inline-flex items-center gap-2 px-5 py-3 rounded-full bg-teal-300 text-deep-900 hover:bg-teal-200 text-[14.5px] font-bold transition">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">how_to_reg</span>Check-in & cari keluarga
          </Link>
        )}>
        <ul className="border-t border-white/15">
          {SETELAH.map((li, i) => (
            <Reveal as="li" key={li} delay={i * 80} className="flex items-start gap-4 py-4 border-b border-white/15">
              <span className="material-symbols-outlined text-[22px] text-teal-300 mt-0.5" aria-hidden="true">check_circle</span>
              <span className="text-[15px] text-deep-50 leading-relaxed">{li}</span>
            </Reveal>
          ))}
        </ul>
      </Bagian>
    </div>
  );
}
