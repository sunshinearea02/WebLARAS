'use client';
/**
 * Dashboard Sensor (khusus admin & kader), satu halaman berisi:
 *   1. pilih desa & titik
 *   2. ringkasan titik : status + bacaan terakhir dalam satu kartu
 *   3. prediksi 1 jam  : status sekarang -> 60 menit lagi + arahan kader (tanpa grafik)
 *   4. grafik riwayat  : kelembapan, kemiringan, baterai, status (pilih lewat tab)
 *   5. data lengkap    : tabel sensor_data + hasil AI (dulu halaman Data Sensor)
 * Ringkasan diperbarui tiap 10 detik (/api/dashboard-sensor), tabel tiap 3 detik (/api/data-sensor).
 * Semuanya hanya membaca data: tidak memicu WhatsApp.
 */
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Grafik from './Grafik';
import TabelDataSensor from './TabelDataSensor';
import {
  RANK, ST_UI, STATUS_BLOK,
  angka, battPct, battVolt, desaList, fmtLabel, fx, hhmm, kategoriHujan, lalu,
  nodeName, nodeState, pageSlice, pwrLevel, repNode, sameId,
  statusToNumber, statusWarna, totalPage, trenTegangan, wibMs,
} from './dashUtil';

const GRID = { color: '#f1f5f9' };
const statusTicks = (axis) => { axis.ticks = [1, 2, 3].map((value) => ({ value })); };
const labelStatus = (v) => ({ 1: 'AMAN', 2: 'WASPADA', 3: 'BAHAYA' }[v] || '');
const KATA = { AMAN: 'Aman', WASPADA: 'Waspada', BAHAYA: 'Bahaya' };
const TITIK = { AMAN: 'bg-emerald-500', WASPADA: 'bg-amber-400', BAHAYA: 'bg-rose-500' };
const TEKS = { AMAN: 'text-emerald-700', WASPADA: 'text-amber-700', BAHAYA: 'text-rose-700' };
/** Kotak prediksi 60 menit diberi warna lembut sesuai statusnya. */
const BLOK_PRED = { AMAN: 'border-emerald-200 bg-emerald-50/60', WASPADA: 'border-amber-200 bg-amber-50', BAHAYA: 'border-rose-200 bg-rose-50' };
/** Garis warna di kiri kartu ringkasan. */
const TEPI = { BAHAYA: 'border-l-rose-500', WASPADA: 'border-l-amber-400', AMAN: 'border-l-emerald-500' };

// ---------------- konfigurasi grafik riwayat ----------------
const garis = (label, data, warna, isi = true) => ({
  label, data, borderColor: warna, backgroundColor: `${warna}14`, fill: isi, tension: 0.4, pointRadius: 3, borderWidth: 2, spanGaps: true,
});
const sumbuPersen = { min: 0, max: 100, grid: GRID, ticks: { callback: (v) => `${v}%` } };
const opsi = (extra = {}) => ({ responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, plugins: { legend: { position: 'top', align: 'end' } }, ...extra });
const label = (s) => s.map((d) => fmtLabel(d.timestamp));

