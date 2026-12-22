/**
 * Logika data sensor: pindahan dari app/Models/SensorLog.php dan EvacuationMapController.php (Laravel).
 * Rumusnya dibuat SAMA supaya angka di web Next.js dan web Laravel tidak berbeda.
 */
import { query, safe } from './db';
import { LARAS } from './laras';

/** mm hujan per jungkitan rain gauge (sama dengan MM_PER_TIP di firmware dan AI). */
export const MM_PER_TIP = 0.4;
/** 1 g dalam satuan mentah MPU6050 pada rentang +-2 g. */
const LSB_PER_G = 16384;

const num = (v) => (v === null || v === undefined || v === '' ? null : Number(v));

/** Waktu WIB "YYYY-MM-DD HH:mm:ss" -> milidetik (sensor_data disimpan dalam WIB tanpa zona). */
export function wibMs(ts) {
  if (!ts) return null;
  const s = String(ts).replace(' ', 'T').replace(/(\.\d+)?([+-]\d\d(:?\d\d)?|Z)?$/, '');
  return new Date(s + '+07:00').getTime();
}

/** Format waktu WIB untuk query: "YYYY-MM-DD HH:mm:ss". */
function wibText(ms) {
  const d = new Date(ms + 7 * 3600 * 1000);
  return d.toISOString().slice(0, 19).replace('T', ' ');
}

/**
 * Guncangan sesaat (g): |sqrt(ax^2 + ay^2 + az^2) - 1 g|. Node diam = mendekati 0.
 * Kalau AI lama mengisi ai_predictions.vibration, nilai itu yang dipakai.
 */
export function vibration(row, pred) {
  const ai = num(pred?.vibration) ?? num(pred?.vibration_g);
  if (ai !== null) return ai;
  const a = [row.ax, row.ay, row.az].map(num);
  if (a.includes(null)) return null;
  const besar = Math.sqrt(a.reduce((s, v) => s + v * v, 0));
  if (besar === 0) return null;
  // firmware baru: LSB mentah (1 g = 16384). Data lama bisa dalam m/s2 (~9,8) atau g (~1).
  const g = besar > 100 ? besar / LSB_PER_G : besar > 3 ? besar / 9.80665 : besar;
  return Math.round(Math.abs(g - 1) * 1000) / 1000;
}

/** Lengkapi satu baris sensor_data dengan nama-nama kolom yang dipakai tampilan (seperti mapFields Laravel). */
export function mapRow(row, pred = null) {
  if (!row) return null;
  const m = num(row.moisture_percent) ?? num(row.kelembapan_dangkal);
  const md = num(row.moisture_percent_deep) ?? num(row.kelembapan_dalam);
  return {
    ...row,
    moisture_percent: m,
    moisture_percent_deep: md,
    soil_moisture: m,
    accel_x: num(row.ax), accel_y: num(row.ay), accel_z: num(row.az),
    gyro_x: num(row.gx), gyro_y: num(row.gy), gyro_z: num(row.gz),
    vibration: vibration(row, pred),
    forecast_status: row.forecast_status ?? pred?.forecast_status ?? null,
    rf_confidence: num(pred?.rf_confidence),
    lstm_confidence: num(pred?.lstm_confidence),
    forecast_confidence: num(pred?.forecast_confidence),
    status_ai: String(row.status ?? 'UNKNOWN').toUpperCase(),
  };
}

async function predictionsFor(ids) {
  if (!ids.length) return {};
  const rows = await safe(
    () => query(`SELECT * FROM ai_predictions WHERE sensor_data_id IN (${ids.map(() => '?').join(',')})`, ids),
    [],
  );
  return Object.fromEntries(rows.map((p) => [p.sensor_data_id, p]));
}

/** Baris sensor_data terakhir tiap node, sudah dilengkapi (key = node_id). */
export async function latestPerNode() {
  const rows = await safe(
    () => query('SELECT * FROM sensor_data WHERE id IN (SELECT MAX(id) FROM sensor_data GROUP BY node_id)'),
    [],
  );
  const pred = await predictionsFor(rows.map((r) => r.id));
  return Object.fromEntries(rows.map((r) => [r.node_id, mapRow(r, pred[r.id])]));
}

/** Baris sensor_data terbaru (semua node). */
export async function latestRow() {
  const rows = await safe(() => query('SELECT * FROM sensor_data ORDER BY timestamp DESC, id DESC LIMIT 1'), []);
  if (!rows.length) return null;
  const pred = await predictionsFor([rows[0].id]);
  return mapRow(rows[0], pred[rows[0].id]);
}

/**
 * Curah hujan 1 jam terakhir (mm) per node, dihitung mundur 60 menit dari bacaan terakhir tiap node.
 * Utamakan counter rain_tips_total (counter turun = ESP restart), cadangannya jumlah rainfall_mm.
 */
