/**
 * Beranda: satu section = satu layar, dibaca berurutan seperti cerita
 * "dari lereng sampai ke warga" (gaya terinspirasi mage-its.id). Palet warna tetap tema LARAS.
 *
 *   1. Beranda      : judul + foto alat di lereng
 *   2. Urgensi      : angka kejadian longsor (BNPB 2025 & 2026)
 *   3. Cara kerja   : alur sensor -> AI -> kader -> warga
 *   4. Status       : arti Aman / Waspada / Bahaya
 *   5. Evakuasi     : posko & rute
 *   6. Siap bencana : edukasi + cara memakai web
 *   7. Bantuan      : nomor darurat & layanan cepat
 */
import Link from 'next/link';
import { connection } from 'next/server';
import Footer from '@/components/Footer';
import { Reveal, CountUp } from '@/components/home/Motion';
import { LARAS } from '@/lib/laras';
import { daftarPosko } from '@/lib/sensor';
import { cuacaBmkg } from '@/lib/bmkg';
import LegacyHashRedirect from './LegacyHashRedirect';



const ALUR = [
  ['/images/icons/sensor.svg', 'Sensor membaca lereng', 'Sensor mengukur kelembapan tanah pada kedalaman berbeda, curah hujan, dan perubahan kemiringan setiap ±12 detik. Sistem didukung oleh tenaga surya.'],
  ['/images/icons/surya.svg', 'Pengiriman Data', 'Lewat radio LoRa ke stasiun di desa, sehingga pengiriman data tetap dapat berlangsung tanpa bergantung pada jaringan seluler.'],
  ['/images/icons/jam.svg', 'AI menilai risiko', 'Model AI mengolah data sensor untuk menentukan kondisi lereng saat ini sekaligus memperkirakan risikonya dalam 60 menit ke depan.'],
  ['/images/icons/wa-peringatan.svg', 'Peringatan Disampaikan kepada Warga', 'Hasil pemantauan diverifikasi oleh kader sebelum informasi peringatan dikirimkan melalui WhatsApp, disertai arahan menuju posko evakuasi.'],
];

const STATUS = [
  // [nama, ikon, warna blok, warna teks keterangan, arti, langkah]
  ['Aman', 'check_circle', 'bg-emerald-600 text-white', 'text-emerald-50', 'Lereng stabil.', 'Masyarakat dapat beraktivitas seperti biasa dengan tetap memperhatikan kondisi lingkungan, terutama saat hujan deras.'],
  ['Waspada', 'warning', 'bg-amber-400 text-deep-900', 'text-deep-800', 'Kelembapan tanah mulai meningkat dan berpotensi mendekati kondisi jenuh.', 'Siapkan tas siaga, pantau informasi dari WhatsApp dan kader, serta hindari area di bawah tebing.'],
  ['Bahaya', 'emergency_home', 'bg-rose-600 text-white', 'text-rose-50', 'Risiko longsor tinggi.', 'Segera menuju posko terdekat lewat rute evakuasi. Dahulukan lansia dan anak.'],
];

const SIAP = [
  ['warning', 'Kenali tanda longsor', 'Pelajari perubahan lingkungan yang dapat menjadi indikasi awal longsor.', 'tanda'],
  ['backpack', 'Siapkan tas siaga', 'Barang penting yang dibawa', 'tas'],
  ['directions_run', 'Saat terjadi longsor', 'Pahami langkah evakuasi untuk melindungi diri dan keluarga.', 'saat'],
  ['healing', 'Setelah kejadian', 'Tetap waspada terhadap kemungkinan terjadinya longsor susulan.', 'setelah'],
];

const PANDUAN = [
  ['Cek status lereng', 'Buka Pemantauan & Evakuasi, pilih desa, klik node untuk detailnya.'],
  ['Kenali rute evakuasi', 'Ikuti jalur berwarna biru di peta menuju posko terdekat.'],
  ['Laporkan jalan bermasalah', 'Gunakan fitur pelaporan untuk menginformasikan jalan yang tertutup, rusak, atau tergenang.'],
  ['Minta bantuan', 'Tombol telepon di kanan bawah untuk nomor darurat.'],
];