const GRAFIK = [
  {
    key: 'lembap', judul: 'Kelembapan tanah',
    buat: (s) => ({ type: 'line', data: { labels: label(s), datasets: [
      garis('Dangkal ±25 cm', s.map((d) => d.soil_moisture), '#437118'),
      { ...garis('Dalam ±75 cm', s.map((d) => d.moisture_percent_deep), '#1d2a62'), fill: false },
    ] }, options: opsi({ scales: { y: sumbuPersen, x: { grid: GRID } } }) }),
    bantuan: 'Kelembapan di atas 55% menunjukkan kondisi tanah basah, sedangkan di atas 75% menandakan tanah hampir jenuh air. Jika kelembapan tanah bagian dalam juga meningkat, berarti air telah meresap lebih jauh ke dalam tanah sehingga perlu diwaspadai.',
  },
  {
    key: 'gerak', judul: 'Kemiringan',
    buat: (s) => ({ type: 'line', data: { labels: label(s), datasets: [
      garis('Pitch (°)', s.map((d) => d.pitch), '#1d2a62', false),
      garis('Roll (°)', s.map((d) => d.roll), '#a99f45', false),
    ] }, options: opsi({ scales: { y: { grid: GRID }, x: { grid: GRID } } }) }),
    bantuan: 'Batang dalam posisi stabil ditunjukkan oleh garis yang datar, sedangkan garis yang terus berubah menunjukkan adanya perubahan kemiringan batang akibat pergerakan tanah.',
  },
  {
    key: 'baterai', judul: 'Baterai',
    buat: (s) => ({ type: 'line', data: { labels: label(s), datasets: [
      { ...garis('Baterai (%)', s.map(battPct), '#0d9488'), yAxisID: 'y' },
      { ...garis('Tegangan (V)', s.map(battVolt), '#6366f1', false), borderDash: [5, 4], yAxisID: 'y1' },
    ] }, options: opsi({ scales: { y: { min: 0, max: 100, grid: GRID, title: { display: true, text: '%' } },
      y1: { position: 'right', suggestedMin: 3.3, suggestedMax: 4.2, grid: { display: false }, title: { display: true, text: 'V' } }, x: { grid: GRID } } }) }),
    bantuan: 'Di bawah 20% node bisa mati: cek panel surya atau ganti baterai.',
  },
  {
    key: 'status', judul: 'Status lereng', pakaiRiwayat: true,
    buat: (s) => {
      const st = s.map((d) => d.status);
      return { type: 'line', data: { labels: label(s), datasets: [{
        label: 'Status lereng', data: st.map(statusToNumber), stepped: 'before', fill: false, borderWidth: 2.5, pointRadius: 4,
        pointBackgroundColor: st.map(statusWarna), pointBorderColor: '#fff', pointBorderWidth: 1.5,
        segment: { borderColor: (ctx) => statusWarna(st[ctx.p1DataIndex]) },
      }] }, options: opsi({ plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ` Status: ${(st[c.dataIndex] || 'UNKNOWN').toUpperCase()}` } } },
        scales: { y: { min: 0.5, max: 3.5, grid: GRID, afterBuildTicks: statusTicks, ticks: { callback: labelStatus } }, x: { grid: GRID } } }) };
    },
    bantuan: 'Menampilkan hasil klasifikasi kondisi lereng oleh AI pada setiap pembaruan data. Garis yang meningkat menunjukkan kondisi semakin berisiko (Aman → Waspada → Bahaya), sedangkan garis yang menurun menandakan kondisi mulai membaik.',
  },
];

/**
 * Arahan kader sesuai status. Isinya sama dengan pesan WA kader di n8n (node Bangun Pesan:
 * VERIFIKASI, PRAKIRAAN, NODE_OFFLINE) dan batas balasan di node Konfigurasi
 * (verifikasiKader.batasMenit: BAHAYA 5 menit, WASPADA 10 menit). Ubah di dua tempat bila alurnya berubah.
 */
