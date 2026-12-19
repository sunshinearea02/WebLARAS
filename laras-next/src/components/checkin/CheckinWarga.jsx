'use client';
/**
 * Halaman Check-in Warga (bagian interaktif). Alurnya:
 *   1. Ringkasan   : jumlah warga aman di posko, menurut kondisi
 *   2. Cara        : tiga langkah check-in di posko
 *   3. Tiap posko  : berapa warga di tiap posko (bisa dipilih untuk menyaring)
 *   4. Cari        : cari nama keluarga di daftar
 * Daftar ikut diperbarui tiap 30 detik. Admin & kader yang login memakai tampilan lain (CheckinPetugas).
 */
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Reveal } from '@/components/home/Motion';
import GulirKeHash from '@/components/GulirKeHash';

const PILL = {
  Sehat: 'bg-emerald-50 text-emerald-700',
  'Luka Ringan': 'bg-amber-50 text-amber-700',
  'Luka Berat': 'bg-rose-50 text-rose-700',
};

const LANGKAH = [
  ['location_on', 'Tiba di posko', 'Ikuti garis biru di peta evakuasi menuju posko terdekat.'],
  ['badge', 'Lapor ke kader', 'Sebutkan nama, asal RT/RW, usia, dan kondisi Anda serta keluarga.'],
  ['how_to_reg', 'Nama tampil di daftar', 'Keluarga yang mencari bisa melihat Anda sudah aman di posko mana.'],
];