const LAYANAN = [
  ['/images/icons/peta.png', 'Pemantauan & evakuasi', '/peta-evakuasi'],
  ['/images/icons/checkin.svg', 'Check-in warga', '/check-in'],
  ['/images/icons/hazard-ditutup.png', 'Lapor jalan', '/peta-evakuasi#lapor-jalan'],
  ['/images/icons/chat.png', 'Tanya LARAS', '#tanya-laras'],
  ['/images/icons/edukasi.svg', 'Edukasi', '/edukasi'],
  ['/images/icons/cuaca.svg', 'Cuaca BMKG', 'https://www.bmkg.go.id/cuaca/prakiraan-cuaca/35', true],
];

function Tautan({ href, luar, className, children }) {
  if (luar) return <a href={href} target="_blank" rel="noopener" className={className}>{children}</a>;
  if (href.startsWith('/')) return <Link href={href} className={className}>{children}</Link>;
  return <a href={href} className={className}>{children}</a>;
}

/** Judul kecil + judul besar di awal tiap section. */
function Kepala({ judul, sub, gelap = false }) {
  return (
    <Reveal className="max-w-2xl">
      <h2 className={`text-[1.8rem] sm:text-[2.2rem] lg:text-[2.6rem] leading-[1.1] font-extrabold tracking-tight ${gelap ? 'text-white' : 'text-deep-900'}`}>{judul}</h2>
      {sub && <p className={`mt-4 text-[15px] sm:text-[16px] leading-relaxed ${gelap ? 'text-deep-100' : 'text-deep-600'}`}>{sub}</p>}
    </Reveal>
  );
}

