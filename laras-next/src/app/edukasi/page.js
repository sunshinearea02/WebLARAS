/**
 * Edukasi: panduan umum kesiapsiagaan longsor (merujuk materi kesiapsiagaan BNPB),
 * disesuaikan dengan status dan fitur LARAS. Pindahan dari edukasi.blade.php.
 * Gaya "mengalir" seperti Beranda: tiap topik satu section, dibaca dari tanda awal sampai setelah kejadian.
 */
import Link from 'next/link';
import { Reveal } from '@/components/home/Motion';
import { FooterRingkas } from '@/components/Footer';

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
  'Pohon, tiang listrik, atau pagar mulai condong ke satu arah.',
  'Suara gemuruh dari lereng saat atau setelah hujan deras.',
];
const TAS = [
  ['description', 'Dokumen penting', 'KTP, KK, akta, ijazah dalam plastik kedap air'],
  ['water_drop', 'Air minum & makanan', 'Makanan siap santap untuk beberapa hari'],
  ['medication', 'Obat-obatan', 'Obat pribadi dan kotak P3K'],
  ['flashlight_on', 'Senter & baterai', 'Termasuk baterai cadangan'],
  ['checkroom', 'Pakaian & selimut', 'Pakaian ganti secukupnya'],
  ['payments', 'Uang tunai', 'Secukupnya, untuk kebutuhan darurat'],
  ['battery_charging_full', 'Power bank', 'Beserta kabel pengisi daya HP'],
];
const SAAT = [
  'Status BAHAYA: segera ke posko lewat rute evakuasi. Jangan ambil jalan pintas.',
  'Menjauh dari lereng, tebing, dan aliran sungai di bawah lereng.',
  'Dahulukan lansia, anak-anak, dan penyandang disabilitas.',
  'Jangan kembali ke rumah untuk mengambil barang.',
];

const TANDA_IKON = ['earthquake', 'water_drop', 'nature', 'volume_up'];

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
      <Bagian id="tanda" bg="bg-cream-50" judul="Kenali tanda-tanda awal" sub="Sebelum longsor terjadi, lingkungan sekitar lereng biasanya menunjukkan perubahan. Perhatikan tanda-tanda berikut, terutama saat musim hujan.">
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
          Lihat tanda ini? Segera lapor kader.
        </Reveal>
      </Bagian>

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
      <Bagian id="saat" bg="bg-rose-600 text-white" gelap judul="Saat terjadi longsor" sub="Utamakan keselamatan jiwa"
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

      <FooterRingkas />
    </div>
  );
}