export async function hujanSatuJam(lastRows) {
  const hasil = {};
  for (const row of lastRows) {
    if (!row || row.node_id == null || !row.timestamp) continue;
    const sampai = wibMs(row.timestamp);
    const data = await safe(
      () => query(
        'SELECT rain_tips_total, rainfall_mm FROM sensor_data WHERE node_id = ? AND timestamp > ? AND timestamp <= ? ORDER BY timestamp, id',
        [row.node_id, wibText(sampai - 60 * 60000), wibText(sampai)],
      ),
      [],
    );
    const tips = data.map((d) => num(d.rain_tips_total)).filter((v) => v !== null);
    if (tips.length >= 2) {
      let jungkit = 0;
      for (let i = 1; i < tips.length; i++) {
        const selisih = tips[i] - tips[i - 1];
        jungkit += selisih >= 0 ? selisih : tips[i];
      }
      hasil[row.node_id] = Math.round(jungkit * MM_PER_TIP * 10) / 10;
      continue;
    }
    const mm = data.map((d) => num(d.rainfall_mm)).filter((v) => v !== null);
    hasil[row.node_id] = mm.length ? Math.round(mm.reduce((s, v) => s + v, 0) * 10) / 10 : null;
  }
  return hasil;
}

/** "5 menit yang lalu" (meniru diffForHumans Laravel berbahasa Indonesia). */
export function sejak(ms, now = Date.now()) {
  const d = Math.max(0, Math.round((now - ms) / 1000));
  const unit = [
    [31536000, 'tahun'], [2592000, 'bulan'], [604800, 'minggu'], [86400, 'hari'], [3600, 'jam'], [60, 'menit'], [1, 'detik'],
  ].find(([s]) => d >= s) || [1, 'detik'];
  return `${Math.max(1, Math.floor(d / unit[0]))} ${unit[1]} yang lalu`;
}

/** Node sensor + data terakhir tiap node (status risiko, waktu, nilai sensor). Sama dengan nodesForMap(). */
export async function nodesForMap() {
  const nodes = await safe(() => query('SELECT * FROM sensor_nodes ORDER BY node_code'), null);
  if (!nodes) return [];
  const latest = await latestPerNode();
  const hujan = await hujanSatuJam(Object.values(latest));
  const now = Date.now();

  return nodes.map((n) => {
    const last = latest[n.id];
    const tilt = last && (last.pitch != null || last.roll != null)
      ? Math.round(Math.max(Math.abs(num(last.pitch) || 0), Math.abs(num(last.roll) || 0)) * 10) / 10 : null;
    const st = String(last?.status ?? '').toUpperCase();
    const status = !last ? 'UNKNOWN' : ['', 'UNKNOWN'].includes(st) ? 'PENDING' : st;
    const fc = String(last?.forecast_status ?? '').toUpperCase();
    const t = last?.timestamp ? wibMs(last.timestamp) : null;
    return {
      id: n.id,
      node_code: n.node_code,
      node_name: n.node_name,
      desa: n.desa,
      notes: n.notes,
      lat: num(n.latitude),
      lng: num(n.longitude),
      status,
      status_label: status === 'UNKNOWN' ? 'BELUM ADA DATA' : status === 'PENDING' ? 'MENUNGGU ANALISIS' : status,
      last_at: t ? sejak(t, now) : null,
      age_min: t ? Math.round((now - t) / 60000) : null,
      moisture: last?.moisture_percent != null ? Math.round(last.moisture_percent * 10) / 10 : null,
      moisture_deep: last?.moisture_percent_deep != null ? Math.round(last.moisture_percent_deep * 10) / 10 : null,
      rain: hujan[n.id] ?? null,
      tilt,
      battery: last?.battery_percent != null ? Math.round(num(last.battery_percent)) : null,
      forecast: ['AMAN', 'WASPADA', 'BAHAYA'].includes(fc) ? fc : null,
    };
  });
}

