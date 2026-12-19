/**
 * Data lanskap & kondisi lapangan per node (tabel landscape_assessments), pindahan LandscapeController.
 * Dipakai di server saja.
 */
import 'server-only';
import { query, first, safe } from '@/lib/db';

/** Label kolom di tabel daftar (urutan sama dengan Laravel). */
export const KOLOM = [
  ['dominant_vegetation', 'Vegetasi'],
  ['slope_classification', 'Kemiringan'],
  ['drainage_condition', 'Drainase'],
  ['soil_cracking', 'Keretakan'],
  ['soil_type', 'Jenis tanah'],
  ['landslide_history', 'Riwayat longsor'],
  ['artificial_slope_cutting', 'Potongan lereng'],
  ['geosynthetic_reinforcement', 'Geosintetik'],
];

/** "NODE-01 — Lereng Utara" (sama dengan SensorNode::label). */
export const labelNode = (n) => [n.node_code, n.node_name].filter(Boolean).join(' — ');

export async function semuaNode() {
  return safe(() => query('SELECT id, node_code, node_name, desa FROM sensor_nodes ORDER BY node_code'), []);
}

/** Daftar data lanskap, terbaru dulu. Saring per node atau per desa (bila node tidak dipilih). */
export async function daftarLanskap({ nodeId = null, desa = null } = {}) {
  const where = [], val = [];
  if (nodeId) { where.push('l.node_id = ?'); val.push(nodeId); }
  else if (desa) { where.push('n.desa = ?'); val.push(desa); }
  return safe(() => query(
    `SELECT l.*, n.node_code, n.node_name, n.desa, u.name AS user_name
       FROM landscape_assessments l
       LEFT JOIN sensor_nodes n ON n.id = l.node_id
       LEFT JOIN users u ON u.id = l.user_id
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      ORDER BY l.updated_at DESC, l.id DESC`, val), []);
}

export async function ambilLanskap(id) {
  return safe(() => first('SELECT * FROM landscape_assessments WHERE id = ?', [id]), null);
}

/** Nilai boolean dari Postgres (true/false) atau SQLite (1/0). */
export const keBool = (v) => (v === null || v === undefined ? null : v === true || v === 1 || v === '1' || v === 't');
