/**
 * Logika Dashboard Sensor (pindahan skrip data-teknis.blade.php).
 * Ambang dan rumus dibuat SAMA dengan versi Laravel supaya angka di dua web tidak berbeda.
 */
import { RANK, nodeState } from '@/components/peta/petaUtil';

export { RANK, nodeState };

/** Jumlah titik per halaman grafik riwayat (Laravel: PAGE = 10). */
export const PAGE = 10;
/** Prediksi: data jam t memprediksi status jam t + 60 menit. */
export const PRED_HORIZON_MIN = 60;
export const PRED_HISTORY_MIN = 60;

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

/** Waktu WIB tanpa zona ("2026-12-18 21:13:44") -> milidetik. */
export function wibMs(ts) {
  if (!ts) return null;
  const s = String(ts).replace(' ', 'T').replace(/(\.\d+)?([+-]\d\d(:?\d\d)?|Z)?$/, '');
  const t = new Date(s + '+07:00').getTime();
  return Number.isNaN(t) ? null : t;
}

/** Bagian tanggal & jam dalam WIB, apa pun zona waktu perangkat. */
function wib(ms) {
  const d = new Date(ms + 7 * 3600 * 1000);
  return { tgl: d.getUTCDate(), bln: d.getUTCMonth(), jam: d.getUTCHours(), mnt: d.getUTCMinutes(), dtk: d.getUTCSeconds() };
}
const dua = (n) => String(n).padStart(2, '0');

/** "18 Des 21:13" (WIB). */
export function fmtLabel(ts) {
  const ms = typeof ts === 'number' ? ts : wibMs(ts);
  if (ms === null) return 'N/A';
  const w = wib(ms);
  return `${dua(w.tgl)} ${BULAN[w.bln]} ${dua(w.jam)}:${dua(w.mnt)}`;
}
/** "21:13" (WIB). */
export function hhmm(ms) { const w = wib(ms); return `${dua(w.jam)}:${dua(w.mnt)}`; }
/** "21:13:44" (WIB). */
export function hhmmss(ms) { const w = wib(ms); return `${dua(w.jam)}:${dua(w.mnt)}:${dua(w.dtk)}`; }

/** "5 menit lalu". */
export function lalu(ms, now = Date.now()) {
  if (ms === null) return 'belum ada data';
  const s = Math.max(0, (now - ms) / 1000);
  if (s < 60) return 'baru saja';
  if (s < 3600) return `${Math.floor(s / 60)} menit lalu`;
  if (s < 86400) return `${Math.floor(s / 3600)} jam lalu`;
  return `${Math.floor(s / 86400)} hari lalu`;
}

export const angka = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : null; };
export const fx = (v, d) => (angka(v) === null ? '–' : angka(v).toFixed(d));

/** Halaman grafik dihitung dari data terbaru ke belakang, supaya halaman terakhir selalu penuh. */
export function pageSlice(arr, slide, size = PAGE) {
  const total = Math.max(1, Math.ceil(arr.length / size));
  const end = arr.length - (total - 1 - slide) * size;
  return arr.slice(Math.max(0, end - size), Math.max(0, end));
}
export const totalPage = (arr, size = PAGE) => Math.max(1, Math.ceil(arr.length / size));

export function statusToNumber(s) {
  return { AMAN: 1, WASPADA: 2, BAHAYA: 3 }[String(s || '').toUpperCase()] || 0;
}
export function statusWarna(s) {
  return { AMAN: '#22c55e', WASPADA: '#FAB44B', BAHAYA: '#f43f5e' }[String(s || '').toUpperCase()] || '#94a3b8';
}

/** Kategori hujan (mm/jam), sama dengan Laravel. */
export function kategoriHujan(r) {
  if (r > 50) return ['Sangat lebat', 'text-rose-600'];
  if (r > 20) return ['Lebat', 'text-orange-600'];
  if (r > 5) return ['Sedang', 'text-amber-600'];
  if (r > 0) return ['Ringan', 'text-sky-600'];
  return ['Tidak hujan', 'text-deep-400'];
}
/** Warna batang kelembapan: > 75 hampir jenuh, > 55 basah. */
export const warnaLembap = (v, biasa) => (v > 75 ? 'bg-rose-500' : v > 55 ? 'bg-amber-400' : biasa);

/** Status besar per titik: [label, kelas blok, teks kecil]. */
export const STATUS_BLOK = {
  BAHAYA: ['BAHAYA · EVAKUASI SEGERA', 'bg-rose-600 text-white'],
  WASPADA: ['WASPADA · SIAGA PENUH', 'bg-amber-400 text-deep-900'],
  AMAN: ['AMAN', 'bg-emerald-600 text-white'],
  PENDING: ['MENUNGGU ANALISIS', 'bg-white/10 text-white'],
  OFFLINE: ['TIDAK MENGIRIM DATA', 'bg-white/10 text-white'],
  NODATA: ['BELUM ADA DATA', 'bg-white/10 text-white'],
};

