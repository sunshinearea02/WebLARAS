'use client';
/**
 * Bagian "Data lengkap" di Dashboard Sensor: tabel baris sensor_data terbaru + hasil AI per baris.
 * Diperbarui tiap 3 detik lewat /api/data-sensor (hanya membaca, tidak mengirim WhatsApp).
 * Baris baru muncul di atas dan berkedip hijau.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { angka, hhmmss, wibMs } from './dashUtil';

const JEDA_MS = 3000;                 // node kirim tiap 12 dtk, bridge sinkron tiap 3 dtk
const PILIHAN_BARIS = [50, 100, 200, 500];
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

/** Kolom per kelompok. ambil(r) mengembalikan nilai mentah; d = jumlah desimal. */
const KELOMPOK = [
  { key: 'tanah', judul: 'Tanah', kolom: [
    { id: 'moisture_raw_dangkal', label: 'ADC dangkal', d: 0 },
    { id: 'moisture_raw_dalam', label: 'ADC dalam', d: 0 },
    { id: 'kelembapan_dangkal', label: 'Dangkal %', d: 1, ambil: (r) => r.kelembapan_dangkal ?? r.moisture_percent },
    { id: 'kelembapan_dalam', label: 'Dalam %', d: 1, ambil: (r) => r.kelembapan_dalam ?? r.moisture_percent_deep },
  ] },
  { key: 'hujan', judul: 'Hujan', kolom: [
    { id: 'rainfall_mm', label: 'mm', d: 2 },
    { id: 'rain_tips_total', label: 'Tip total', d: 0 },
  ] },
  { key: 'imu', judul: 'Gerak (IMU)', kolom: [
    { id: 'pitch', label: 'Pitch °', d: 2 }, { id: 'roll', label: 'Roll °', d: 2 },
    { id: 'ax', label: 'ax', d: 0 }, { id: 'ay', label: 'ay', d: 0 }, { id: 'az', label: 'az', d: 0 },
    { id: 'gx', label: 'gx', d: 0 }, { id: 'gy', label: 'gy', d: 0 }, { id: 'gz', label: 'gz', d: 0 },
  ] },
  { key: 'baterai', judul: 'Baterai', kolom: [
    { id: 'battery_percent', label: '%', d: 0 },
    { id: 'battery_voltage', label: 'Volt', d: 3 },
    { id: 'battery_current_ma', label: 'Arus mA', d: 1 },
    { id: 'battery_used_mah', label: 'Terpakai mAh', d: 2 },
  ] },
  // Hanya kolom yang ditulis AI sekarang (laras-ai-baru) ke sensor_data. Kolom ai_predictions dari pipeline lama tidak ditampilkan.
  { key: 'ai', judul: 'Hasil AI', kolom: [
    { id: 'status', label: 'Status', status: true },
    { id: 'forecast_status', label: 'Prakiraan 60 mnt', status: true },
  ] },
];

/** Kolom yang sudah tampil (tidak diulang di "Kolom lain"). Kualitas data & alasan sengaja tidak ditampilkan. */
const SUDAH = new Set(['id', 'node_id', 'timestamp', 'node_code', 'node_name', 'desa', 'ai', 'moisture_percent', 'moisture_percent_deep',
  'sensor_log_id',   // label asal data (NODE-01 / DEMO-REPLAY / UJI-SIM), tidak perlu ditampilkan
  ...KELOMPOK.flatMap((k) => k.kolom.map((c) => c.id))]);

const PILL = { BAHAYA: 'bg-rose-100 text-rose-700', WASPADA: 'bg-yellow-100 text-yellow-800', AMAN: 'bg-emerald-100 text-emerald-700' };

