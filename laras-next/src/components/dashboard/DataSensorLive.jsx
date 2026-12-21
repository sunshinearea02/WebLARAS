'use client';
/**
 * Data Sensor realtime (khusus admin & kader): tabel LENGKAP baris sensor_data terbaru
 * + hasil AI per baris. Diperbarui otomatis tiap 3 detik; baris baru muncul di atas dan berkedip.
 * Hanya membaca data (lewat /api/data-sensor): tidak mengirim WhatsApp apa pun.
 */
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { angka, hhmmss, lalu, wibMs } from './dashUtil';

const JEDA_MS = 3000;                 // node kirim tiap 12 dtk, bridge sinkron tiap 3 dtk
const PILIHAN_BARIS = [50, 100, 200, 500];
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

/** Kolom per kelompok. ambil(r) mengembalikan nilai mentah; d = jumlah desimal (null = apa adanya). */
const KELOMPOK = [
  { key: 'tanah', judul: 'Tanah', kolom: [
    { id: 'moisture_raw_dangkal', label: 'ADC dangkal', d: 0 },
    { id: 'moisture_raw_dalam', label: 'ADC dalam', d: 0 },
    { id: 'kelembapan_dangkal', label: 'Lembap dangkal %', d: 1, ambil: (r) => r.kelembapan_dangkal ?? r.moisture_percent },
    { id: 'kelembapan_dalam', label: 'Lembap dalam %', d: 1, ambil: (r) => r.kelembapan_dalam ?? r.moisture_percent_deep },
  ] },
  { key: 'hujan', judul: 'Hujan', kolom: [
    { id: 'rainfall_mm', label: 'Hujan mm', d: 2 },
    { id: 'rain_tips_total', label: 'Tip total', d: 0 },
  ] },
  { key: 'imu', judul: 'IMU (MPU6050)', kolom: [
    { id: 'ax', label: 'ax', d: 0 }, { id: 'ay', label: 'ay', d: 0 }, { id: 'az', label: 'az', d: 0 },
    { id: 'gx', label: 'gx', d: 0 }, { id: 'gy', label: 'gy', d: 0 }, { id: 'gz', label: 'gz', d: 0 },
    { id: 'pitch', label: 'pitch °', d: 2 }, { id: 'roll', label: 'roll °', d: 2 },
  ] },
  { key: 'baterai', judul: 'Baterai', kolom: [
    { id: 'battery_percent', label: 'Baterai %', d: 0 },
    { id: 'battery_voltage', label: 'Tegangan V', d: 3 },
  ] },
  { key: 'ai', judul: 'Hasil AI', kolom: [
    { id: 'status', label: 'Status', status: true },
    { id: 'forecast_status', label: 'Prakiraan', status: true, ambil: (r) => r.forecast_status ?? r.ai?.forecast_status },
    { id: 'ai_rf', label: 'RF', status: true, ambil: (r) => r.ai?.rf_status },
    { id: 'ai_imu', label: 'IMU', status: true, ambil: (r) => r.ai?.imu_status },
    { id: 'ai_hydro_ml', label: 'Hidro ML', status: true, ambil: (r) => r.ai?.hydro_ml_status },
    { id: 'ai_hydro_rule', label: 'Hidro aturan', status: true, ambil: (r) => r.ai?.hydro_rule_status },
    { id: 'ai_cri', label: 'Indeks risiko', d: 3, ambil: (r) => r.ai?.composite_risk_index },
    { id: 'ai_rf_conf', label: 'Yakin RF', d: 2, ambil: (r) => r.ai?.rf_confidence },
    { id: 'ai_quality', label: 'Kualitas data', ambil: (r) => r.ai?.data_quality },
    { id: 'ai_reasons', label: 'Alasan', panjang: true, ambil: (r) => r.ai?.reasons },
  ] },
];

/** Kolom yang sudah tampil di tempat lain (tidak diulang di "Lainnya"). */
const SUDAH = new Set(['id', 'node_id', 'timestamp', 'node_code', 'node_name', 'desa', 'ai', 'moisture_percent', 'moisture_percent_deep',
  ...KELOMPOK.flatMap((k) => k.kolom.map((c) => c.id))]);

const PILL = {
  BAHAYA: 'bg-rose-100 text-rose-700', WASPADA: 'bg-yellow-100 text-yellow-800', AMAN: 'bg-emerald-100 text-emerald-700',
};

