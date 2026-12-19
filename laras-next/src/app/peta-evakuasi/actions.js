'use server';
/**
 * Kelola titik pantau (node) & posko dari halaman Pemantauan, khusus admin & kader.
 * Pindahan SensorNodeController@store/update dan PoskoController@store/destroy.
 * Tidak ada yang mengirim WhatsApp.
 */
import { query, first } from '@/lib/db';
import { sesiSaatIni } from '@/lib/sesi';
import { daftarPosko, nodesForMap } from '@/lib/sensor';
import { sekarangWib } from '@/lib/waktu';
import { untukPeta } from '@/lib/laporan';

const TOLAK = { ok: false, pesan: 'Sesi Anda sudah berakhir. Silakan masuk lagi sebagai petugas.' };
const teks = (fd, k) => String(fd.get(k) ?? '').trim();

/** Angka koordinat; null bila kosong / bukan angka / di luar batas. */
function koordinat(v, batas) {
  if (v === '' || !/^-?\d+(\.\d+)?$/.test(v)) return null;
  const n = Number(v);
  return n >= -batas && n <= batas ? n : null;
}

/** Tambah (tanpa id) atau ubah (dengan id) node. */
export async function simpanNode(_prev, fd) {
  const sesi = await sesiSaatIni();
  if (!sesi) return TOLAK;
  const id = /^\d+$/.test(teks(fd, 'id')) ? Number(teks(fd, 'id')) : null;
  const kode = teks(fd, 'node_code'), nama = teks(fd, 'node_name'), desa = teks(fd, 'desa'), catatan = teks(fd, 'notes');
  const lat = koordinat(teks(fd, 'latitude'), 90), lng = koordinat(teks(fd, 'longitude'), 180);

  const galat = [];
  if (!kode) galat.push('Kode node wajib diisi.');
  else if (kode.length > 50) galat.push('Kode node paling banyak 50 karakter.');
  if (nama.length > 100) galat.push('Nama titik paling banyak 100 karakter.');
  if (desa.length > 100) galat.push('Nama desa paling banyak 100 karakter.');
  if (lat === null) galat.push('Latitude harus di antara -90 dan 90.');
  if (lng === null) galat.push('Longitude harus di antara -180 dan 180.');
  if (catatan.length > 500) galat.push('Keterangan paling banyak 500 karakter.');
  if (kode && !galat.length) {
    const kembar = await first('SELECT id FROM sensor_nodes WHERE node_code = ? AND id <> ?', [kode, id ?? 0]);
    if (kembar) galat.push('Kode node sudah dipakai.');
  }
  if (galat.length) return { ok: false, galat };

  const waktu = sekarangWib();
  if (id) {
    const lama = await first('SELECT id FROM sensor_nodes WHERE id = ?', [id]);
    if (!lama) return { ok: false, pesan: 'Node tidak ditemukan.' };
    await query('UPDATE sensor_nodes SET node_code = ?, node_name = ?, desa = ?, latitude = ?, longitude = ?, notes = ?, updated_at = ? WHERE id = ?',
      [kode, nama || kode, desa || null, lat, lng, catatan || null, waktu, id]);
  } else {
    await query(`INSERT INTO sensor_nodes (node_code, node_name, desa, latitude, longitude, notes, status, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)`, [kode, nama || kode, desa || null, lat, lng, catatan || null, waktu, waktu]);
  }
  return { ok: true, pesan: id ? `Lokasi ${kode} berhasil diperbarui.` : `Node ${kode} berhasil ditambahkan.`, nodes: await nodesForMap(), kunci: Date.now() };
}

export async function simpanPosko(_prev, fd) {
  const sesi = await sesiSaatIni();
  if (!sesi) return TOLAK;
  const nama = teks(fd, 'nama'), alamat = teks(fd, 'alamat'), jenis = teks(fd, 'jenis'), ket = teks(fd, 'keterangan');
  const lat = koordinat(teks(fd, 'latitude'), 90), lng = koordinat(teks(fd, 'longitude'), 180);
  const galat = [];
  if (!nama) galat.push('Nama posko wajib diisi.');
  else if (nama.length > 150) galat.push('Nama posko paling banyak 150 karakter.');
  if (alamat.length > 255) galat.push('Alamat paling banyak 255 karakter.');
  if (!['evakuasi', 'utama'].includes(jenis)) galat.push('Pilih jenis posko.');
  if (lat === null) galat.push('Latitude harus di antara -90 dan 90.');
  if (lng === null) galat.push('Longitude harus di antara -180 dan 180.');
  if (ket.length > 1000) galat.push('Keterangan paling banyak 1000 karakter.');
  if (galat.length) return { ok: false, galat };

  const waktu = sekarangWib();
  await query(`INSERT INTO poskos (nama, alamat, latitude, longitude, jenis, keterangan, aktif, created_by, created_at, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [nama, alamat || null, lat, lng, jenis, ket || null, true, sesi.id, waktu, waktu]);
  return { ok: true, pesan: 'Posko berhasil ditambahkan.', posko: await daftarPosko(), kunci: Date.now() };
}

/** Posko tidak dihapus, hanya dinonaktifkan (sama dengan Laravel), jadi data check-in tetap aman. */
export async function nonaktifkanPosko(id) {
  if (!(await sesiSaatIni())) return TOLAK;
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) return { ok: false, pesan: 'Posko ini dari pengaturan bawaan dan tidak bisa dinonaktifkan dari web.' };
  await query('UPDATE poskos SET aktif = ?, updated_at = ? WHERE id = ?', [false, sekarangWib(), n]);
  return { ok: true, pesan: 'Posko berhasil dinonaktifkan.', posko: await daftarPosko() };
}

/** Laporan hambatan jalan (pindahan HazardReportController@verify/destroy). Mengembalikan daftar laporan terbaru. */
export async function verifikasiLaporan(id) {
  const sesi = await sesiSaatIni();
  if (!sesi) return TOLAK;
  const r = await first('select id from hazard_reports where id = ?', [Number(id)]);
  if (!r) return { ok: false, pesan: 'Laporan tidak ditemukan.', hazards: await untukPeta() };
  await query("update hazard_reports set status = 'terverifikasi', verified_by = ?, verified_at = ?, updated_at = ? where id = ?",
    [sesi.id, sekarangWib(), sekarangWib(), r.id]);
  return { ok: true, pesan: 'Laporan diverifikasi.', hazards: await untukPeta() };
}

export async function hapusLaporan(id) {
  const sesi = await sesiSaatIni();
  if (!sesi) return TOLAK;
  await query('delete from hazard_reports where id = ?', [Number(id)]);
  return { ok: true, pesan: 'Laporan dihapus dari peta.', hazards: await untukPeta() };
}