/** Label & warna titik status kecil. */
export const ST_UI = {
  AMAN: ['Aman', 'bg-emerald-500'],
  WASPADA: ['Waspada', 'bg-amber-400'],
  BAHAYA: ['Bahaya', 'bg-rose-500'],
  PENDING: ['Sedang dicek', 'bg-slate-300'],
  OFFLINE: ['Tidak mengirim data', 'bg-slate-300'],
  NODATA: ['Belum ada data', 'bg-slate-300'],
  UNKNOWN: ['Belum ada data', 'bg-slate-300'],
};

export const nodeName = (n) => (n ? n.node_name || n.node_code || `Titik ${n.id}` : '—');
export const sameId = (a, b) => String(a) === String(b);

export function desaStatus(nodes) {
  const f = nodes.map(nodeState).filter((s) => RANK[s]);
  return f.length ? f.sort((a, b) => RANK[b] - RANK[a])[0] : 'UNKNOWN';
}
export function desaList(nodes) {
  const map = {};
  nodes.forEach((n) => { const k = n.desa || 'Lainnya'; (map[k] = map[k] || []).push(n); });
  return Object.keys(map)
    .sort((a, b) => (a === 'Lainnya' ? 1 : b === 'Lainnya' ? -1 : a.localeCompare(b)))
    .map((name) => ({ name, nodes: map[name], status: desaStatus(map[name]) }));
}
/** Titik paling berisiko yang datanya segar; kalau tidak ada, titik dengan data terbaru. */
export function repNode(nodes) {
  const fresh = nodes.filter((n) => RANK[nodeState(n)]).sort((a, b) => RANK[nodeState(b)] - RANK[nodeState(a)]);
  if (fresh.length) return fresh[0];
  const ada = nodes.filter((n) => n.age_min !== null && n.age_min !== undefined).sort((a, b) => a.age_min - b.age_min);
  return ada[0] || nodes[0] || null;
}

// ---------- Daya node (INA219) ----------
export const battPct = (l) => { const v = angka(l?.battery_percent); return v === null ? null : Math.round(v); };
export const battVolt = (l) => angka(l?.battery_voltage);
/** [label, kelas chip, kelas teks, warna batang]: Baik >= 50%, Sedang 20-49%, Lemah < 20%. */
export function pwrLevel(p) {
  if (p === null) return ['Tidak terbaca', 'bg-slate-100 text-slate-500', 'text-deep-400', 'bg-slate-300'];
  if (p < 20) return ['Lemah', 'bg-rose-100 text-rose-700', 'text-rose-600', 'bg-rose-500'];
  if (p < 50) return ['Sedang', 'bg-amber-100 text-amber-700', 'text-amber-700', 'bg-amber-400'];
  return ['Baik', 'bg-emerald-100 text-emerald-700', 'text-deep-800', 'bg-emerald-500'];
}
/** Perubahan tegangan dibanding data ~1 jam sebelumnya (atau data terlama, minimal 10 menit). */
export function trenTegangan(row, logs) {
  const v = battVolt(row);
  const hasil = { teks: '–', ket: 'Belum cukup data', kelas: 'text-deep-400' };
  const adaV = logs.filter((l) => battVolt(l) !== null);
  if (v === null || !row || !adaV.length) return hasil;
  const tNow = wibMs(row.timestamp);
  const lama = adaV.filter((l) => tNow - wibMs(l.timestamp) >= 60 * 60000).pop()
    || adaV.find((l) => tNow - wibMs(l.timestamp) >= 10 * 60000);
  if (!lama) return hasil;
  const dv = v - battVolt(lama);
  const mnt = Math.round((tNow - wibMs(lama.timestamp)) / 60000);
  const rentang = mnt >= 60 ? '1 jam' : `${mnt} mnt`;
  hasil.teks = `${dv >= 0 ? '+' : ''}${dv.toFixed(2)} V`;
  if (dv > 0.02) Object.assign(hasil, { ket: `Naik dalam ${rentang}, kemungkinan diisi`, kelas: 'text-emerald-600' });
  else if (dv < -0.02) Object.assign(hasil, { ket: `Turun dalam ${rentang}`, kelas: 'text-amber-600' });
  else Object.assign(hasil, { ket: `Stabil dalam ${rentang}`, kelas: 'text-deep-500' });
  return hasil;
}

// ---------- Analitik prediktif ----------
export function sampleByInterval(data, intervalMin) {
  if (data.length < 2) return data;
  const diffMin = Math.abs(wibMs(data[1].timestamp) - wibMs(data[0].timestamp)) / 60000;
  const step = Math.max(1, Math.round(intervalMin / (diffMin || 1)));
  return data.filter((_, i) => i % step === 0);
}
/** Proyeksi sederhana (bukan AI): rata-rata 5 titik terakhir + 30% tren. */
export function projectMoisture(data, steps, intervalMin) {
  if (!data.length) return [];
  const sampled = sampleByInterval(data, intervalMin);
  const last = sampled.slice(-Math.min(5, sampled.length)).map((d) => angka(d.soil_moisture) || 0);
  const avg = last.reduce((a, b) => a + b, 0) / last.length;
  const trend = last.length >= 2 ? ((last[last.length - 1] - last[0]) / last.length) * 0.3 : 0;
  return Array.from({ length: steps }, (_, i) => Math.min(100, Math.max(0, avg + trend * (i + 1))));
}