export default function CheckinWarga({ initial, posko, jenisPosko }) {
  const [data, setData] = useState(initial);
  const [filter, setFilter] = useState('SEMUA');
  const [cari, setCari] = useState('');

  const info = useMemo(() => {
    const m = {};
    posko.forEach((p) => { const j = jenisPosko[p.jenis] || jenisPosko.evakuasi; m[String(p.id)] = { ...p, j }; });
    return m;
  }, [posko, jenisPosko]);
  const poskoInfo = (id) => info[String(id)] || { nama: String(id ?? '-'), j: null };

  // dibuka dari pop-up posko di peta: /check-in?posko=ID langsung tersaring
  useEffect(() => {
    const awal = new URLSearchParams(location.search).get('posko');
    if (awal && info[awal]) setFilter(awal);
  }, [info]);

  useEffect(() => {
    const t = setInterval(() => {
      fetch('/api/checkins', { headers: { Accept: 'application/json' } })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (d && Array.isArray(d.checkins)) setData(d.checkins); })
        .catch(() => {});
    }, 30000);
    return () => clearInterval(t);
  }, []);

  const jumlah = useMemo(() => ({
    total: data.length,
    sehat: data.filter((w) => w.kondisi === 'Sehat').length,
    luka: data.filter((w) => w.kondisi === 'Luka Ringan' || w.kondisi === 'Luka Berat').length,
    rentan: data.filter((w) => w.kondisi === 'Lansia / Rentan').length,
  }), [data]);

  const perPosko = useMemo(() => {
    const c = {};
    data.forEach((w) => { c[w.posko_id] = (c[w.posko_id] || 0) + 1; });
    return c;
  }, [data]);

  const q = cari.trim().toLowerCase();
  const rows = data.filter((w) => (filter === 'SEMUA' || String(w.posko_id) === filter)
    && (!q || String(w.nama_lengkap).toLowerCase().includes(q) || String(w.asal).toLowerCase().includes(q)));

  const keCari = (e) => {
    e?.preventDefault();
    const sec = document.getElementById('cari');
    sec?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => sec?.querySelector('input[type=search]')?.focus({ preventScroll: true }), 500);
  };

  const pilihPosko = (id) => {
    setFilter(id);
    document.getElementById('cari')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      <GulirKeHash />
      {/* ============ 1. RINGKASAN ============ */}
      <section className="bg-deep-900 text-white relative overflow-hidden">
        <div className="absolute -right-32 -top-40 w-[480px] h-[480px] rounded-full bg-teal-500/20 blur-3xl" aria-hidden="true" />
        <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 pt-12 pb-12 sm:pt-16 sm:pb-16">
          <Reveal>
            <h1 className="text-[1.9rem] sm:text-[2.4rem] lg:text-[2.8rem] leading-[1.1] font-extrabold tracking-tight max-w-[20ch]">Check-in Warga di Posko</h1>
            <p className="mt-3 text-[15px] text-deep-100 max-w-[58ch] leading-relaxed">
              Daftar warga yang sudah aman di posko, dicatat oleh kader dan admin. Cari nama keluarga Anda di bawah.
            </p>
          </Reveal>
          <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              [jumlah.total, 'Total warga di posko', 'bg-teal-300 text-deep-900', 'groups'],
              [jumlah.sehat, 'Sehat', 'bg-emerald-600 text-white', 'favorite'],
              [jumlah.luka, 'Luka ringan / berat', 'bg-rose-600 text-white', 'healing'],
              [jumlah.rentan, 'Lansia / rentan', 'bg-amber-400 text-deep-900', 'elderly'],
            ].map(([n, label, warna, ikon], i) => (
              <Reveal key={label} delay={i * 80} className={`rounded-2xl px-5 py-4 ${warna}`}>
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">{ikon}</span>
                <p className="mt-1 font-heading font-extrabold text-[2rem] leading-none">{n}</p>
                <p className="mt-1 text-[12.5px] font-semibold opacity-90">{label}</p>
              </Reveal>
            ))}
          </div>

          {/* cari cepat: langsung ke bagian Cari keluarga */}
          <Reveal delay={320}>
            <form onSubmit={keCari} className="mt-6 flex flex-col sm:flex-row gap-3" role="search" aria-label="Cari keluarga">
              <label className="relative flex-1">
                <span className="sr-only">Cari nama atau asal</span>
                <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[22px] text-deep-400" aria-hidden="true">search</span>
                <input type="search" value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari nama keluarga atau asal RT/RW…"
                  className="w-full pl-12 pr-4 py-3.5 rounded-full bg-white text-deep-900 text-[15px] placeholder:text-deep-400 focus:ring-2 focus:ring-teal-300 focus:outline-none" />
              </label>
              <button type="submit" className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-teal-300 text-deep-900 hover:bg-teal-200 text-[15px] font-bold transition">
                Cari keluarga<span className="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_downward</span>
              </button>
            </form>
          </Reveal>
        </div>
      </section>

      {/* ============ 2. CARA CHECK-IN ============ */}
      <section className="bg-cream-50">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <Reveal className="max-w-2xl">
            <h2 className="text-[1.8rem] sm:text-[2.2rem] leading-[1.1] font-extrabold tracking-tight text-deep-900">Sudah sampai di posko?</h2>
            <p className="mt-3 text-[15px] text-deep-600 leading-relaxed">Check-in membantu kader menghitung siapa yang sudah aman dan siapa yang masih dicari.</p>
          </Reveal>
          <ol className="mt-14 relative grid grid-cols-1 lg:grid-cols-3 gap-10 lg:gap-8">
            <span className="hidden lg:block absolute top-7 left-7 right-7 border-t-2 border-dashed border-teal-500/40" aria-hidden="true" />
            <span className="lg:hidden absolute top-7 bottom-7 left-7 border-l-2 border-dashed border-teal-500/40" aria-hidden="true" />
            {LANGKAH.map(([ikon, judul, ket], i) => (
              <Reveal as="li" key={judul} delay={i * 150} className="relative pl-20 lg:pl-0">
                <span className="absolute left-0 top-0 lg:static w-14 h-14 rounded-full bg-teal-500 text-white ring-4 ring-cream-50 flex items-center justify-center">
                  <span className="material-symbols-outlined text-[26px]" aria-hidden="true">{ikon}</span>
                </span>
                <p className="lg:mt-6 text-[12px] font-bold tracking-wider text-teal-600">LANGKAH {String(i + 1).padStart(2, '0')}</p>
                <h3 className="mt-1 text-[1.15rem] font-bold text-deep-900 leading-snug">{judul}</h3>
                <p className="mt-2 text-[14px] text-deep-600 leading-relaxed">{ket}</p>
              </Reveal>
            ))}
          </ol>
          <Reveal className="mt-12 flex flex-wrap gap-3">
            <Link href="/peta-evakuasi#evakuasi" className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-teal-500 hover:bg-teal-600 text-white text-[14.5px] font-bold transition">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">route</span>Lihat posko & rute evakuasi
            </Link>
            <a href="/login?kembali=/check-in" className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-deep-900/20 hover:bg-white text-deep-900 text-[14.5px] font-semibold transition">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">badge</span>Kader: catat check-in
            </a>
          </Reveal>
        </div>
      </section>

      {/* ============ 3. TIAP POSKO ============ */}
      <section className="bg-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <Reveal className="lg:col-span-4">
            <h2 className="text-[1.8rem] sm:text-[2.2rem] leading-[1.1] font-extrabold tracking-tight text-deep-900">Warga di tiap posko</h2>
            <p className="mt-3 text-[15px] text-deep-600 leading-relaxed">Pilih posko untuk melihat siapa saja yang sudah tercatat di sana.</p>
          </Reveal>
          <ul className="lg:col-span-8 border-t border-air-200">
            {posko.length ? posko.map((p, i) => {
              const { j } = poskoInfo(p.id);
              const n = perPosko[String(p.id)] || 0;
              const on = filter === String(p.id);
              return (
                <Reveal as="li" key={`${p.id}-${p.nama}`} delay={i * 80}>
                  <button type="button" onClick={() => pilihPosko(String(p.id))}
                    className={`group w-full text-left flex items-center gap-4 py-5 border-b border-air-200 transition ${on ? 'bg-air-50' : 'hover:bg-air-50'}`}>
                    <img src={j?.ikon} alt="" className="w-11 h-11 rounded-full shrink-0" />
                    <span className="flex-1 min-w-0">
                      <span className="block text-[16px] font-semibold text-deep-900 truncate">{p.nama}</span>
                      <span className="block text-[12.5px] text-deep-500 truncate">{j?.label}{p.lokasi && p.lokasi !== '-' ? ' · ' + p.lokasi : ''}</span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block font-heading font-extrabold text-[1.6rem] leading-none text-deep-900">{n}</span>
                      <span className="block text-[11.5px] text-deep-500">{p.kapasitas ? `dari ${p.kapasitas} tempat` : 'warga'}</span>
                    </span>
                    <span className="material-symbols-outlined text-[24px] text-deep-300 group-hover:text-teal-600 group-hover:translate-x-1 transition" aria-hidden="true">arrow_forward</span>
                  </button>
                </Reveal>
              );
            }) : <li className="py-5 text-[14px] text-deep-500 border-b border-air-200">Daftar posko belum tersedia.</li>}
          </ul>
        </div>
      </section>

      {/* ============ 4. CARI KELUARGA ============ */}
      <section id="cari" className="bg-cream-50 scroll-mt-[var(--tinggi-header)]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <Reveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <h2 className="text-[1.8rem] sm:text-[2.2rem] leading-[1.1] font-extrabold tracking-tight text-deep-900">Cari keluarga</h2>
              <p className="mt-3 text-[15px] text-deep-600">Ketik nama atau asal RT/RW. Urut dari yang terbaru.</p>
            </div>
            <label className="relative w-full lg:w-[360px]">
              <span className="sr-only">Cari nama atau asal</span>
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[22px] text-deep-400" aria-hidden="true">search</span>
              <input type="search" value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Contoh: Budi, Padusan RT 02"
                className="w-full pl-12 pr-4 py-3 rounded-full border border-air-300 bg-white text-[14.5px] focus:ring-2 focus:ring-teal-500 focus:outline-none" />
            </label>
          </Reveal>

          {/* saring posko */}
          <div className="mt-6 no-scrollbar overflow-x-auto flex gap-2" role="tablist" aria-label="Saring posko">
            {[{ id: 'SEMUA', nama: 'Semua posko', n: data.length }, ...posko.map((p) => ({ id: String(p.id), nama: p.nama, n: perPosko[String(p.id)] || 0 }))].map((c) => {
              const on = filter === c.id;
              return (
                <button key={c.id} type="button" role="tab" aria-selected={on} onClick={() => setFilter(c.id)}
                  className={`shrink-0 px-3.5 py-2 rounded-full text-[12.5px] font-semibold transition ${on ? 'bg-teal-500 text-white' : 'bg-white border border-air-300 text-deep-700 hover:border-teal-500'}`}>
                  {c.nama} <span className={on ? 'text-teal-50 font-normal' : 'text-deep-400 font-normal'}>{c.n}</span>
                </button>
              );
            })}
          </div>

          <p className="mt-6 text-[13px] text-deep-500">{rows.length} warga</p>


          {rows.length ? (
            <ul className="mt-2 border-t border-deep-900/10">
              {rows.map((w) => {
                const p = poskoInfo(w.posko_id);
                return (
                  <li key={w.id} className="py-4 border-b border-deep-900/10 grid grid-cols-1 sm:grid-cols-12 gap-x-6 gap-y-1 items-baseline">
                    <span className="sm:col-span-4">
                      <span className="block text-[15.5px] font-semibold text-deep-900">{w.nama_lengkap}</span>
                      <span className="block text-[12.5px] text-deep-500">{w.asal}{w.usia != null ? ` · ${w.usia} th` : ''}</span>
                    </span>
                    <span className="sm:col-span-4 min-w-0">
                      <span className="block text-[13.5px] font-semibold text-teal-700">{p.nama}</span>
                      {(() => {
                        const alamat = p.lokasi && p.lokasi !== '-' ? p.lokasi : w.lokasi_posko;
                        if (!alamat) return null;
                        const isi = (
                          <>
                            <span className="material-symbols-outlined text-[15px] mt-px shrink-0" aria-hidden="true">location_on</span>
                            <span>{alamat}</span>
                          </>
                        );
                        return p.lat != null && p.lng != null ? (
                          <a href={`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`} target="_blank" rel="noopener"
                            title="Buka petunjuk arah ke posko" className="mt-0.5 flex items-start gap-1 text-[12px] text-deep-500 leading-snug hover:text-teal-700 hover:underline">
                            {isi}
                          </a>
                        ) : <span className="mt-0.5 flex items-start gap-1 text-[12px] text-deep-500 leading-snug">{isi}</span>;
                      })()}
                    </span>
                    <span className="sm:col-span-2">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[12px] font-semibold ${PILL[w.kondisi] || 'bg-air-100 text-deep-700'}`}>{w.kondisi}</span>
                    </span>
                    <span className="sm:col-span-2 sm:text-right text-[12px] text-deep-400">
                      {w.waktu}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-2 py-6 text-[14px] text-deep-500 border-y border-deep-900/10">
              {data.length ? 'Tidak ada warga yang cocok. Coba nama lain atau tanyakan ke petugas posko.' : 'Belum ada warga yang check-in di posko.'}
            </p>
          )}
        </div>
      </section>
    </>
  );
}