const dua = (n) => String(n).padStart(2, '0');
function tanggalJam(ts) {
  const ms = wibMs(ts);
  if (ms === null) return ['–', ''];
  const d = new Date(ms + 7 * 3600 * 1000);
  return [`${dua(d.getUTCDate())} ${BULAN[d.getUTCMonth()]}`, hhmmss(ms)];
}
function nilai(c, r) { return c.ambil ? c.ambil(r) : r[c.id]; }
function teks(c, v) {
  if (v === null || v === undefined || v === '') return '–';
  if (c.status) return String(v).toUpperCase();
  if (c.d !== undefined && c.d !== null && angka(v) !== null) return angka(v).toFixed(c.d);
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

export default function DataSensorLive({ nodes, rowsAwal }) {
  const [rows, setRows] = useState(rowsAwal);
  const [nodeId, setNodeId] = useState('');
  const [limit, setLimit] = useState(100);
  const [jalan, setJalan] = useState(true);
  const [galat, setGalat] = useState('');
  const [segar, setSegar] = useState(Date.now());
  const [kini, setKini] = useState(Date.now());
  const [baru, setBaru] = useState(() => new Set());
  const [tampil, setTampil] = useState({ tanah: true, hujan: true, imu: true, baterai: true, ai: true, lain: false });
  const kenal = useRef(new Set(rowsAwal.map((r) => r.id)));
  const sibuk = useRef(false);
  const timerKilat = useRef(null);

  const ambil = useCallback(async (reset = false) => {
    if (sibuk.current) return;
    sibuk.current = true;
    try {
      const q = new URLSearchParams({ limit: String(limit) });
      if (nodeId) q.set('node', nodeId);
      const r = await fetch(`/api/data-sensor?${q}`, { cache: 'no-store' });
      if (r.status === 401) { window.location.href = '/login?kembali=/data-sensor'; return; }
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const d = await r.json();
      const masuk = d.rows || [];
      if (reset) {
        kenal.current = new Set(masuk.map((x) => x.id));
        setBaru(new Set());
      } else {
        const idBaru = masuk.filter((x) => !kenal.current.has(x.id)).map((x) => x.id);
        idBaru.forEach((id) => kenal.current.add(id));
        if (idBaru.length) {
          setBaru(new Set(idBaru));
          clearTimeout(timerKilat.current);
          timerKilat.current = setTimeout(() => setBaru(new Set()), 2500);
        }
      }
      setRows(masuk);
      setSegar(Date.now());
      setGalat('');
    } catch (e) {
      setGalat('Gagal memuat data terbaru. Mencoba lagi…');
    } finally {
      sibuk.current = false;
    }
  }, [limit, nodeId]);

  // filter / jumlah baris berubah: muat ulang tanpa efek "baris baru"
  const awal = useRef(true);
  useEffect(() => {
    if (awal.current) { awal.current = false; return; }
    ambil(true);
  }, [ambil]);

  // polling tiap 3 detik (berhenti saat dijeda atau tab tidak terlihat)
  useEffect(() => {
    if (!jalan) return undefined;
    const t = setInterval(() => { if (!document.hidden) ambil(); }, JEDA_MS);
    const lihat = () => { if (!document.hidden) ambil(); };
    document.addEventListener('visibilitychange', lihat);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', lihat); };
  }, [jalan, ambil]);

  useEffect(() => { const t = setInterval(() => setKini(Date.now()), 1000); return () => clearInterval(t); }, []);

  // kolom tambahan yang ada di database tapi belum dikenal halaman ini
  const kolomLain = useMemo(() => {
    const s = new Set();
    rows.forEach((r) => Object.keys(r).forEach((k) => { if (!SUDAH.has(k)) s.add(k); }));
    return [...s].sort().map((id) => ({ id, label: id }));
  }, [rows]);

  const kelompok = useMemo(() => [
    ...KELOMPOK.filter((k) => tampil[k.key]),
    ...(tampil.lain && kolomLain.length ? [{ key: 'lain', judul: 'Kolom lain', kolom: kolomLain }] : []),
  ], [tampil, kolomLain]);

  // ringkasan per node: data terakhir & jumlah baris 1 menit terakhir
  const ringkas = useMemo(() => {
    const per = {};
    rows.forEach((r) => {
      const ms = wibMs(r.timestamp);
      const p = per[r.node_id] || (per[r.node_id] = { kode: r.node_code || `Node ${r.node_id}`, desa: r.desa, terakhir: null, status: null, menit: 0 });
      if (ms !== null && (p.terakhir === null || ms > p.terakhir)) { p.terakhir = ms; p.status = r.status; }
      if (ms !== null && kini - ms <= 60000) p.menit += 1;
    });
    return Object.values(per).sort((a, b) => a.kode.localeCompare(b.kode));
  }, [rows, kini]);

  function unduhCsv() {
    const kol = kelompok.flatMap((k) => k.kolom);
    const kepala = ['waktu_wib', 'id', 'node', 'desa', ...kol.map((c) => c.id)];
    const sel = (v) => { const s = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const isi = rows.map((r) => [tanggalJam(r.timestamp).join(' '), r.id, r.node_code ?? r.node_id, r.desa ?? '', ...kol.map((c) => nilai(c, r))].map(sel).join(','));
    const blob = new Blob([[kepala.join(','), ...isi].join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `laras-data-sensor-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const detikLalu = Math.round((kini - segar) / 1000);
  const statusLive = !jalan ? ['bg-slate-400', 'Dijeda'] : galat ? ['bg-rose-500', 'Terputus'] : ['bg-emerald-500 animate-pulse', 'Langsung'];

  return (
    <div id="dashboard-page">
      <main className="max-w-[1400px] mx-auto px-4 sm:px-6 py-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h1 className="text-[1.3rem] font-bold text-deep-900 leading-tight">Data Sensor Realtime</h1>
            <p className="text-[12.5px] text-deep-500 mt-0.5">Semua kolom dari tabel <span className="font-mono">sensor_data</span> + hasil AI, terbaru di atas. Diperbarui otomatis tiap 3 detik.</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-air-300 text-[12.5px] font-semibold text-deep-700">
              <span className={`w-2.5 h-2.5 rounded-full ${statusLive[0]}`} aria-hidden="true" />
              {statusLive[1]}
              <span className="font-normal text-deep-400">· {detikLalu <= 1 ? 'baru saja' : `${detikLalu} dtk lalu`}</span>
            </span>
            <Link href="/data-teknis" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-air-300 hover:bg-air-100 text-[12.5px] font-semibold text-teal-700">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">monitoring</span>Dashboard Sensor
            </Link>
          </div>
        </div>

        {galat && <p role="alert" className="mb-3 px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-[12.5px] text-rose-700">{galat}</p>}

        {/* Ringkasan tiap node */}
        <div className="no-scrollbar flex gap-2 overflow-x-auto mb-3">
          {ringkas.length ? ringkas.map((p) => {
            const st = String(p.status || '').toUpperCase();
            const segarNode = p.terakhir !== null && kini - p.terakhir <= 60000;
            return (
              <div key={p.kode} className="lv-card shrink-0 px-3 py-2 min-w-[150px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-bold text-deep-900">{p.kode}</span>
                  <span className={`px-1.5 py-0.5 rounded-full text-[9.5px] font-bold ${PILL[st] || 'bg-slate-100 text-slate-500'}`}>{st || 'BELUM'}</span>
                </div>
                <div className="text-[11.5px] text-deep-500">{p.desa || 'Tanpa desa'}</div>
                <div className={`mt-1 text-[11.5px] font-semibold ${segarNode ? 'text-emerald-700' : 'text-slate-500'}`}>
                  {segarNode ? `● ${p.menit} data/menit` : `○ ${lalu(p.terakhir, kini)}`}
                </div>
              </div>
            );
          }) : <span className="text-[12.5px] text-deep-500">Belum ada data.</span>}
        </div>

        {/* Kontrol */}
        <div className="lv-card px-3 py-2.5 mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <label className="flex items-center gap-2 text-[12.5px] font-semibold text-deep-700">
            Titik
            <select value={nodeId} onChange={(e) => setNodeId(e.target.value)} className="px-2 py-1 rounded-md border border-air-300 bg-white text-[12.5px] font-normal">
              <option value="">Semua node</option>
              {nodes.map((n) => <option key={n.id} value={n.id}>{n.node_code}{n.desa ? ` (${n.desa})` : ''}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2 text-[12.5px] font-semibold text-deep-700">
            Baris
            <select value={limit} onChange={(e) => setLimit(Number(e.target.value))} className="px-2 py-1 rounded-md border border-air-300 bg-white text-[12.5px] font-normal">
              {PILIHAN_BARIS.map((n) => <option key={n} value={n}>{n} terbaru</option>)}
            </select>
          </label>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Kelompok kolom">
            {[...KELOMPOK.map((k) => [k.key, k.judul]), ['lain', `Kolom lain${kolomLain.length ? ` (${kolomLain.length})` : ''}`]].map(([k, j]) => (
              <button key={k} type="button" aria-pressed={tampil[k]} onClick={() => setTampil((t) => ({ ...t, [k]: !t[k] }))}
                className={`px-2.5 py-1 rounded-md border text-[12px] font-semibold transition ${tampil[k] ? 'bg-teal-500 border-teal-500 text-white' : 'bg-white border-air-300 text-deep-600 hover:border-teal-500'}`}>
                {j}
              </button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button type="button" onClick={() => setJalan((v) => !v)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-air-300 hover:bg-air-100 text-[12.5px] font-semibold text-deep-700">
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">{jalan ? 'pause' : 'play_arrow'}</span>{jalan ? 'Jeda' : 'Lanjut'}
            </button>
            <button type="button" onClick={unduhCsv}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-600 text-white text-[12.5px] font-semibold">
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">download</span>CSV
            </button>
          </div>
        </div>

        {/* Tabel */}
        <section className="lv-card overflow-hidden">
          <div className="overflow-auto max-h-[calc(100vh-var(--tinggi-header,64px)-250px)] min-h-[320px]">
            <table className="w-full text-[11.5px] border-separate border-spacing-0">
              <thead className="sticky top-0 z-10">
                <tr className="bg-deep-900 text-white">
                  <th colSpan={3} className="sticky left-0 z-20 bg-deep-900 px-3 py-1.5 text-left text-[10.5px] font-bold uppercase tracking-wider">Baris</th>
                  {kelompok.map((k) => (
                    <th key={k.key} colSpan={k.kolom.length} className="px-2 py-1.5 text-center text-[10.5px] font-bold uppercase tracking-wider border-l border-white/15">{k.judul}</th>
                  ))}
                </tr>
                <tr className="bg-slate-50 text-slate-600">
                  <th className="sticky left-0 z-20 bg-slate-50 px-3 py-2 text-left font-semibold whitespace-nowrap border-b border-slate-200">Waktu (WIB)</th>
                  <th className="bg-slate-50 px-2 py-2 text-right font-semibold border-b border-slate-200">ID</th>
                  <th className="bg-slate-50 px-2 py-2 text-left font-semibold border-b border-slate-200">Node</th>
                  {kelompok.map((k) => k.kolom.map((c, i) => (
                    <th key={c.id} className={`px-2 py-2 font-semibold whitespace-nowrap border-b border-slate-200 ${c.status || c.panjang || k.key === 'lain' ? 'text-left' : 'text-right'} ${i === 0 ? 'border-l border-slate-200' : ''}`}>{c.label}</th>
                  )))}
                </tr>
              </thead>
              <tbody>
                {rows.length ? rows.map((r) => {
                  const [tgl, jam] = tanggalJam(r.timestamp);
                  const kilat = baru.has(r.id);
                  return (
                    <tr key={r.id} className={`group ${kilat ? 'baris-baru' : ''}`}>
                      <td className="sticky left-0 z-[5] bg-white group-hover:bg-slate-50 px-3 py-1.5 font-mono whitespace-nowrap border-b border-slate-100">
                        <span className="text-slate-400">{tgl} </span><span className="text-deep-900 font-semibold">{jam}</span>
                      </td>
                      <td className="px-2 py-1.5 text-right font-mono text-slate-500 border-b border-slate-100 group-hover:bg-slate-50">{r.id}</td>
                      <td className="px-2 py-1.5 whitespace-nowrap border-b border-slate-100 group-hover:bg-slate-50">
                        <span className="font-semibold text-deep-900">{r.node_code || `#${r.node_id}`}</span>
                        {r.desa && <span className="text-slate-400"> · {r.desa}</span>}
                      </td>
                      {kelompok.map((k) => k.kolom.map((c, i) => {
                        const v = nilai(c, r), t = teks(c, v);
                        return (
                          <td key={c.id} className={`px-2 py-1.5 border-b border-slate-100 group-hover:bg-slate-50 ${i === 0 ? 'border-l border-slate-100' : ''} ${c.status || c.panjang || k.key === 'lain' ? 'text-left' : 'text-right font-mono text-slate-700'} ${c.panjang ? 'min-w-[220px] max-w-[360px] text-slate-600' : 'whitespace-nowrap'}`}
                            title={c.panjang && t !== '–' ? t : undefined}>
                            {c.status && t !== '–'
                              ? <span className={`px-1.5 py-0.5 rounded-full text-[9.5px] font-bold ${PILL[t] || 'bg-slate-100 text-slate-500'}`}>{t}</span>
                              : c.panjang ? <span className="line-clamp-2">{t}</span> : t}
                          </td>
                        );
                      }))}
                    </tr>
                  );
                }) : (
                  <tr><td colSpan={3 + kelompok.reduce((s, k) => s + k.kolom.length, 0)} className="px-3 py-10 text-center text-slate-400">Belum ada data sensor.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="px-3 py-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-slate-500">
            <span>{rows.length} baris ditampilkan{nodeId ? '' : ' (semua node)'} · baris baru berkedip hijau</span>
            <span>Hanya membaca data, tidak mengirim WhatsApp.</span>
          </div>
        </section>
      </main>
    </div>
  );
}
