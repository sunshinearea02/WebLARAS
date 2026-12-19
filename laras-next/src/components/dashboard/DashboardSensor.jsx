'use client';
/**
 * Dashboard Sensor (khusus admin & kader). Pindahan data-teknis.blade.php dengan tata letak yang sama:
 *   kiri  : pilih titik, status, bacaan sensor, daya node, grafik riwayat, analitik & prediksi
 *   kanan : tautan BMKG, pembaruan otomatis, tabel 50 data terbaru
 * Data diperbarui tiap 10 detik lewat /api/dashboard-sensor (tidak memicu WhatsApp).
 */
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Grafik from './Grafik';
import {
  PAGE, PRED_HISTORY_MIN, PRED_HORIZON_MIN, RANK, ST_UI, STATUS_BLOK,
  angka, battPct, battVolt, desaList, fmtLabel, fx, hhmm, hhmmss, kategoriHujan, lalu,
  nodeName, nodeState, pageSlice, projectMoisture, pwrLevel, repNode, sameId, sampleByInterval,
  statusToNumber, statusWarna, totalPage, trenTegangan, warnaLembap, wibMs,
} from './dashUtil';

const GRID = { color: '#f1f5f9' };
const statusTicks = (axis) => { axis.ticks = [1, 2, 3].map((value) => ({ value })); };
const labelStatus = (v) => ({ 1: 'AMAN', 2: 'WASPADA', 3: 'BAHAYA' }[v] || '');
const KATA = { AMAN: 'Aman', WASPADA: 'Waspada', BAHAYA: 'Bahaya' };
const PRED_TEXT = { AMAN: 'text-emerald-700', WASPADA: 'text-amber-700', BAHAYA: 'text-rose-700' };
const PRED_BOX = { AMAN: 'bg-emerald-50 border-emerald-200', WASPADA: 'bg-amber-50 border-amber-200', BAHAYA: 'bg-rose-50 border-rose-200' };
/** Kartu status titik (sama dengan Laravel): [kelas kartu, kelas teks]. */
const KARTU_STATUS = {
  BAHAYA: ['bg-rose-50 border-rose-500', 'text-rose-700'],
  WASPADA: ['bg-yellow-50 border-yellow-500', 'text-yellow-700'],
  AMAN: ['bg-white border-emerald-500', 'text-emerald-700'],
};

/** Keterangan "cara membaca" di bawah grafik. */
const Bantuan = ({ children }) => (
  <div className="lv-help"><span className="material-symbols-outlined" aria-hidden="true">info</span><p><b>Cara membaca:</b> {children}</p></div>
);

/** Tombol ← Slide x / y → untuk grafik riwayat. */
function Halaman({ ke, total, set }) {
  return (
    <div className="flex items-center gap-1">
      <button type="button" className="lv-nav" disabled={ke <= 0} onClick={() => set(ke - 1)} aria-label="Sebelumnya">&#8592;</button>
      <span className="text-[10.5px] text-slate-400 font-mono min-w-[64px] text-center">Slide {ke + 1} / {total}</span>
      <button type="button" className="lv-nav" disabled={ke >= total - 1} onClick={() => set(ke + 1)} aria-label="Berikutnya">&#8594;</button>
    </div>
  );
}

/** Kartu grafik riwayat yang bisa digeser per 10 data. */
function Riwayat({ judul, sub, data, buat, bantuan }) {
  const total = totalPage(data);
  const [hal, setHal] = useState(null);             // null = halaman terbaru (ikut bergeser saat data baru masuk)
  const ke = hal === null ? total - 1 : Math.min(hal, total - 1);
  const potong = useMemo(() => pageSlice(data, ke), [data, ke]);
  const config = useMemo(() => buat(potong), [buat, potong]);
  return (
    <section className="lv-card p-3.5">
      <div className="flex justify-between items-center gap-2 mb-2">
        <div>
          <h3 className="text-[12.5px] font-semibold text-slate-700">{judul}</h3>
          {sub && <p className="text-[10.5px] text-slate-400">{sub}</p>}
        </div>
        <Halaman ke={ke} total={total} set={(v) => setHal(v >= total - 1 ? null : v)} />
      </div>
      <Grafik config={config} tinggi={150} label={judul} />
      <Bantuan>{bantuan}</Bantuan>
    </section>
  );
}


// ---------------- konfigurasi grafik ----------------
const garis = (label, data, warna, isi = true) => ({
  label, data, borderColor: warna, backgroundColor: `${warna}14`, fill: isi, tension: 0.4, pointRadius: 3, borderWidth: 2, spanGaps: true,
});
const sumbuPersen = { min: 0, max: 100, grid: GRID, ticks: { callback: (v) => `${v}%` } };

const buatLembap = (s) => ({ type: 'line', data: { labels: s.map((d) => fmtLabel(d.timestamp)), datasets: [garis('Kelembapan dangkal (%)', s.map((d) => d.soil_moisture), '#437118')] },
  options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: sumbuPersen, x: { grid: GRID } } } });