function arahanKader(kunci, kini, nanti) {
  if (kunci === 'OFFLINE' || kunci === 'NODATA') return [
    ['Cek node', 'Baterai, panel surya, dan antena LoRa di titik ini.'],
    ['Cek gateway', 'Raspberry Pi dan internet di posko.'],
    ['Pantau lagi', 'Status baru bisa dipercaya setelah data masuk lagi.'],
  ];
  if (kini === 'BAHAYA') return [
    ['Cek lokasi', 'Lihat retakan baru, rembesan air, tiang miring, suara gemuruh.'],
    ['Verifikasi di WA', 'Balas 1 valid, 2 sebagian, 3 alarm palsu. Tanpa balasan 5 menit, otomatis diteruskan ke warga.'],
    ['Evakuasi warga', 'Arahkan ke posko lewat jalur evakuasi, jangan lewat tebing atau jalan pintas.'],
    ['Check-in di posko', 'Catat warga yang sudah datang di menu Check-in Warga.'],
  ];
  if (kini === 'WASPADA') return [
    ['Cek lokasi', 'Lihat retakan baru, rembesan air, tiang miring, suara gemuruh.'],
    ['Verifikasi di WA', 'Balas 1 valid, 2 sebagian, 3 alarm palsu. Tanpa balasan 10 menit, otomatis diteruskan ke warga.'],
    ['Siagakan warga', 'Minta warga siapkan tas siaga dan pelajari rute evakuasi.'],
    nanti === 'BAHAYA'
      ? ['Siapkan posko', 'Diperkirakan naik ke Bahaya dalam 1 jam: pastikan posko dan jalur evakuasi siap.']
      : ['Pantau', 'Pantau halaman ini sampai status turun.'],
  ];
  if (nanti === 'WASPADA' || nanti === 'BAHAYA') return [
    ['Pantau lereng', `Diperkirakan ${KATA[nanti]} dalam 1 jam. Belum perlu disebarkan ke warga.`],
    ['Siapkan posko', 'Pastikan posko dan jalur evakuasi siap dipakai.'],
  ];
  return [['Pantau rutin', 'Tidak ada tindakan khusus.']];
}

/** Satu angka di kartu ringkasan (tanpa kotak; dipisah garis tipis). */
function Angka({ judul, nilai, satuan, ket, kelasKet = 'text-slate-500' }) {
  return (
    <div className="min-w-0 px-4 py-3">
      <p className="text-[11.5px] text-slate-500 whitespace-nowrap">{judul}</p>
      <p className="font-mono text-[1.25rem] font-semibold text-slate-800 leading-tight whitespace-nowrap">
        {nilai}{satuan && <span className="text-[11px] text-slate-400 ml-0.5 font-sans">{satuan}</span>}
      </p>
      {ket && <p className={`text-[11.5px] font-semibold leading-snug ${kelasKet}`}>{ket}</p>}
    </div>
  );
}