export default async function Beranda() {
  await connection(); // posko & cuaca diambil tiap kunjungan
  const [posko, cuaca] = await Promise.all([daftarPosko(), cuacaBmkg()]);
  const adaCuaca = cuaca.condition && !['Memuat...', 'Gagal memuat cuaca', 'Tidak tersedia', 'N/A'].includes(cuaca.condition);
  const K = LARAS.kontak;

  return (
    <div id="landing-page">
      <LegacyHashRedirect />

      {/* ============ 1. BERANDA ============ */}
      <section id="beranda" className="layar relative overflow-hidden bg-deep-900 text-white flex flex-col">
        <img src="/images/laras-node-lapangan.jpg" alt="Alat LARAS terpasang di tanah lereng dengan panel surya" className="absolute inset-0 w-full h-full object-cover scale-105 hero-zoom" />
        <div className="absolute inset-0 bg-gradient-to-b from-deep-950/90 via-deep-900/80 to-deep-950/95 md:bg-gradient-to-r md:from-deep-950/95 md:via-deep-900/75 md:to-deep-900/20" />
        <div className="relative flex-1 flex items-center">
          <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-16">
            <Reveal>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[12px] font-semibold">
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">location_on</span>Kecamatan {LARAS.kecamatan}, Kabupaten {LARAS.kabupaten}
              </span>
            </Reveal>
            <Reveal delay={120}>
              <h1 className="mt-6 text-[2.6rem] leading-[1.02] sm:text-[3.6rem] lg:text-[4.6rem] font-extrabold tracking-tight max-w-[14ch]">
                Lereng Terpantau, <span className="text-teal-300">Warga Selamat</span>
              </h1>
            </Reveal>
            <Reveal delay={240}>
              <p className="mt-5 text-[16px] sm:text-[18px] leading-relaxed text-deep-100 max-w-[46ch]">
                LARAS memantau kondisi lereng secara real-time untuk mendeteksi bahaya longsor lebih dini serta membantu menemukan rute evakuasi menuju posko.
              </p>
            </Reveal>
            <Reveal delay={360} className="mt-8 flex flex-wrap gap-3">
              <Link href="/peta-evakuasi" className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-teal-300 text-deep-900 hover:bg-teal-200 text-[15px] font-bold transition">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">monitoring</span>Lihat status lereng
              </Link>
              <a href="#cara-kerja" className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-white/40 text-white hover:bg-white/10 text-[15px] font-semibold transition">
                Cara kerja LARAS<span className="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_downward</span>
              </a>
            </Reveal>
            {adaCuaca && (
              <Reveal delay={480}>
                <p className="mt-10 inline-flex items-center gap-2 text-[13.5px] text-deep-100">
                  <span className="material-symbols-outlined text-[20px] text-cream-200" aria-hidden="true">partly_cloudy_day</span>
                  <span>Cuaca BMKG, {(cuaca.location || 'Pacet').split(',')[0]}: <strong className="text-white font-semibold">{cuaca.condition}</strong>{cuaca.temp ? `, ${cuaca.temp}°C` : ''}</span>
                </p>
              </Reveal>
            )}
          </div>
        </div>
        {/* layanan cepat */}
        <div className="relative bg-white text-deep-900 border-t border-air-200">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-4 sm:py-5">
            <p className="sr-only">Layanan cepat</p>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-x-3 gap-y-4">
              {LAYANAN.map(([ic, judul, href, luar]) => (
                <Tautan key={judul} href={href} luar={luar} className="group flex flex-col sm:flex-row items-center sm:justify-center text-center sm:text-left gap-2 sm:gap-2.5 rounded-xl py-1.5 hover:bg-air-50 transition">
                  <img src={ic} alt="" className="w-11 h-11 rounded-full shrink-0 group-hover:scale-110 transition" />
                  <span className="text-[12.5px] sm:text-[13.5px] font-semibold leading-snug">{judul}</span>
                </Tautan>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ============ 2. URGENSI ============ */}
      <section id="urgensi" className="layar bg-deep-950 text-white flex items-center">
        <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-20">
          <Kepala gelap judul="Ribuan jiwa terdampak. Kewaspadaan harus dimulai lebih awal."
            sub="Kejadian longsor terus menjadi ancaman di Indonesia. Meningkatnya jumlah kejadian dan masyarakat terdampak menunjukkan pentingnya pemantauan serta upaya deteksi dini untuk mengurangi risiko bencana." />
          <div className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-y-10">
            {[
              [131, '', 'Kejadian longsor 2026', 'sampai 2 Desember 2026 (data sementara)', 'text-cream-200'],
              [330, '', 'Kejadian longsor 2025', 'naik dari 184 kejadian pada 2024', 'text-cream-200'],
              [68935, '', 'Jiwa terdampak 2025', 'naik dari 48.344 jiwa pada 2024', 'text-cream-200'],
              [60, 'menit', 'Peringatan lebih awal', 'perkiraan status 1 jam ke depan', 'text-teal-300'],
            ].map(([n, satuan, judul, ket, warna], i) => (
              <Reveal key={judul} delay={i * 120} className="lg:px-6 lg:border-l lg:first:border-l-0 lg:first:pl-0 border-white/15">
                <p className={`font-heading font-extrabold text-[3.2rem] sm:text-[3.6rem] leading-none ${warna}`}>
                  <CountUp to={n} />{satuan && <span className="text-[18px] font-bold ml-1.5">{satuan}</span>}
                </p>
                <p className="mt-3 text-[15px] font-semibold">{judul}</p>
                <p className="text-[13px] text-deep-200">{ket}</p>
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-14 text-[12.5px] text-deep-300">
            Sumber data kejadian: BNPB (Badan Nasional Penanggulangan Bencana); data 2026 dikutip{' '}
            <a href="https://rri.co.id/nasional/2951055/bnpb-catat-2544-kejadian-bencana-sepanjang-2026-hidrometeorologi-mendominasi" target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-white">RRI, 3 Des 2026</a>.
          </Reveal>
        </div>
      </section>

      {/* ============ 3. CARA KERJA ============ */}
      <section id="cara-kerja" className="layar bg-cream-50 flex items-center">
        <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-20">
          <Kepala judul="Dari lereng hingga ke warga"
            sub="Empat tahapan terintegrasi yang bekerja secara otomatis untuk memantau kondisi lereng, menganalisis risiko, hingga menyampaikan informasi kepada masyarakat." />
          <ol className="mt-16 relative grid grid-cols-1 lg:grid-cols-4 gap-12 lg:gap-8">
            {/* garis alur */}
            <span className="hidden lg:block absolute top-7 left-7 right-7 border-t-2 border-dashed border-teal-500/40" aria-hidden="true" />
            <span className="lg:hidden absolute top-7 bottom-7 left-7 border-l-2 border-dashed border-teal-500/40" aria-hidden="true" />
            {ALUR.map(([ic, judul, ket], i) => (
              <Reveal as="li" key={judul} delay={i * 150} className="relative pl-20 lg:pl-0">
                <span className="absolute left-0 top-0 lg:static w-14 h-14 rounded-full bg-white ring-4 ring-cream-50 shadow-lift flex items-center justify-center overflow-hidden">
                  <img src={ic} alt="" className="w-full h-full" />
                </span>
                <p className="lg:mt-6 text-[12px] font-bold tracking-wider text-teal-600">LANGKAH {String(i + 1).padStart(2, '0')}</p>
                <h3 className="mt-1 text-[1.2rem] font-bold text-deep-900 leading-snug">{judul}</h3>
                <p className="mt-2 text-[14px] text-deep-600 leading-relaxed">{ket}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* ============ 4. ARTI STATUS ============ */}
      <section id="status" className="layar bg-white flex items-center">
        <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-20">
          <Kepala judul="Tingkatan Status Lereng"
            sub="Kenali setiap tingkat agar dapat mengambil tindakan yang tepat." />
          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-4">
            {STATUS.map(([nama, ikon, blok, teksKet, arti, langkah], i) => (
              <Reveal key={nama} delay={i * 120} className={`rounded-2xl p-6 sm:p-7 flex flex-col ${blok}`}>
                <span className="material-symbols-outlined text-[30px]" aria-hidden="true">{ikon}</span>
                <p className="mt-4 font-heading font-extrabold uppercase text-[1.6rem] sm:text-[1.8rem] leading-none tracking-tight">{nama}</p>
                <p className="mt-2 text-[15px] font-semibold">{arti}</p>
                <p className={`mt-3 text-[14px] leading-relaxed ${teksKet}`}>{langkah}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============ 5. EVAKUASI ============ */}
      <section id="evakuasi" className="layar bg-deep-900 text-white flex items-center relative overflow-hidden">
        <div className="absolute -right-40 -top-40 w-[520px] h-[520px] rounded-full bg-teal-500/20 blur-3xl" aria-hidden="true" />
        <div className="relative w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6">
            <Kepala gelap judul="Kenali Jalur Evakuasi Sebelum Keadaan Darurat"
              sub="Peta LARAS menunjukkan rute dari lokasi Anda ke posko terdekat. Informasi jalan yang tertutup atau mengalami kerusakan dapat dilaporkan." />
            <Reveal delay={200} className="mt-8 flex flex-wrap gap-3">
              <Link href="/peta-evakuasi" className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-teal-300 text-deep-900 hover:bg-teal-200 text-[15px] font-bold transition">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">directions_run</span>Buka rute evakuasi
              </Link>
              <Link href="/peta-evakuasi#lapor-jalan" className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-white/40 hover:bg-white/10 text-[15px] font-semibold transition">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">report</span>Laporkan jalan
              </Link>
            </Reveal>
          </div>
          <div className="lg:col-span-6">
            <Reveal as="p" className="text-[12px] font-semibold uppercase tracking-wider text-cream-200">Posko evakuasi</Reveal>
            <ul className="mt-3 divide-y divide-white/10 border-y border-white/10">
              {posko.length ? posko.slice(0, 5).map((p, i) => {
                const jp = LARAS.jenisPosko[p.jenis] ?? LARAS.jenisPosko.evakuasi;
                return (
                  <Reveal as="li" key={`${p.id}-${p.nama}`} delay={i * 100} className="py-4 flex items-center gap-4">
                    <img src={jp.ikon} alt="" className="w-10 h-10 rounded-full shrink-0 bg-white" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15.5px] font-semibold truncate">{p.nama ?? 'Posko'}</span>
                      {p.lokasi && p.lokasi !== '-' && <span className="block text-[12.5px] text-deep-200 truncate">{p.lokasi}</span>}
                    </span>
                    <span className="shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded-full" style={{ background: jp.warna === '#1d2a62' ? '#afd06e' : jp.warna, color: jp.warna === '#1d2a62' ? '#1d2a62' : '#fff' }}>{jp.label}</span>
                  </Reveal>
                );
              }) : (
                <li className="py-4 text-[14px] text-deep-200">Daftar posko belum tersedia. Tanyakan kepada kader desa.</li>
              )}
            </ul>
          </div>
        </div>
      </section>

      {/* ============ 6. SIAP BENCANA ============ */}
      <section id="siap" className="layar air-gradient flex items-center">
        <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-20 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5">
            <Kepala judul="Kenali tanda, siapkan diri, selamatkan keluarga" />
            <Reveal delay={150} className="mt-10">
              <p className="text-[12px] font-semibold uppercase tracking-wider text-teal-700">Cara memakai web LARAS</p>
              <ol className="mt-4 space-y-4">
                {PANDUAN.map(([judul, ket], i) => (
                  <li key={judul} className="flex gap-4">
                    <span className="font-heading font-extrabold text-[1.4rem] leading-none text-teal-500 w-8 shrink-0">{i + 1}</span>
                    <span>
                      <span className="block text-[15px] font-semibold text-deep-900">{judul}</span>
                      <span className="block text-[13.5px] text-deep-600 leading-relaxed">{ket}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </Reveal>
          </div>
          <div className="lg:col-span-7 lg:pt-16">
            <ul className="border-t border-deep-900/15">
              {SIAP.map(([, judul, ket, anchor], i) => (
                <Reveal as="li" key={anchor} delay={i * 100}>
                  <Link href={`/edukasi#${anchor}`} className="group flex items-center gap-5 py-6 border-b border-deep-900/15">
                    <span className="flex-1 min-w-0">
                      <span className="block text-[1.35rem] sm:text-[1.6rem] font-heading font-bold text-deep-900 group-hover:text-teal-700 transition">{judul}</span>
                      <span className="block text-[13.5px] text-deep-500">{ket}</span>
                    </span>
                    <span className="material-symbols-outlined text-[28px] text-deep-300 group-hover:text-teal-600 group-hover:translate-x-1 transition" aria-hidden="true">arrow_forward</span>
                  </Link>
                </Reveal>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ============ 7. BANTUAN ============ */}
      <section id="bantuan" className="layar bg-rose-600 text-white flex items-center">
        <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-20">
          <Reveal>
            <h2 className="text-[2rem] sm:text-[2.6rem] font-extrabold tracking-tight">Keadaan darurat? Hubungi sekarang.</h2>
          </Reveal>
          <Reveal delay={150}>
            <a href={K.darurat.tel} className="mt-6 inline-flex items-center gap-4 hover:opacity-90">
              <span className="material-symbols-outlined text-[56px] sm:text-[72px]" aria-hidden="true">call</span>
              <span className="font-heading font-extrabold text-[6rem] sm:text-[8rem] leading-none tracking-tight">{K.darurat.nomor}</span>
            </a>
            <p className="mt-1 text-[12.5px] text-rose-100">Ketersediaan layanan 117 mengikuti kabupaten / kota.</p>
            <p className="mt-4 text-[14px] text-rose-100">
              Pusdalops BPBD Jatim (WhatsApp) <a href={K.pusdalops_wa[0].wa} target="_blank" rel="noopener" className="font-bold text-white underline-offset-4 hover:underline">{K.pusdalops_wa[0].nomor}</a>
              {' '}· BPBD Kab. Mojokerto <a href={K.bpbd_kab.pusdalops_tel} className="font-bold text-white underline-offset-4 hover:underline">{K.bpbd_kab.pusdalops}</a>
              {' '}· <Link href="/kontak-darurat" className="font-bold text-white underline underline-offset-4">semua kontak →</Link>
            </p>
          </Reveal>
        </div>
      </section>

      <Footer />
    </div>
  );
}
