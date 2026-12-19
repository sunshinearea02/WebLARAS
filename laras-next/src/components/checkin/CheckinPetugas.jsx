'use client';
/**
 * Check-in Warga, tampilan admin & kader (seperti checkin.blade.php saat petugas login):
 *   ringkasan -> form check-in -> rekap per posko -> tabel data warga (cari, saring posko, hapus).
 * Daftar ikut diperbarui tiap 30 detik.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import FormCheckin from '@/components/checkin/FormCheckin';
import { hapusCheckin } from '@/app/check-in/actions';

const BADGE = {
  Sehat: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Luka Ringan': 'bg-amber-50 text-amber-700 border-amber-200',
  'Luka Berat': 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function CheckinPetugas({ initial, posko, jenisPosko }) {
  const [data, setData] = useState(initial);
  const [filter, setFilter] = useState('SEMUA');
  const [cari, setCari] = useState('');
  const [hapusId, setHapusId] = useState(null);
  const [pesan, setPesan] = useState(null);
  const tersimpan = useCallback((rows) => setData(rows), []);

  const info = useMemo(() => {
    const m = {};
    posko.forEach((p) => { m[String(p.id)] = { ...p, j: jenisPosko[p.jenis] || jenisPosko.evakuasi }; });
    return m;
  }, [posko, jenisPosko]);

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

  const jumlah = [
    ['Total warga', data.length],
    ['Sehat', data.filter((w) => w.kondisi === 'Sehat').length],
    ['Luka ringan / berat', data.filter((w) => w.kondisi === 'Luka Ringan' || w.kondisi === 'Luka Berat').length],
    ['Lansia / rentan', data.filter((w) => w.kondisi === 'Lansia / Rentan').length],
  ];
  const perPosko = useMemo(() => {
    const c = {};
    data.forEach((w) => { c[w.posko_id] = (c[w.posko_id] || 0) + 1; });
    return c;
  }, [data]);

  const q = cari.trim().toLowerCase();
  const rows = data.filter((w) => (filter === 'SEMUA' || String(w.posko_id) === filter)
    && (!q || String(w.nama_lengkap).toLowerCase().includes(q) || String(w.asal).toLowerCase().includes(q)));

  const hapus = async (w) => {
    if (!confirm(`Hapus data check-in ${w.nama_lengkap}?`)) return;
    setHapusId(w.id);
    try {
      const r = await hapusCheckin(w.id);
      if (r.checkins) setData(r.checkins);
      setPesan(r);
    } catch { setPesan({ ok: false, pesan: 'Gagal menghapus. Periksa koneksi lalu coba lagi.' }); }
    setHapusId(null);
  };

  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[1.5rem] sm:text-[1.7rem] font-bold text-deep-900">Check-in Warga di Posko</h1>
          <p className="text-[13.5px] text-deep-600 mt-1 max-w-3xl">Catat warga yang tiba di posko. Data langsung tampil di daftar warga.</p>
        </div>
        <Link href="/peta-evakuasi#evakuasi" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-air-300 hover:bg-air-100 text-[12.5px] font-semibold text-teal-700">
          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">map</span>Peta posko &amp; rute
        </Link>
      </div>

      {/* Ringkasan */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {jumlah.map(([label, n]) => (
          <div key={label} className="card px-4 py-3">
            <p className="text-[11.5px] text-deep-500">{label}</p>
            <p className="text-[1.4rem] font-extrabold font-heading text-deep-900 leading-tight">{n}</p>
          </div>
        ))}
      </div>

      {posko.length ? <FormCheckin posko={posko} jenisPosko={jenisPosko} onTersimpan={tersimpan} />
        : <p className="card p-6 text-center text-[13.5px] text-deep-500">Belum ada posko aktif. Tambahkan posko dulu sebelum mencatat check-in.</p>}

      {/* Rekap per posko */}
      <section className="card p-4 sm:p-5">
        <h2 className="font-bold text-deep-900 text-[15px]">Warga per posko</h2>
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {posko.map((p) => {
            const j = info[String(p.id)]?.j, n = perPosko[String(p.id)] || 0, on = filter === String(p.id);
            return (
              <button key={`${p.id}-${p.nama}`} type="button" aria-pressed={on} onClick={() => setFilter(on ? 'SEMUA' : String(p.id))}
                className={`text-left flex items-center gap-3 rounded-lg border px-3 py-2.5 transition ${on ? 'border-teal-500 bg-air-50 ring-1 ring-teal-500' : 'border-air-300 bg-white hover:border-teal-500'}`}>
                {j?.ikon && <img src={j.ikon} alt="" className="w-8 h-8 rounded-full shrink-0" />}
                <span className="flex-1 min-w-0">
                  <span className="block text-[13px] font-semibold text-deep-900 truncate">{p.nama}</span>
                  <span className="block text-[11px] text-deep-500 truncate">{j?.label}</span>
                </span>
                <span className="text-right shrink-0">
                  <span className="block font-heading font-extrabold text-[1.2rem] leading-none text-deep-900">{n}</span>
                  <span className="block text-[10.5px] text-deep-500">{p.kapasitas ? `/ ${p.kapasitas}` : 'warga'}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Tabel data warga */}
      <section className="card p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-deep-900 text-[15px]">Data warga check-in <span className="ml-1 whitespace-nowrap px-2 py-0.5 rounded-full bg-air-100 text-deep-700 text-[11.5px] font-semibold">{rows.length} warga</span></h2>
            <p className="text-[12px] text-deep-500">Urut dari yang terbaru</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="cariNama" className="sr-only">Cari nama</label>
            <input id="cariNama" type="search" value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari nama / asal…"
              className="px-3 py-1.5 border border-air-300 rounded-lg text-[12.5px] w-44 focus:ring-2 focus:ring-teal-500 focus:outline-none" />
            <label htmlFor="filterPosko" className="sr-only">Saring posko</label>
            <select id="filterPosko" value={filter} onChange={(e) => setFilter(e.target.value)}
              className="px-3 py-1.5 border border-air-300 rounded-lg text-[12.5px] font-semibold text-deep-700 bg-white focus:outline-none">
              <option value="SEMUA">Semua posko</option>
              {posko.map((p) => <option key={`${p.id}-${p.nama}`} value={String(p.id)}>{p.nama} ({info[String(p.id)]?.j?.label})</option>)}
            </select>
          </div>
        </div>
        {pesan && (
          <p role="status" className={`mt-3 rounded-lg px-3 py-2 text-[13px] font-semibold ${pesan.ok ? 'bg-emerald-50 border border-emerald-200 text-emerald-700' : 'bg-rose-50 border border-rose-200 text-rose-700'}`}>{pesan.pesan}</p>
        )}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-[12.5px] text-left text-deep-700">
            <thead className="text-[11px] text-white uppercase bg-deep-900">
              <tr>
                <th className="px-2 py-2.5 w-8">No</th>
                <th className="px-3 py-2.5">Nama warga</th>
                <th className="px-3 py-2.5">Posko</th>
                <th className="px-3 py-2.5 min-w-[120px]">Asal</th>
                <th className="px-2 py-2.5 w-14">Usia</th>
                <th className="px-3 py-2.5 whitespace-nowrap">Kondisi</th>
                <th className="px-3 py-2.5 whitespace-nowrap">Waktu</th>
                <th className="px-3 py-2.5">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {rows.length ? rows.map((w, i) => {
                const p = info[String(w.posko_id)];
                return (
                  <tr key={w.id} className="border-b border-air-200 hover:bg-air-50">
                    <td className="px-2 py-2.5 font-mono text-center align-top">{i + 1}</td>
                    <td className="px-3 py-2.5 font-semibold text-deep-900 align-top">{w.nama_lengkap}</td>
                    <td className="px-3 py-2.5 align-top min-w-[170px]">
                      <span className="font-semibold text-teal-700 block">{p?.nama || w.posko_id || '-'}</span>
                      {p?.j && <span className="inline-block mt-0.5 px-1.5 py-px rounded text-[10px] font-semibold text-white" style={{ background: p.j.warna }}>{p.j.label}</span>}
                      <span className="block text-[11px] text-deep-400 leading-tight line-clamp-2" title={w.lokasi_posko}>{w.lokasi_posko}</span>
                    </td>
                    <td className="px-3 py-2.5 align-top leading-relaxed min-w-[120px]">{w.asal}</td>
                    <td className="px-2 py-2.5 font-mono whitespace-nowrap align-top">{w.usia} th</td>
                    <td className="px-3 py-2.5 whitespace-nowrap align-top"><span className={`inline-block border px-2 py-0.5 rounded-full text-[11px] font-semibold ${BADGE[w.kondisi] || 'bg-air-100 text-deep-700 border-air-300'}`}>{w.kondisi}</span></td>
                    <td className="px-3 py-2.5 text-deep-400 font-mono text-[11px] whitespace-nowrap align-top">{w.waktu}</td>
                    <td className="px-3 py-2.5 align-top">
                      <button type="button" onClick={() => hapus(w)} disabled={hapusId === w.id} className="text-rose-600 hover:text-rose-700 text-[11.5px] font-semibold hover:underline disabled:opacity-50">
                        {hapusId === w.id ? 'Menghapus…' : 'Hapus'}
                      </button>
                    </td>
                  </tr>
                );
              }) : (
                <tr><td colSpan={8} className="text-center py-6 text-deep-400">{data.length ? 'Tidak ada warga yang cocok.' : 'Belum ada warga yang check-in di posko.'}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