/** Daftar posko: dari tabel poskos (yang aktif) + posko bawaan konfigurasi. Sama dengan getDaftarPosko(). */
export async function daftarPosko() {
  const db = await safe(() => query('SELECT * FROM poskos WHERE aktif = ? ORDER BY nama', [true]), []);
  const dariDb = db.map((p) => ({
    id: p.id, nama: p.nama, lat: num(p.latitude), lng: num(p.longitude),
    lokasi: p.alamat ?? '-', jenis: p.jenis, keterangan: p.keterangan, dariDb: true,
  }));
  const dariConfig = LARAS.posko.map((p) => ({ ...p, jenis: 'evakuasi' }));

  const warga = Object.fromEntries(
    (await safe(() => query('SELECT posko_id, COUNT(*) AS n FROM evacuation_checkins GROUP BY posko_id'), []))
      .map((r) => [String(r.posko_id), Number(r.n)]),
  );

  const gabung = new Map();
  for (const p of [...dariConfig, ...dariDb]) gabung.set(`${p.nama ?? ''}|${p.lat ?? ''}|${p.lng ?? ''}`, p);
  return [...gabung.values()].map((p) => ({
    ...p,
    jenis: LARAS.jenisPosko[p.jenis] ? p.jenis : 'evakuasi',
    warga: warga[String(p.id ?? '')] ?? 0,
  }));
}

// ---------------------------------------------------------------------------
// Dashboard Sensor (khusus petugas). Pindahan DashboardController@teknis, getNodesNow,
// getForecastHistory (Laravel). Baris dipersingkat ke kolom yang dipakai grafik supaya ringan.
// ---------------------------------------------------------------------------

/** Kolom satu baris sensor untuk dashboard. */
export function barisDashboard(r) {
  return {
    id: Number(r.id),
    node_id: r.node_id,
    timestamp: r.timestamp,
    soil_moisture: r.soil_moisture,
    moisture_percent_deep: r.moisture_percent_deep,
    accel_x: r.accel_x, accel_y: r.accel_y, accel_z: r.accel_z,
    gyro_x: r.gyro_x, gyro_y: r.gyro_y, gyro_z: r.gyro_z,
    pitch: num(r.pitch), roll: num(r.roll),
    vibration: r.vibration,
    status: r.status_ai,
    forecast_status: r.forecast_status ? String(r.forecast_status).toUpperCase() : null,
    rf_confidence: r.rf_confidence, lstm_confidence: r.lstm_confidence, forecast_confidence: r.forecast_confidence,
    battery_percent: num(r.battery_percent), battery_voltage: num(r.battery_voltage),
    battery_current_ma: num(r.battery_current_ma), battery_used_mah: num(r.battery_used_mah),
    ...(r.rain_1h_mm !== undefined ? { rain_1h_mm: r.rain_1h_mm } : {}),
  };
}

/** N baris terbaru satu node, urut waktu naik. */
export async function riwayatNode(nodeId, limit = 300) {
  const rows = await safe(
    () => query('SELECT * FROM sensor_data WHERE node_id = ? ORDER BY timestamp DESC, id DESC LIMIT ?', [nodeId, limit]),
    [],
  );
  rows.reverse();
  const pred = await predictionsFor(rows.map((r) => r.id));
  return rows.map((r) => barisDashboard(mapRow(r, pred[r.id])));
}

/** Riwayat awal semua node (300 baris per node, seperti LOG_PER_NODE di Laravel). */
export async function riwayatSemuaNode(perNode = 300) {
  const ids = (await safe(() => query('SELECT DISTINCT node_id FROM sensor_data'), [])).map((r) => r.node_id);
  const hasil = {};
  for (const id of ids) hasil[id] = await riwayatNode(id, perNode);
  return hasil;
}

/** Baris terakhir tiap node + curah hujan 1 jam terakhir (rain_1h_mm). */
export async function terbaruDenganHujan() {
  const latest = await latestPerNode();
  const hujan = await hujanSatuJam(Object.values(latest));
  return Object.fromEntries(
    Object.entries(latest).map(([id, r]) => [id, barisDashboard({ ...r, rain_1h_mm: hujan[r.node_id] ?? null })]),
  );
}

/**
 * Tabel "Data lengkap" di Dashboard Sensor (/data-teknis, khusus petugas).
 * Baris sensor_data TERBARU (semua kolom apa adanya) + kode/desa node + hasil AI (ai_predictions) per baris.
 * nodeId kosong = semua node. Batas baris 10-500.
 */
export async function dataSensorTerbaru({ limit = 100, nodeId = null } = {}) {
  const n = Math.min(500, Math.max(10, Number(limit) || 100));
  const pakaiNode = nodeId !== null && nodeId !== '' && Number.isFinite(Number(nodeId));
  const rows = await safe(
    () => query(
      `SELECT sd.*, sn.node_code, sn.node_name, sn.desa
         FROM sensor_data sd LEFT JOIN sensor_nodes sn ON sn.id = sd.node_id
        ${pakaiNode ? 'WHERE sd.node_id = ?' : ''}
        ORDER BY sd.id DESC LIMIT ?`,
      pakaiNode ? [Number(nodeId), n] : [n],
    ),
    [],
  );
  const pred = await predictionsFor(rows.map((r) => r.id));
  return rows.map((r) => ({ ...r, ai: pred[r.id] ?? null }));
}