export default function DashboardSensor({ nodesAwal, latestAwal, logsAwal, desaUtama, urlPeta }) {
  const [nodes, setNodes] = useState(nodesAwal);
  const [latest, setLatest] = useState(latestAwal);
  const latestRef = useRef(latestAwal);
  const [logs, setLogs] = useState(logsAwal);
  const [selDesa, setSelDesa] = useState(null);
  const [selNode, setSelNode] = useState(null);
  const [riwayat, setRiwayat] = useState(null);       // riwayat 1000 data titik terpilih (status & prediksi)
  const [jalan, setJalan] = useState(true);           // pembaruan otomatis (ringkasan & tabel)
  const [segar, setSegar] = useState(() => Date.now());
  const [galat, setGalat] = useState(false);
  const [kini, setKini] = useState(() => Date.now());
  const [tabGrafik, setTabGrafik] = useState('lembap');
  const [hal, setHal] = useState(null);               // halaman grafik; null = terbaru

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
    } catch {}
  }, []);
  useEffect(() => {
    if (!jalan) return undefined;
    const t = setInterval(() => { if (!document.hidden) ambil(); }, 10000);
    return () => clearInterval(t);
  }, [jalan, ambil]);
  useEffect(() => { const t = setInterval(() => setKini(Date.now()), 1000); return () => clearInterval(t); }, []);

  // riwayat status & prediksi titik terpilih: saat ganti titik, lalu tiap 60 detik
  useEffect(() => {
    if (selNode === null) { setRiwayat(null); return undefined; }
    let batal = false;
    const muat = () => fetch(`/api/dashboard-sensor/riwayat?node_id=${encodeURIComponent(selNode)}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null)).then((d) => { if (!batal) setRiwayat(d?.rows || null); }).catch(() => {});
    setRiwayat(null);
    setHal(null);
    muat();
    const t = jalan ? setInterval(muat, 60000) : null;
    return () => { batal = true; if (t) clearInterval(t); };
  }, [selNode, jalan]);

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
  const lembapKet = (x) => (x === null ? '' : x > 75 ? 'Hampir jenuh' : x > 55 ? 'Basah' : 'Normal');
  const lembapKelas = (x) => (x > 75 ? 'text-rose-600' : x > 55 ? 'text-amber-600' : 'text-emerald-600');

  // data analitik: dari riwayat server, cadangannya riwayat yang sudah ada di halaman.
  // forecast_status tidak diisi dengan status kalau kosong: prediksi yang tidak ada ditampilkan "Belum ada".
  const analitik = useMemo(() => (riwayat?.length ? riwayat : nodeLogs).map((d) => ({
    ...d,
    status: d.status ? String(d.status).toUpperCase() : null,
    forecast_status: d.forecast_status ? String(d.forecast_status).toUpperCase() : null,
  })), [riwayat, nodeLogs]);

  // ---------- prediksi 1 jam ke depan ----------
  // AI (laras-ai-baru) menulis 2 hasil per kotak 5 menit: status sekarang dan status 60 menit lagi.
  const pred = useMemo(() => {
    const rows = analitik.filter((d) => wibMs(d.timestamp));
    if (!rows.length) return null;
    const akhir = rows[rows.length - 1];
    const t = wibMs(akhir.timestamp);
    const kini = KATA[akhir.status] ? akhir.status : null;
    const nanti = KATA[akhir.forecast_status] ? akhir.forecast_status : null;
    const arah = !kini || !nanti ? null : RANK[nanti] > RANK[kini] ? 'naik' : RANK[nanti] < RANK[kini] ? 'turun' : 'tetap';
    return { t, kini, nanti, arah };
  }, [analitik]);

  // ---------- grafik riwayat (satu kartu, pilih lewat tab) ----------
  const g = GRAFIK.find((x) => x.key === tabGrafik) || GRAFIK[0];
  const dataGrafik = g.pakaiRiwayat && riwayat?.length ? riwayat : nodeLogs;
  const totalHal = totalPage(dataGrafik);
  const keHal = hal === null ? totalHal - 1 : Math.min(hal, totalHal - 1);
  const cfgGrafik = useMemo(() => g.buat(pageSlice(dataGrafik, keHal)), [g, dataGrafik, keHal]);

  const detikLalu = Math.max(0, Math.round((kini - segar) / 1000));
  const live = !jalan ? ['bg-slate-400', 'Dijeda'] : galat ? ['bg-rose-500', 'Terputus'] : ['bg-emerald-500 animate-pulse', 'Langsung'];
  const onSegar = useCallback((t) => setSegar(t), []);
  const onGalat = useCallback((x) => setGalat(x), []);

  return (
    <div id="dashboard-page" className="bg-cream-50/40">
      <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-5 space-y-4">
        {/* ============ 1. Judul + pembaruan ============ */}
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wider text-teal-700">Dashboard Sensor</p>
            <h1 className="text-[1.35rem] font-bold text-deep-900 leading-tight">
              {!desa ? 'Belum ada titik pantau' : desa.name === 'Lainnya' ? 'Titik tanpa desa' : `Desa ${desa.name}`}{' '}
              <span className="text-[13px] font-medium text-deep-500">Kec. Pacet, Kab. Mojokerto</span>
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
            <span className="inline-flex items-center gap-2 font-semibold text-deep-700" aria-live="polite">
              <span className={`w-2.5 h-2.5 rounded-full ${live[0]}`} aria-hidden="true" />{live[1]}
              <span className="font-normal text-deep-400">· data {detikLalu <= 3 ? 'baru saja' : `${detikLalu} dtk lalu`}</span>
            </span>
            <button type="button" onClick={() => setJalan((x) => !x)} aria-pressed={!jalan}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-air-300 bg-white hover:bg-air-100 font-semibold text-deep-700">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">{jalan ? 'pause' : 'play_arrow'}</span>{jalan ? 'Jeda' : 'Lanjut'}
            </button>
            <span className="hidden sm:block w-px h-5 bg-air-300" aria-hidden="true" />
            <a href="https://www.bmkg.go.id/cuaca/prakiraan-cuaca/35" target="_blank" rel="noopener"
              className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline">
              <img src="/images/logo bmkg.png" alt="" className="w-3.5 h-4 object-contain" />Cuaca BMKG
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">open_in_new</span>
            </a>
            <Link href={urlPeta} className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">map</span>Peta warga
            </Link>
          </div>
        </header>

        {/* ============ 2. Pilih desa & titik ============ */}
        <div className="space-y-2">
          <div className="no-scrollbar overflow-x-auto flex gap-2" role="tablist" aria-label="Pilih desa">
            {daftarDesa.length ? daftarDesa.map((d) => {
              const on = d.name === selDesa, ui = ST_UI[d.status];
              return (
                <button key={d.name} type="button" role="tab" aria-selected={on} onClick={() => pilihDesa(d.name)}
                  className={`shrink-0 inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-[12.5px] font-semibold transition ${on ? 'bg-teal-500 border-teal-500 text-white' : 'bg-white border-air-300 text-deep-700 hover:border-teal-500'}`}>
                  <span className={`w-2.5 h-2.5 rounded-full ${ui[1]}${on ? ' ring-2 ring-white' : ''}`} aria-hidden="true" />
                  {d.name === 'Lainnya' ? 'Tanpa desa' : d.name}
                  <span className={`font-normal ${on ? 'text-teal-50' : 'text-deep-400'}`}>{ui[0]} · {d.nodes.length} titik</span>
                </button>
              );
            }) : <span className="text-[12.5px] text-deep-500 py-1">Belum ada titik pantau terdaftar.</span>}
          </div>
          {desa && desa.nodes.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Pilih titik pantau">
              <span className="text-[12px] text-slate-500 mr-1">Titik:</span>
              {desa.nodes.map((x) => {
                const on = sameId(x.id, selNode), ui = ST_UI[nodeState(x)];
                return (
                  <button key={x.id} type="button" role="tab" aria-selected={on} title={nodeName(x)} onClick={() => setSelNode(x.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[12px] font-semibold transition ${on ? 'bg-deep-900 border-deep-900 text-white' : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'}`}>
                    <span className={`w-2 h-2 rounded-full ${ui[1]}`} aria-hidden="true" />{x.node_code || nodeName(x)}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* ============ 3. Ringkasan titik (satu kartu) ============ */}
        <section className={`lv-card border-l-4 ${TEPI[kunciStatus] || 'border-l-slate-300'}`} aria-label="Ringkasan titik">
          <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100">
            <div className="flex items-center gap-3 min-w-0">
              <span className={`px-3 py-1 rounded-md text-[13px] font-extrabold tracking-wide ${kelasBlok.replace('bg-white/10 text-white', 'bg-slate-100 text-slate-600')}`}>{labelBlok}</span>
              <div className="min-w-0">
                <p className="text-[14px] font-bold text-deep-900 truncate">{n ? `${n.node_code || ''} · ${nodeName(n)}` : '—'}</p>
                <p className="text-[12px] text-slate-500">Data terakhir <span className="font-mono text-slate-700">{row?.timestamp || '—'}</span>{tRow ? ` · ${lalu(tRow, kini)}` : ''}</p>
              </div>
            </div>
            {kunciStatus === 'BAHAYA' && (
              <p className="flex items-center gap-1.5 text-[12px] text-rose-700">
                <span className="material-symbols-outlined text-[17px]" aria-hidden="true">groups</span>
                Kader sudah diberi tahu untuk cek lapangan; warga diberi peringatan setelah dikonfirmasi.
              </p>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-x divide-y lg:divide-y-0 divide-slate-100">
            <Angka judul="Lembap dangkal" nilai={fx(m, 1)} satuan="%" ket={lembapKet(m)} kelasKet={lembapKelas(m)} />
            <Angka judul="Lembap dalam" nilai={fx(md, 1)} satuan="%" ket={lembapKet(md)} kelasKet={lembapKelas(md)} />
            <Angka judul="Hujan 1 jam" nilai={hujan.toFixed(1)} satuan="mm" ket={kHujan} kelasKet={wHujan} />
            <Angka judul="Kemiringan (pitch / roll)" nilai={`${fx(row?.pitch, 1)} / ${fx(row?.roll, 1)}`} satuan="°" ket={`Guncangan ${fx(row?.vibration, 3)} g`} />
            <Angka judul="Baterai" nilai={p ?? '–'} satuan={`% · ${v === null ? '–' : v.toFixed(2)} V`} ket={`${lv[0]} · ${tren.ket}`} kelasKet={p !== null && p < 20 ? 'text-rose-600' : tren.kelas} />
          </div>
        </section>

        {/* ============ 4. Prediksi + grafik riwayat ============ */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="lv-card p-4 flex flex-col">
            <h2 className="lv-label">Prediksi 1 jam ke depan</h2>
            {!pred ? (
              <p className="mt-3 text-[12.5px] text-slate-500">{riwayat === null && selNode !== null ? 'Memuat prediksi…' : 'Belum ada data prediksi untuk titik ini.'}</p>
            ) : (
              <>
                {/* Sekarang -> 60 menit lagi */}
                <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-stretch gap-2">
                  <div className="rounded-lg border border-slate-200 px-3 py-2.5">
                    <p className="text-[11.5px] text-slate-500">Sekarang · {hhmm(pred.t)}</p>
                    <p className={`mt-0.5 flex items-center gap-2 text-[1.2rem] font-bold ${TEKS[pred.kini] || 'text-slate-400'}`}>
                      <span className={`shrink-0 w-3 h-3 rounded-full ${TITIK[pred.kini] || 'bg-slate-300'}`} aria-hidden="true" />{KATA[pred.kini] || 'Belum ada'}
                    </p>
                  </div>
                  <span className="self-center material-symbols-outlined text-[22px] text-slate-400" aria-hidden="true">arrow_forward</span>
                  <div className={`rounded-lg border px-3 py-2.5 ${BLOK_PRED[pred.nanti] || 'border-slate-200'}`}>
                    <p className="text-[11.5px] text-slate-500">60 menit lagi · ±{hhmm(pred.t + 3600000)}</p>
                    <p className={`mt-0.5 flex items-center gap-2 text-[1.2rem] font-bold ${TEKS[pred.nanti] || 'text-slate-400'}`}>
                      <span className={`shrink-0 w-3 h-3 rounded-full ${TITIK[pred.nanti] || 'bg-slate-300'}`} aria-hidden="true" />{KATA[pred.nanti] || 'Belum ada'}
                    </p>
                  </div>
                </div>

                {/* Kesimpulan dalam satu kalimat */}
                {(kunciStatus === 'OFFLINE' || kunciStatus === 'NODATA') ? (
                  <p className="mt-3 flex items-start gap-2 text-[13px] font-semibold text-slate-500">
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">history</span>
                    Ini prediksi terakhir sebelum titik berhenti mengirim data (data {hhmm(pred.t)}).
                  </p>
                ) : pred.arah && (
                  <p className={`mt-3 flex items-start gap-2 text-[13px] font-semibold ${pred.arah === 'naik' ? 'text-rose-700' : pred.arah === 'turun' ? 'text-emerald-700' : 'text-deep-700'}`}>
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">{pred.arah === 'naik' ? 'trending_up' : pred.arah === 'turun' ? 'trending_down' : 'trending_flat'}</span>
                    {pred.arah === 'naik' ? `Diperkirakan memburuk: ${KATA[pred.kini]} → ${KATA[pred.nanti]} dalam 1 jam.`
                      : pred.arah === 'turun' ? `Diperkirakan membaik: ${KATA[pred.kini]} → ${KATA[pred.nanti]} dalam 1 jam.`
                        : `Diperkirakan tetap ${KATA[pred.kini]} sampai 1 jam ke depan.`}
                  </p>
                )}

                {/* Arahan untuk kader: langkah berurutan sesuai status */}
                <div className="mt-3 pt-3 border-t border-slate-100">
                  <p className="text-[12px] font-bold text-deep-900">Yang perlu dilakukan kader</p>
                  <ol className="mt-2 grid gap-2 sm:grid-flow-col sm:auto-cols-fr">
                    {arahanKader(kunciStatus, pred.kini, pred.nanti).map(([judul, ket], i, semua) => (
                      <li key={judul} className="relative flex sm:flex-col gap-2.5 sm:gap-1.5">
                        <div className="flex sm:items-center items-start gap-1">
                          <span className={`shrink-0 w-6 h-6 rounded-full grid place-items-center text-[12px] font-bold text-white ${TITIK[kunciStatus === 'OFFLINE' || kunciStatus === 'NODATA' ? '' : pred.kini] || 'bg-slate-400'}`}>{i + 1}</span>
                          {i < semua.length - 1 && <span className="hidden sm:block flex-1 h-px bg-slate-200" aria-hidden="true" />}
                        </div>
                        <div className="min-w-0 sm:pr-2">
                          <p className="text-[13px] font-bold text-deep-900">{judul}</p>
                          <p className="text-[11.5px] text-slate-500 leading-snug">{ket}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              </>
            )}
          </section>

          <section className="lv-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="lv-label">Riwayat</h2>
              <div className="flex items-center gap-1">
                <button type="button" className="lv-nav" disabled={keHal <= 0} onClick={() => setHal(keHal - 1)} aria-label="Data sebelumnya">&#8592;</button>
                <span className="text-[11px] text-slate-400 font-mono min-w-[52px] text-center">{keHal + 1} / {totalHal}</span>
                <button type="button" className="lv-nav" disabled={keHal >= totalHal - 1} onClick={() => setHal(keHal + 1 >= totalHal - 1 ? null : keHal + 1)} aria-label="Data berikutnya">&#8594;</button>
              </div>
            </div>
            <div className="mt-2 flex flex-wrap gap-1 border-b border-slate-100" role="tablist" aria-label="Pilih grafik">
              {GRAFIK.map((x) => (
                <button key={x.key} type="button" role="tab" aria-selected={tabGrafik === x.key} onClick={() => { setTabGrafik(x.key); setHal(null); }}
                  className={`-mb-px px-2.5 py-1.5 text-[12.5px] font-semibold border-b-2 transition ${tabGrafik === x.key ? 'border-teal-500 text-teal-700' : 'border-transparent text-slate-500 hover:text-deep-800'}`}>
                  {x.judul}
                </button>
              ))}
            </div>
            <div className="mt-3"><Grafik config={cfgGrafik} tinggi={210} label={`Grafik riwayat ${g.judul}`} /></div>
            <p className="mt-2 text-[11.5px] text-slate-500 leading-relaxed">{g.bantuan}</p>
          </section>
        </div>

        {/* ============ 5. Data lengkap ============ */}
        <TabelDataSensor nodeTerpilih={selNode} kodeTerpilih={n?.node_code} jalan={jalan} onSegar={onSegar} onGalat={onGalat} />
      </main>
    </div>
  );
}