const buatDalam = (s) => ({ type: 'line', data: { labels: s.map((d) => fmtLabel(d.timestamp)), datasets: [garis('Kelembapan dalam (%)', s.map((d) => d.moisture_percent_deep), '#1d2a62')] },
  options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: sumbuPersen, x: { grid: GRID } } } });
const buatAksel = (s) => ({ type: 'line', data: { labels: s.map((d) => fmtLabel(d.timestamp)), datasets: [
  { ...garis('X', s.map((d) => d.accel_x), '#1d2a62', false), pointRadius: 2, borderWidth: 1.5 },
  { ...garis('Y', s.map((d) => d.accel_y), '#437118', false), pointRadius: 2, borderWidth: 1.5 },
  { ...garis('Z', s.map((d) => d.accel_z), '#a99f45', false), pointRadius: 2, borderWidth: 1.5 },
] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'top' } }, scales: { x: { grid: GRID }, y: { grid: GRID } } } });
const buatStatus = (s) => {
  const st = s.map((d) => d.status);
  return { type: 'line', data: { labels: s.map((d) => fmtLabel(d.timestamp)), datasets: [{
    label: 'Status lereng', data: st.map(statusToNumber), stepped: 'before', fill: false, borderWidth: 2.5, pointRadius: 4, pointHoverRadius: 6,
    pointBackgroundColor: st.map(statusWarna), pointBorderColor: '#fff', pointBorderWidth: 1.5,
    segment: { borderColor: (ctx) => statusWarna(st[ctx.p1DataIndex]) },
  }] }, options: { responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
    plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ` Status: ${(st[c.dataIndex] || 'UNKNOWN').toUpperCase()}` } } },
    scales: { y: { min: 0.5, max: 3.5, grid: GRID, afterBuildTicks: statusTicks, ticks: { callback: labelStatus } }, x: { grid: GRID } } } };
};
const buatYakin = (s) => ({ type: 'line', data: { labels: s.map((d) => fmtLabel(d.timestamp)), datasets: [
  garis('Keyakinan RF', s.map((d) => d.rf_confidence), '#437118', false),
  garis('Keyakinan LSTM', s.map((d) => d.lstm_confidence), '#1d2a62', false),
  { ...garis('Keyakinan prakiraan', s.map((d) => d.forecast_confidence), '#a99f45', false), borderDash: [4, 3] },
] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'top' },
  tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${c.raw != null ? `${c.raw.toFixed(1)}%` : 'N/A'}` } } },
  scales: { y: sumbuPersen, x: { grid: GRID } } } });

export default function DashboardSensor({ nodesAwal, latestAwal, logsAwal, desaUtama, urlPeta }) {
  const [nodes, setNodes] = useState(nodesAwal);
  const [latest, setLatest] = useState(latestAwal);
  const latestRef = useRef(latestAwal);
  const [logs, setLogs] = useState(logsAwal);
  const [selDesa, setSelDesa] = useState(null);
  const [selNode, setSelNode] = useState(null);
  const [riwayat, setRiwayat] = useState(null);       // riwayat 1000 data titik terpilih (status & prediksi)
  const [otomatis, setOtomatis] = useState(true);
  const [segar, setSegar] = useState(null);           // jam pembaruan terakhir
  const [jarak, setJarak] = useState(1);              // interval analitik: 1 / 5 menit
  const [kini, setKini] = useState(() => Date.now());

  const daftarDesa = useMemo(() => desaList(nodes), [nodes]);
  const desa = daftarDesa.find((d) => d.name === selDesa) || null;

  const pilihDesa = useCallback((nama, list = daftarDesa) => {
    const d = list.find((x) => x.name === nama) || list[0];
    setSelDesa(d ? d.name : null);
    setSelNode(d ? repNode(d.nodes)?.id ?? null : null);
    try { if (d) localStorage.setItem('larasDesa', d.name); } catch {}
  }, [daftarDesa]);

  // desa awal: ?desa=, lalu pilihan terakhir, lalu desa paling berisiko, lalu desa utama LARAS
  useEffect(() => {
    const list = desaList(nodesAwal);
    let simpan = null;
    try { simpan = localStorage.getItem('larasDesa'); } catch {}
    const q = new URLSearchParams(window.location.search).get('desa');
    const cocok = [q, simpan].map((c) => c && list.find((d) => d.name.toLowerCase() === c.toLowerCase())).find(Boolean);
    const terparah = list.slice().sort((a, b) => (RANK[b.status] || 0) - (RANK[a.status] || 0))[0];
    const utama = list.find((d) => d.name.toLowerCase() === String(desaUtama).toLowerCase());
    pilihDesa((cocok || (terparah && RANK[terparah.status] ? terparah : null) || utama || list[0] || {}).name, list);
  }, [nodesAwal, desaUtama]); // eslint-disable-line react-hooks/exhaustive-deps

  // data terbaru semua titik tiap 10 detik
  const ambil = useCallback(async () => {
    try {
      const r = await fetch('/api/dashboard-sensor', { cache: 'no-store' });
      if (r.status === 401) { window.location.href = '/login?kembali=/data-teknis'; return; }
      const d = await r.json();
      if (!Array.isArray(d.nodes)) return;
      setNodes(d.nodes);
      const lama = latestRef.current;
      const baru = Object.values(d.latest || {}).filter((row) => lama[row.node_id]?.id !== row.id);
      latestRef.current = { ...lama, ...(d.latest || {}) };
      setLatest(latestRef.current);
      if (baru.length) {
        setLogs((L) => {
          const salin = { ...L };
          baru.forEach((row) => { salin[row.node_id] = [...(salin[row.node_id] || []), row].slice(-1500); });
          return salin;
        });
      }
      setSegar(Date.now());
    } catch {}
  }, []);
  useEffect(() => {
    if (!otomatis) return undefined;
    const t = setInterval(ambil, 10000);
    return () => clearInterval(t);
  }, [otomatis, ambil]);
  useEffect(() => { const t = setInterval(() => setKini(Date.now()), 30000); return () => clearInterval(t); }, []);

  // riwayat status & prediksi titik terpilih: saat ganti titik, lalu tiap 60 detik
  useEffect(() => {
    if (selNode === null) { setRiwayat(null); return undefined; }
    let batal = false;
    const muat = () => fetch(`/api/dashboard-sensor/riwayat?node_id=${encodeURIComponent(selNode)}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null)).then((d) => { if (!batal) setRiwayat(d?.rows || null); }).catch(() => {});
    setRiwayat(null);
    muat();
    const t = otomatis ? setInterval(muat, 60000) : null;
    return () => { batal = true; if (t) clearInterval(t); };
  }, [selNode, otomatis]);

  // ---------- data titik terpilih ----------
  const n = nodes.find((x) => sameId(x.id, selNode));
  const row = selNode !== null ? latest[selNode] : null;
  const nodeLogs = useMemo(() => (selNode !== null ? logs[selNode] || [] : []), [logs, selNode]);
  const state = n ? nodeState(n) : 'NODATA';
  const kunciStatus = !row || state === 'OFFLINE' || state === 'NODATA' ? state : (RANK[row.status] ? row.status : 'PENDING');
  const [labelBlok, kelasBlok] = STATUS_BLOK[kunciStatus] || STATUS_BLOK.NODATA;
  const tRow = row ? wibMs(row.timestamp) : null;

  const m = angka(row?.soil_moisture), md = angka(row?.moisture_percent_deep), hujan = angka(row?.rain_1h_mm) ?? 0;
  const [kHujan, wHujan] = kategoriHujan(hujan);
  const p = battPct(row), v = battVolt(row), lv = pwrLevel(p);
  const tren = useMemo(() => trenTegangan(row, nodeLogs), [row, nodeLogs]);

  // data analitik: dari riwayat server, cadangannya riwayat yang sudah ada di halaman
  const analitik = useMemo(() => (riwayat?.length ? riwayat : nodeLogs).map((d) => ({
    ...d,
    status: String(d.status || 'AMAN').toUpperCase(),
    forecast_status: String(d.forecast_status || d.status || 'AMAN').toUpperCase(),
  })), [riwayat, nodeLogs]);
  const dataStatus = riwayat?.length ? riwayat : nodeLogs;
  const terakhir = analitik[analitik.length - 1];

  // ---------- grafik daya ----------
  const cfgDaya = useMemo(() => {
    const s = nodeLogs.slice(-100);
    return { type: 'line', data: { labels: s.map((d) => fmtLabel(d.timestamp)), datasets: [
      { label: 'Baterai (%)', data: s.map(battPct), borderColor: '#0d9488', backgroundColor: 'rgba(13,148,136,0.08)', fill: true, tension: 0.3, pointRadius: 0, borderWidth: 2, yAxisID: 'y', spanGaps: true },
      { label: 'Tegangan (V)', data: s.map(battVolt), borderColor: '#6366f1', borderDash: [5, 4], tension: 0.3, pointRadius: 0, borderWidth: 1.5, yAxisID: 'y1', spanGaps: true },
    ] }, options: { responsive: true, maintainAspectRatio: false, animation: false, interaction: { mode: 'index', intersect: false },
      plugins: { legend: { position: 'top', align: 'end' } },
      scales: { y: { min: 0, max: 100, grid: GRID, title: { display: true, text: '%' } },
        y1: { position: 'right', suggestedMin: 3.3, suggestedMax: 4.2, grid: { display: false }, title: { display: true, text: 'V' } }, x: { grid: GRID } } } };
  }, [nodeLogs]);

  // ---------- prediksi 1 jam ke depan ----------
  const pred = useMemo(() => {
    const MIN = 60000;
    const rows = analitik.map((d) => ({ t: wibMs(d.timestamp), st: d.status, fc: d.forecast_status, rf: d.rf_confidence })).filter((r) => r.t);
    if (!rows.length) return null;
    const akhir = rows[rows.length - 1], now = akhir.t;
    const rel = (t) => (t - now) / MIN;
    const tercatat = rows.filter((r) => r.t >= now - PRED_HISTORY_MIN * MIN && KATA[r.st]).map((r) => ({ x: rel(r.t), y: statusToNumber(r.st), st: r.st }));
    const prediksi = rows.filter((r) => r.t > now - PRED_HORIZON_MIN * MIN && KATA[r.fc]).map((r) => ({ x: rel(r.t) + PRED_HORIZON_MIN, y: statusToNumber(r.fc), st: r.fc }));
    if (KATA[akhir.st]) prediksi.unshift({ x: 0, y: statusToNumber(akhir.st), st: akhir.st });
    const pada = (mnt) => {
      let best = null;
      prediksi.forEach((q) => { if (q.x > 0 && Math.abs(q.x - mnt) <= 10 && (!best || Math.abs(q.x - mnt) < Math.abs(best.x - mnt))) best = q; });
      return best ? best.st : null;
    };
    const zona = {
      id: 'zonaStatus',
      beforeDatasetsDraw(chart) {
        const { ctx, chartArea: a, scales: { y } } = chart;
        [[1, 'rgba(16,185,129,0.10)'], [2, 'rgba(245,158,11,0.13)'], [3, 'rgba(244,63,94,0.12)']].forEach(([val, c]) => {
          const top = y.getPixelForValue(val + 0.5), bot = y.getPixelForValue(val - 0.5);
          ctx.fillStyle = c;
          ctx.fillRect(a.left, Math.max(top, a.top), a.right - a.left, Math.min(bot, a.bottom) - Math.max(top, a.top));
        });
      },
      afterDatasetsDraw(chart) {
        const { ctx, chartArea: a, scales: { x } } = chart, px = x.getPixelForValue(0);
        ctx.save();
        ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(px, a.top); ctx.lineTo(px, a.bottom); ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '600 10px Inter, sans-serif'; ctx.textAlign = 'center';
        const w = ctx.measureText('Sekarang').width + 10;
        ctx.fillStyle = '#1f2937'; ctx.fillRect(px - w / 2, a.top, w, 15);
        ctx.fillStyle = '#fff'; ctx.fillText('Sekarang', px, a.top + 11);
        ctx.restore();
      },
    };
    const config = {
      type: 'line',
      data: { datasets: [
        { label: 'Tercatat', data: tercatat, stepped: 'before', borderColor: '#437118', borderWidth: 3, pointRadius: 0, pointHoverRadius: 5, pointBackgroundColor: '#437118' },
        { label: 'Prediksi', data: prediksi, stepped: 'before', borderColor: '#a855f7', borderWidth: 3, borderDash: [7, 5], pointRadius: 0, pointHoverRadius: 5, pointBackgroundColor: '#a855f7' },
      ] },
      options: { responsive: true, maintainAspectRatio: false, interaction: { mode: 'nearest', axis: 'x', intersect: false },
        plugins: { legend: { display: false }, tooltip: { callbacks: {
          title: (it) => (it.length ? hhmm(now + it[0].parsed.x * MIN) : ''),
          label: (c) => ` ${c.dataset.label}: ${KATA[c.raw.st] || '—'}`,
        } } },
        scales: {
          x: { type: 'linear', min: -PRED_HISTORY_MIN, max: PRED_HORIZON_MIN, grid: GRID, ticks: { stepSize: 15, callback: (val) => (val === 0 ? 'Sekarang' : hhmm(now + val * MIN)) } },
          y: { min: 0.5, max: 3.5, grid: GRID, afterBuildTicks: statusTicks, ticks: { callback: labelStatus } },
        } },
      plugins: [zona],
    };
    return { now, langkah: [['Sekarang', now, akhir.st], ['30 menit lagi', now + 30 * MIN, pada(30)], ['60 menit lagi', now + 60 * MIN, pada(60)]], rf: akhir.rf, config };
  }, [analitik]);

  // ---------- keyakinan model & proyeksi kelembapan ----------
  const sampel = useMemo(() => sampleByInterval(analitik, jarak), [analitik, jarak]);
  const proyeksi = useMemo(() => {
    const LANGKAH = 5;
    const hist = sampel.slice(-PAGE);
    const nilai = projectMoisture(analitik, LANGKAH, jarak);
    const tAkhir = hist.length ? wibMs(hist[hist.length - 1].timestamp) : Date.now();
    const labelProj = Array.from({ length: LANGKAH }, (_, i) => fmtLabel(tAkhir + (i + 1) * jarak * 60000));
    const hv = hist.map((d) => angka(d.soil_moisture) || 0);
    return {
      berikut: nilai[0],
      config: { type: 'line', data: { labels: [...hist.map((d) => fmtLabel(d.timestamp)), ...labelProj], datasets: [
        { ...garis('Kelembapan aktual (%)', [...hv, ...Array(LANGKAH).fill(null)], '#437118'), spanGaps: false },
        { ...garis(`Proyeksi +${jarak} menit`, [...Array(Math.max(0, hv.length - 1)).fill(null), hv[hv.length - 1] ?? null, ...nilai], '#a99f45'),
          borderDash: [5, 4], pointStyle: 'triangle', pointRadius: 4, spanGaps: false },
      ] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'top' } }, scales: { y: sumbuPersen, x: { grid: GRID } } } },
    };
  }, [sampel, analitik, jarak]);

  const baris50 = useMemo(() => nodeLogs.slice(-50).reverse(), [nodeLogs]);
  const fcAkhir = terakhir?.forecast_status;

  const [kelasKartu, kelasTeks] = KARTU_STATUS[kunciStatus] || ['bg-slate-50 border-slate-400', 'text-slate-600'];
  const kotakAngka = 'rounded-lg bg-slate-50 border border-slate-100 p-2.5';
  const angkaBesar = 'font-mono text-[1.15rem] font-semibold text-slate-800';
  const satuan = 'text-[11px] text-slate-400 ml-0.5';

  return (
    <div id="dashboard-page">
      <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-5">
        {/* Judul */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <h1 className="text-[1.3rem] font-bold text-deep-900 leading-tight">
            {!desa ? 'Belum ada titik pantau' : desa.name === 'Lainnya' ? 'Titik tanpa desa' : `Desa ${desa.name}`}{' '}
            <span className="text-[13px] font-medium text-deep-500">Kec. Pacet, Kab. Mojokerto</span>
          </h1>
          <Link href={urlPeta} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-air-300 hover:bg-air-100 text-[12.5px] font-semibold text-teal-700">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">map</span>Pemantauan &amp; evakuasi (tampilan warga)
          </Link>
        </div>

        {/* Pilih desa: tiap tombol menampilkan status desa (titik terparah yang datanya masih segar) */}
        <div className="lv-card px-3 py-2 mb-4 flex items-center gap-3">
          <span className="hidden sm:inline-flex items-center gap-1 text-[12px] font-semibold text-deep-500 shrink-0">
            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">location_on</span>Pilih desa
          </span>
          <div className="no-scrollbar flex-1 min-w-0 overflow-x-auto flex gap-2" role="tablist" aria-label="Pilih desa">
            {daftarDesa.length ? daftarDesa.map((d) => {
              const on = d.name === selDesa, ui = ST_UI[d.status];
              return (
                <button key={d.name} type="button" role="tab" aria-selected={on} onClick={() => pilihDesa(d.name)}
                  className={`shrink-0 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-[12.5px] font-semibold transition ${on ? 'bg-teal-500 border-teal-500 text-white' : 'bg-white border-air-300 text-deep-700 hover:border-teal-500'}`}>
                  <span className={`w-2.5 h-2.5 rounded-full ${ui[1]}${on ? ' ring-2 ring-white' : ''}`} aria-hidden="true" />
                  {d.name === 'Lainnya' ? 'Tanpa desa' : d.name}
                  <span className={`font-normal ${on ? 'text-teal-50' : 'text-deep-400'}`}>{ui[0]} · {d.nodes.length} titik</span>
                </button>
              );
            }) : <span className="text-[12.5px] text-deep-500 py-1">Belum ada titik pantau terdaftar.</span>}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 space-y-4 min-w-0">
            {/* Pilih titik di desa terpilih */}
            <div className="flex items-center gap-2">
              <span className="text-[12px] font-semibold text-slate-500 shrink-0">Titik pantau</span>
              <div className="flex-1 min-w-0 flex flex-wrap gap-1.5" role="tablist" aria-label="Pilih titik pantau">
                {(desa ? desa.nodes : []).map((x) => {
                  const on = sameId(x.id, selNode), ui = ST_UI[nodeState(x)], b = battPct(latest[x.id]);
                  return (
                    <button key={x.id} type="button" role="tab" aria-selected={on} title={nodeName(x)} onClick={() => setSelNode(x.id)}
                      className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[12px] font-semibold transition ${on ? 'bg-deep-900 border-deep-900 text-white' : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'}`}>
                      <span className={`w-2 h-2 rounded-full ${ui[1]}`} aria-hidden="true" />{x.node_code || nodeName(x)}
                      {b !== null && <span className={`font-normal ${on ? 'text-slate-300' : b < 20 ? 'text-rose-600' : 'text-slate-400'}`}>· {b}%</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Status titik */}
            <div className={`transition-all duration-300 rounded-xl border-l-4 border p-4 flex flex-wrap items-center justify-between gap-3 ${kelasKartu}`}>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Status titik <span className="font-mono normal-case tracking-normal text-slate-600">{n ? `· ${n.node_code || ''}` : ''}</span></p>
                <p className={`text-[1.15rem] font-extrabold tracking-tight ${kelasTeks}`}>{labelBlok}</p>
                {n && <p className="text-[12px] text-slate-500">{nodeName(n)}</p>}
              </div>
              <div className="text-right">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Data terakhir</p>
                <p className="font-mono text-[12.5px] font-semibold text-slate-700">{row?.timestamp || '—'}</p>
                {tRow && <p className="text-[11px] text-slate-500">{lalu(tRow, kini)}</p>}
              </div>
            </div>

            {kunciStatus === 'BAHAYA' && (
              <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 rounded-xl p-3">
                <span className="material-symbols-outlined text-[18px] text-rose-600" aria-hidden="true">groups</span>
                <p className="text-[12px] text-rose-700 leading-relaxed"><strong>Notifikasi sudah dikirim ke kader untuk dicek di lapangan.</strong> Peringatan disebarkan ke warga setelah dikonfirmasi kader.</p>
              </div>
            )}

            {/* Bacaan sensor terbaru */}
            <section className="lv-card p-4">
              <h3 className="lv-label">Bacaan sensor terbaru</h3>
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div className={kotakAngka}>
                  <p className="text-[11px] text-slate-500">Kelembapan dangkal</p>
                  <p className={angkaBesar}>{fx(m ?? 0, 1)}<span className={satuan}>%</span></p>
                  <div className="w-full bg-slate-200/70 rounded-full h-1.5 mt-1"><div className={`h-1.5 rounded-full transition-all duration-300 ${warnaLembap(m ?? 0, 'bg-blue-500')}`} style={{ width: `${Math.min(100, Math.max(0, m ?? 0))}%` }} /></div>
                </div>
                <div className={kotakAngka}>
                  <p className="text-[11px] text-slate-500">Kelembapan dalam</p>
                  <p className={angkaBesar}>{fx(md ?? 0, 1)}<span className={satuan}>%</span></p>
                  <div className="w-full bg-slate-200/70 rounded-full h-1.5 mt-1"><div className={`h-1.5 rounded-full transition-all duration-300 ${warnaLembap(md ?? 0, 'bg-emerald-500')}`} style={{ width: `${Math.min(100, Math.max(0, md ?? 0))}%` }} /></div>
                </div>
                <div className={kotakAngka}>
                  <p className="text-[11px] text-slate-500">Curah hujan</p>
                  <p className="font-mono text-[1.15rem] font-semibold text-sky-700">{hujan.toFixed(1)}<span className={satuan}>mm/jam</span></p>
                  <p className={`text-[11.5px] font-semibold ${wHujan}`}>{kHujan}</p>
                </div>
                <div className={kotakAngka}>
                  <p className="text-[11px] text-slate-500">Pitch</p>
                  <p className={angkaBesar}>{fx(row?.pitch ?? 0, 2)}<span className={satuan}>°</span></p>
                </div>
                <div className={kotakAngka}>
                  <p className="text-[11px] text-slate-500">Roll</p>
                  <p className={angkaBesar}>{fx(row?.roll ?? 0, 2)}<span className={satuan}>°</span></p>
                </div>
                <div className={kotakAngka}>
                  <p className="text-[11px] text-slate-500" title="Selisih percepatan terhadap 1 g pada bacaan terakhir. Node diam = mendekati 0.">Guncangan</p>
                  <p className={angkaBesar}>{fx(row?.vibration, 3)}<span className={satuan}>g</span></p>
                </div>
              </div>
              <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[['Akselerometer', ['accel_x', 'accel_y', 'accel_z']], ['Giroskop', ['gyro_x', 'gyro_y', 'gyro_z']]].map(([judul, kol]) => (
                  <div key={judul} className={kotakAngka}>
                    <p className="text-[11px] text-slate-500">{judul} <span className="text-slate-400">(nilai mentah sensor)</span></p>
                    <div className="mt-1 grid grid-cols-3 gap-1.5 text-center font-mono">
                      {kol.map((k, i) => (
                        <div key={k} className="rounded-md bg-white border border-slate-100 py-1">
                          <span className="block text-[10px] font-bold text-slate-400">{'XYZ'[i]}</span>
                          <span className="text-[12px] font-semibold text-slate-700">{fx(row?.[k] ?? 0, 1)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Daya node (INA219) */}
            <section className="lv-card p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="lv-label">Daya node</h3>
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${lv[1]}`}>{lv[0]}</span>
              </div>
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-[220px_1fr] gap-3">
                <div className="grid grid-cols-3 sm:grid-cols-1 gap-2.5">
                  <div className={kotakAngka}>
                    <p className="text-[11px] text-slate-500">Sisa baterai</p>
                    <p className={angkaBesar}>{p ?? '–'}<span className={satuan}>%</span></p>
                    <div className="w-full bg-slate-200/70 rounded-full h-1.5 mt-1"><div className={`h-1.5 rounded-full transition-all duration-300 ${lv[3]}`} style={{ width: `${p === null ? 0 : Math.min(100, Math.max(0, p))}%` }} /></div>
                  </div>
                  <div className={kotakAngka}>
                    <p className="text-[11px] text-slate-500">Tegangan</p>
                    <p className={angkaBesar}>{v === null ? '–' : v.toFixed(2)}<span className={satuan}>V</span></p>
                  </div>
                  <div className={kotakAngka}>
                    <p className="text-[11px] text-slate-500">Perubahan tegangan</p>
                    <p className={angkaBesar}>{tren.teks}</p>
                    <p className={`text-[11.5px] font-semibold ${tren.kelas}`}>{tren.ket}</p>
                  </div>
                </div>
                <Grafik config={cfgDaya} tinggi={230} label="Grafik baterai dan tegangan node" />
              </div>
              <Bantuan>Diukur sensor INA219 di node. Di bawah 20% node bisa mati, cek panel surya atau ganti baterai. Tegangan naik terus biasanya berarti sedang diisi.</Bantuan>
            </section>

            {/* Grafik riwayat */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Riwayat key={`a${selNode}`} judul="Riwayat kelembapan dangkal" data={nodeLogs} buat={buatLembap}
                bantuan="Kebasahan tanah atas (±25 cm). Di atas 55% basah, di atas 75% hampir jenuh. ← → untuk data sebelumnya." />
              <Riwayat key={`b${selNode}`} judul="Riwayat kelembapan dalam" data={nodeLogs} buat={buatDalam}
                bantuan="Kebasahan tanah dalam (±75 cm), berubah lebih lambat. Ikut naik = air sudah meresap jauh, waspadai." />
              <Riwayat key={`c${selNode}`} judul="Riwayat akselerometer" data={nodeLogs} buat={buatAksel}
                bantuan="Sensor gerak sumbu X, Y, Z. Diam = garis datar (Z tinggi karena gravitasi). Lonjakan = tiang terguncang atau bergeser." />
              <Riwayat key={`d${selNode}`} judul="Riwayat status lereng" data={dataStatus} buat={buatStatus}
                bantuan="Status tiap data. Naik = memburuk, turun = membaik." />
            </div>

            {/* Analitik prediktif */}
            <section className="lv-card p-4 border-purple-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="lv-label" style={{ color: '#6b21a8' }}>Analitik prediktif</h3>
                  <p className="text-[11.5px] text-slate-500">Prakiraan status jendela berikutnya dari model RF + LSTM.</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-purple-500">Interval</span>
                  {[1, 5].map((x) => (
                    <button key={x} type="button" aria-pressed={jarak === x} onClick={() => setJarak(x)}
                      className={`px-2.5 py-1 text-[11.5px] font-bold rounded-md transition-all ${jarak === x ? 'bg-purple-600 text-white' : 'bg-white border border-purple-200 text-purple-600 hover:bg-purple-50'}`}>{x} Menit</button>
                  ))}
                </div>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {[
                  ['Prakiraan berikutnya', fcAkhir || '—', fcAkhir === 'BAHAYA' ? 'text-rose-700' : fcAkhir === 'WASPADA' ? 'text-yellow-700' : 'text-emerald-700'],
                  ['Keyakinan RF', terakhir?.rf_confidence != null ? `${Number(terakhir.rf_confidence).toFixed(1)}%` : '—', 'text-indigo-700'],
                  ['Keyakinan LSTM', terakhir?.lstm_confidence != null ? `${Number(terakhir.lstm_confidence).toFixed(1)}%` : '—', 'text-indigo-700'],
                ].map(([l, val, w]) => (
                  <span key={l} className="flex items-center gap-1.5 bg-purple-50 rounded-full px-2.5 py-0.5 border border-purple-100">
                    <span className="text-[10.5px] font-semibold text-purple-500">{l}</span><span className={`text-[10px] font-black font-mono ${w}`}>{val}</span>
                  </span>
                ))}
              </div>
            </section>

            {/* Prediksi status 1 jam ke depan */}
            <section className="lv-card p-3.5">
              <div className="flex flex-wrap justify-between items-baseline gap-2">
                <h3 className="text-[12.5px] font-semibold text-slate-700">Prediksi status 1 jam ke depan</h3>
                <p className="text-[11px] text-slate-500">{pred?.rf != null ? `Keyakinan model terbaru ${Number(pred.rf).toFixed(0)}%` : ''}</p>
              </div>
              {!pred ? (
                <p className="mt-2.5 text-[12px] text-slate-500">{riwayat === null && selNode !== null ? 'Memuat riwayat prediksi…' : 'Belum ada data prediksi untuk titik ini.'}</p>
              ) : (
                <>
                  <div className="mt-2.5 grid grid-cols-3 gap-2">
                    {pred.langkah.map(([label, t, st]) => (
                      <div key={label} className={`rounded-lg border px-2.5 py-2 ${PRED_BOX[st] || 'bg-slate-50 border-slate-200'}`}>
                        <p className="text-[10.5px] text-slate-500">{label} · {hhmm(t)}</p>
                        <p className={`text-[14px] font-bold ${PRED_TEXT[st] || 'text-slate-400'}`}>{KATA[st] || 'Belum ada'}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3"><Grafik config={pred.config} tinggi={200} label="Grafik status tercatat dan prediksi" /></div>
                </>
              )}
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] font-semibold text-slate-500">
                <span className="flex items-center gap-1"><span className="inline-block w-5 border-t-[3px] border-teal-600" />Status tercatat</span>
                <span className="flex items-center gap-1"><span className="inline-block w-5 border-t-[3px] border-dashed border-purple-500" />Prediksi model</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-emerald-100 border border-emerald-200" />Zona Aman</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-amber-100 border border-amber-200" />Zona Waspada</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-rose-100 border border-rose-200" />Zona Bahaya</span>
              </div>
              <Bantuan>Hijau = status 1 jam terakhir, ungu putus-putus = prediksi 1 jam ke depan, dipisah garis <b>Sekarang</b>. Ungu masuk zona kuning/merah = diperkirakan memburuk.</Bantuan>
            </section>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Riwayat key={`e${selNode}${jarak}`} judul="Tingkat keyakinan model" sub="RF dan LSTM per waktu" data={sampel} buat={buatYakin}
                bantuan="Keyakinan model (0–100%). Di atas 80% bisa dipegang; di bawah 60% cek data sensor dan lapangan." />
              <section className="lv-card p-3.5">
                <div className="flex flex-wrap justify-between items-center gap-2 mb-2">
                  <div>
                    <h3 className="text-[12.5px] font-semibold text-slate-700">Proyeksi kelembapan</h3>
                    <p className="text-[10.5px] text-slate-400">Rata-rata bergerak, {jarak} menit ke depan</p>
                  </div>
                  <p className="text-[11px] text-slate-500">Proyeksi berikutnya: <span className="font-mono text-[13px] font-black text-purple-700">{proyeksi.berikut != null ? proyeksi.berikut.toFixed(1) : '—'}</span> %</p>
                </div>
                <Grafik config={proyeksi.config} tinggi={150} label="Grafik proyeksi kelembapan" />
                <Bantuan>Garis penuh = kelembapan tercatat, putus-putus = proyeksi sederhana dari tren terakhir (bukan AI). Interval 1/5 menit mengatur jarak titik.</Bantuan>
              </section>
            </div>
          </div>

          {/* ================= KOLOM SAMPING ================= */}
          <aside className="lg:col-span-4 space-y-4">
            <a href="https://www.bmkg.go.id/cuaca/prakiraan-cuaca/35" target="_blank" rel="noopener" aria-label="Info cuaca prakiraan terkini BMKG (buka situs BMKG di tab baru)"
              className="group flex items-center gap-2.5 rounded-lg border border-air-300 bg-white hover:border-teal-500 hover:bg-air-50 px-3 py-2 transition">
              <img src="/images/logo bmkg.png" alt="" className="w-4 h-5 object-contain shrink-0" />
              <span className="flex-1 text-[12.5px] font-semibold text-deep-800 group-hover:text-teal-700">Info cuaca prakiraan terkini BMKG</span>
              <span className="material-symbols-outlined text-[16px] text-deep-400 group-hover:text-teal-600" aria-hidden="true">open_in_new</span>
            </a>

            <section className="lv-card p-3.5">
              <div className="flex items-center justify-between">
                <h3 className="lv-label">Pembaruan otomatis</h3>
                <button type="button" onClick={() => setOtomatis((x) => !x)} aria-pressed={otomatis}
                  className={`px-2.5 py-1 text-[11.5px] font-bold rounded-md transition-colors ${otomatis ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
                  {otomatis ? '● Aktif' : '○ Nonaktif'}
                </button>
              </div>
              <p className="mt-1.5 text-[12px] text-slate-500">Data sensor diperbarui tiap 10 detik. Terakhir: <span className="font-mono text-slate-700">{segar ? hhmmss(segar) : '—'}</span></p>
            </section>

            <section className="lv-card overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-slate-100">
                <h3 className="lv-label">Riwayat data titik ini (50 terbaru)</h3>
              </div>
              <div className="overflow-x-auto max-h-80 overflow-y-auto">
                <table className="w-full text-[11.5px]">
                  <thead className="bg-slate-50 sticky top-0">
                    <tr className="text-slate-500">
                      <th className="text-left px-3 py-2 font-semibold">Waktu</th>
                      <th className="text-right px-2 py-2 font-semibold">Lembap %</th>
                      <th className="text-right px-2 py-2 font-semibold">Guncangan (g)</th>
                      <th className="text-right px-2 py-2 font-semibold">Baterai %</th>
                      <th className="text-center px-2 py-2 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {baris50.length ? baris50.map((l) => {
                      const ls = String(l.status || 'UNKNOWN').toUpperCase(), b = battPct(l);
                      const pill = ls === 'BAHAYA' ? 'bg-rose-100 text-rose-700' : ls === 'WASPADA' ? 'bg-yellow-100 text-yellow-700' : ls === 'AMAN' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500';
                      return (
                        <tr key={l.id} className="hover:bg-slate-50/50">
                          <td className="px-3 py-1.5 font-mono text-slate-500 text-[10.5px] whitespace-nowrap">{fmtLabel(l.timestamp)}</td>
                          <td className="px-2 py-1.5 text-right font-mono text-slate-700">{(angka(l.soil_moisture) || 0).toFixed(1)}</td>
                          <td className="px-2 py-1.5 text-right font-mono text-slate-700">{(angka(l.vibration) || 0).toFixed(3)}</td>
                          <td className={`px-2 py-1.5 text-right font-mono ${pwrLevel(b)[2]}`}>{b ?? '–'}</td>
                          <td className="px-2 py-1.5 text-center"><span className={`px-1.5 py-0.5 rounded-full text-[9.5px] font-bold ${pill}`}>{ls}</span></td>
                        </tr>
                      );
                    }) : (
                      <tr><td colSpan={5} className="px-3 py-6 text-center text-slate-400">Belum ada data dari titik ini.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}
