'use server';
/** Catat & hapus check-in warga di posko (khusus admin & kader), pindahan EvacuationMapController@storeCheckin/destroyCheckin. */
import { query, first } from '@/lib/db';
import { sesiSaatIni } from '@/lib/sesi';
import { daftarPosko } from '@/lib/sensor';
import { KONDISI, semuaCheckin } from '@/lib/checkin';
import { sekarangWib } from '@/lib/waktu';

const TOLAK = { ok: false, pesan: 'Sesi Anda sudah berakhir. Silakan masuk lagi sebagai petugas.' };

/** Mengembalikan { ok, pesan, galat?, checkins? } untuk ditampilkan di form. */
export async function simpanCheckin(_prev, formData) {
  if (!(await sesiSaatIni())) return TOLAK;
  const ambil = (k) => String(formData.get(k) ?? '').trim();
  const poskoId = ambil('posko_id');
  const nama = ambil('nama_lengkap');
  const asal = ambil('asal');
  const usiaTeks = ambil('usia');
  const kondisi = ambil('kondisi');

  const posko = (await daftarPosko()).find((p) => String(p.id) === poskoId);
  const galat = [];
  if (!posko) galat.push('Pilih posko evakuasi yang terdaftar.');
  if (!nama) galat.push('Nama lengkap wajib diisi.');
  else if (nama.length > 255) galat.push('Nama lengkap paling banyak 255 karakter.');
  if (!asal) galat.push('Asal / RT / RW wajib diisi.');
  else if (asal.length > 255) galat.push('Asal paling banyak 255 karakter.');
  const usia = /^\d+$/.test(usiaTeks) ? Number(usiaTeks) : NaN;
  if (!(usia >= 0 && usia <= 120)) galat.push('Usia harus angka 0 sampai 120.');
  if (!KONDISI.includes(kondisi)) galat.push('Pilih kondisi warga.');
  if (galat.length) return { ok: false, galat };

  const waktu = sekarangWib();
  // Lokasi posko diambil dari server, bukan dari isian browser (sama dengan Laravel)
  await query(
    `INSERT INTO evacuation_checkins (posko_id, lokasi_posko, nama_lengkap, asal, usia, kondisi, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [String(posko.id), posko.lokasi || '-', nama, asal, usia, kondisi, waktu, waktu],
  );
  return { ok: true, pesan: `${nama} berhasil di-checkin di ${posko.nama}.`, checkins: await semuaCheckin(), kunci: Date.now() };
}

export async function hapusCheckin(id) {
  if (!(await sesiSaatIni())) return TOLAK;
  const n = Number(id);
  const ada = Number.isInteger(n) && n > 0 ? await first('SELECT id FROM evacuation_checkins WHERE id = ?', [n]) : null;
  if (!ada) return { ok: false, pesan: 'Data check-in tidak ditemukan (mungkin sudah dihapus).', checkins: await semuaCheckin() };
  await query('DELETE FROM evacuation_checkins WHERE id = ?', [n]);
  return { ok: true, pesan: 'Data check-in berhasil dihapus.', checkins: await semuaCheckin() };
}