const dua = (n) => String(n).padStart(2, '0');
function tanggalJam(ts) {
  const ms = wibMs(ts);
  if (ms === null) return ['–', ''];
  const d = new Date(ms + 7 * 3600 * 1000);
  return [`${dua(d.getUTCDate())} ${BULAN[d.getUTCMonth()]}`, hhmmss(ms)];
}
const nilai = (c, r) => (c.ambil ? c.ambil(r) : r[c.id]);
function teks(c, v) {
  if (v === null || v === undefined || v === '') return '–';
  if (c.status) return String(v).toUpperCase();
  if (c.d !== undefined && angka(v) !== null) return angka(v).toFixed(c.d);
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

const pilihKelas = 'px-2 py-1 rounded-md border border-slate-200 bg-white text-[12px] text-slate-700';

export default function TabelDataSensor({ nodeTerpilih, kodeTerpilih, jalan, onSegar, onGalat }) {
  const [semua, setSemua] = useState(false);          // false = titik terpilih saja
  const [limit, setLimit] = useState(50);
  const [rows, setRows] = useState([]);
  const [muat, setMuat] = useState(true);
  const [baru, setBaru] = useState(() => new Set());
  const [tampil, setTampil] = useState({ tanah: true, hujan: true, imu: false, baterai: true, ai: true, lain: false });
  const kenal = useRef(new Set());
  const sibuk = useRef(false);
  const timerKilat = useRef(null);
  const nodeId = semua ? '' : nodeTerpilih ?? '';

  const ambil = useCallback(async (reset = false) => {
    if (sibuk.current && !reset) return;
    sibuk.current = true;
    try {
      const q = new URLSearchParams({ limit: String(limit) });
      if (nodeId !== '') q.set('node', String(nodeId));
      const r = await fetch(`/api/data-sensor?${q}`, { cache: 'no-store' });
      if (r.status === 401) { window.location.href = '/login?kembali=/data-teknis'; return; }
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const masuk = (await r.json()).rows || [];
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
      onSegar?.(Date.now());
      onGalat?.(false);
    } catch {
      onGalat?.(true);
    } finally {
      sibuk.current = false;
      setMuat(false);
    }
  }, [limit, nodeId, onSegar, onGalat]);

  // titik / jumlah baris berubah: muat ulang tanpa efek "baris baru"
  useEffect(() => { setMuat(true); ambil(true); }, [ambil]);

  // polling tiap 3 detik (berhenti saat dijeda atau tab tidak terlihat)
  useEffect(() => {
    if (!jalan) return undefined;
    const t = setInterval(() => { if (!document.hidden) ambil(); }, JEDA_MS);
    const lihat = () => { if (!document.hidden) ambil(); };
    document.addEventListener('visibilitychange', lihat);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', lihat); };
  }, [jalan, ambil]);

  const kolomLain = useMemo(() => {
    const s = new Set();
    rows.forEach((r) => Object.keys(r).forEach((k) => { if (!SUDAH.has(k)) s.add(k); }));
    return [...s].sort().map((id) => ({ id, label: id }));
  }, [rows]);

  const kelompok = useMemo(() => [
    ...KELOMPOK.filter((k) => tampil[k.key]),
    ...(tampil.lain && kolomLain.length ? [{ key: 'lain', judul: 'Kolom lain', kolom: kolomLain }] : []),
  ], [tampil, kolomLain]);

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

  const jumlahKolom = 2 + (semua ? 1 : 0) + kelompok.reduce((s, k) => s + k.kolom.length, 0);

  return (
    <section id="data-lengkap" className="lv-card overflow-hidden">
      {/* Judul + kontrol dalam satu baris */}
      <div className="px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-slate-100">
        <div className="mr-auto">
          <h2 className="lv-label">Data lengkap</h2>
          <p className="text-[11.5px] text-slate-500">Menampilkan seluruh data sensor dengan urutan terbaru di bagian atas.</p>
        </div>
        <div className="inline-flex rounded-md border border-slate-200 p-0.5 text-[12px] font-semibold" role="group" aria-label="Titik yang ditampilkan">
          {[[false, kodeTerpilih ? `Titik ${kodeTerpilih}` : 'Titik ini'], [true, 'Semua titik']].map(([v, l]) => (
            <button key={l} type="button" aria-pressed={semua === v} onClick={() => setSemua(v)}
              className={`px-2.5 py-1 rounded ${semua === v ? 'bg-deep-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>{l}</button>
          ))}
        </div>
        <label className="flex items-center gap-1.5 text-[12px] text-slate-500">
          Tampilkan
          <select value={limit} onChange={(e) => setLimit(Number(e.target.value))} className={pilihKelas}>
            {PILIHAN_BARIS.map((n) => <option key={n} value={n}>{n} baris</option>)}
          </select>
        </label>
        <button type="button" onClick={unduhCsv}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 hover:bg-slate-50 text-[12px] font-semibold text-deep-700">
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">download</span>CSV
        </button>
      </div>

      {/* Pilih kelompok kolom */}
      <div className="px-4 py-2 flex flex-wrap items-center gap-1.5 border-b border-slate-100 bg-slate-50/60" role="group" aria-label="Kelompok kolom">
        <span className="text-[11.5px] text-slate-500 mr-1">Kolom:</span>
        {[...KELOMPOK.map((k) => [k.key, k.judul]), ...(kolomLain.length ? [['lain', `Lainnya (${kolomLain.length})`]] : [])].map(([k, j]) => (
          <button key={k} type="button" aria-pressed={tampil[k]} onClick={() => setTampil((t) => ({ ...t, [k]: !t[k] }))}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11.5px] font-semibold transition ${tampil[k] ? 'bg-teal-50 border-teal-500 text-teal-700' : 'bg-white border-slate-200 text-slate-500 hover:border-slate-400'}`}>
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">{tampil[k] ? 'check' : 'add'}</span>{j}
          </button>
        ))}
      </div>

      <div className="overflow-auto max-h-[560px]">
        <table className="w-full text-[12px] border-separate border-spacing-0">
          <thead className="sticky top-0 z-10">
            <tr className="bg-slate-100 text-slate-500">
              <th colSpan={semua ? 3 : 2} className="sticky left-0 z-20 bg-slate-100 px-3 pt-1.5 text-left text-[10px] font-bold uppercase tracking-wider" />
              {kelompok.map((k) => (
                <th key={k.key} colSpan={k.kolom.length} className="px-2 pt-1.5 text-center text-[10px] font-bold uppercase tracking-wider border-l border-white">{k.judul}</th>
              ))}
            </tr>
            <tr className="bg-slate-100 text-slate-700">
              <th className="sticky left-0 z-20 bg-slate-100 px-3 pb-1.5 pt-0.5 text-left font-semibold whitespace-nowrap border-b border-slate-200">Waktu (WIB)</th>
              {semua && <th className="px-2 pb-1.5 pt-0.5 text-left font-semibold border-b border-slate-200">Titik</th>}
              <th className="px-2 pb-1.5 pt-0.5 text-right font-semibold border-b border-slate-200 text-slate-400">ID</th>
              {kelompok.map((k) => k.kolom.map((c, i) => (
                <th key={c.id} className={`px-2 pb-1.5 pt-0.5 font-semibold whitespace-nowrap border-b border-slate-200 ${c.status || k.key === 'lain' ? 'text-left' : 'text-right'} ${i === 0 ? 'border-l border-white' : ''}`}>{c.label}</th>
              )))}
            </tr>
          </thead>
          <tbody>
            {rows.length ? rows.map((r) => {
              const [tgl, jam] = tanggalJam(r.timestamp);
              return (
                <tr key={r.id} className={`group ${baru.has(r.id) ? 'baris-baru' : ''}`}>
                  <td className="sticky left-0 z-[5] bg-white group-hover:bg-slate-50 px-3 py-1.5 font-mono whitespace-nowrap border-b border-slate-100">
                    <span className="text-slate-400">{tgl} </span><span className="text-deep-900 font-semibold">{jam}</span>
                  </td>
                  {semua && (
                    <td className="px-2 py-1.5 whitespace-nowrap border-b border-slate-100 group-hover:bg-slate-50">
                      <span className="font-semibold text-deep-900">{r.node_code || `#${r.node_id}`}</span>
                      {r.desa && <span className="text-slate-400"> · {r.desa}</span>}
                    </td>
                  )}
                  <td className="px-2 py-1.5 text-right font-mono text-slate-400 border-b border-slate-100 group-hover:bg-slate-50">{r.id}</td>
                  {kelompok.map((k) => k.kolom.map((c, i) => {
                    const t = teks(c, nilai(c, r));
                    return (
                      <td key={c.id} className={`px-2 py-1.5 whitespace-nowrap border-b border-slate-100 group-hover:bg-slate-50 ${i === 0 ? 'border-l border-slate-100' : ''} ${c.status || k.key === 'lain' ? 'text-left' : 'text-right font-mono text-slate-700'}`}>
                        {c.status && t !== '–'
                          ? <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${PILL[t] || 'bg-slate-100 text-slate-500'}`}>{t}</span>
                          : t}
                      </td>
                    );
                  }))}
                </tr>
              );
            }) : (
              <tr><td colSpan={jumlahKolom} className="px-3 py-10 text-center text-slate-400">{muat ? 'Memuat data…' : 'Belum ada data dari titik ini.'}</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
