'use server';
/** Simpan, ubah, dan hapus data lanskap (khusus admin & kader), pindahan LandscapeController. */
import { redirect } from 'next/navigation';
import { query, first } from '@/lib/db';
import { sesiSaatIni } from '@/lib/sesi';
import { OPSI } from '@/lib/lanskapPanduan';
import { sekarangWib } from '@/lib/waktu';

async function wajibPetugas() {
  const sesi = await sesiSaatIni();
  if (!sesi) redirect('/login?kembali=/lanskap');
  return sesi;
}

/** Form isi / edit. Mengembalikan { galat: [...] } bila isian tidak valid. */
export async function simpanLanskap(_prev, formData) {
  const sesi = await wajibPetugas();
  const ambil = (k) => String(formData.get(k) ?? '').trim();
  const galat = [];

  const idEdit = ambil('id') ? Number(ambil('id')) : null;
  const nodeId = Number(ambil('node_id'));
  const lokasi = ambil('location_name');
  const catatan = ambil('field_notes');
  const potong = ambil('artificial_slope_cutting');

  const node = Number.isInteger(nodeId) && nodeId > 0 ? await first('SELECT id, node_code FROM sensor_nodes WHERE id = ?', [nodeId]) : null;
  if (!node) galat.push('Pilih node sensor yang terdaftar.');
  if (!lokasi) galat.push('Nama / ID lokasi wajib diisi.');
  else if (lokasi.length > 255) galat.push('Nama / ID lokasi paling banyak 255 karakter.');
  if (catatan.length > 5000) galat.push('Catatan lapangan paling banyak 5000 karakter.');
  if (potong && !['ada', 'tidak_ada'].includes(potong)) galat.push('Pilihan pemotongan lereng tidak valid.');

  const pilihan = {};
  for (const [kolom, opsi] of Object.entries(OPSI)) {
    const v = ambil(kolom);
    if (v && !opsi.includes(v)) galat.push(`Pilihan "${v}" tidak valid.`);
    pilihan[kolom] = v || null;
  }
  if (galat.length) return { galat };

  const data = {
    node_id: node.id,
    user_id: sesi.id, // pengisi / petugas terakhir yang mengubah
    location_name: lokasi,
    field_notes: catatan || null,
    ...pilihan,
    artificial_slope_cutting: potong === 'ada' ? true : potong === 'tidak_ada' ? false : null,
    // Pipeline AI di Raspberry Pi mencocokkan survei dengan node lewat sensor_log_id (kode node)
    sensor_log_id: node.node_code,
    updated_at: sekarangWib(),
  };
  const kol = Object.keys(data);

  if (idEdit) {
    const ada = await first('SELECT id FROM landscape_assessments WHERE id = ?', [idEdit]);
    if (!ada) return { galat: ['Data lanskap yang diedit tidak ditemukan.'] };
    await query(`UPDATE landscape_assessments SET ${kol.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`, [...Object.values(data), idEdit]);
    redirect(`/lanskap?node=${node.id}&pesan=diubah`);
  }
  data.created_at = data.updated_at;
  const k2 = Object.keys(data);
  await query(`INSERT INTO landscape_assessments (${k2.join(', ')}) VALUES (${k2.map(() => '?').join(', ')})`, Object.values(data));
  redirect(`/lanskap?node=${node.id}&pesan=ditambah`);
}

export async function hapusLanskap(formData) {
  await wajibPetugas();
  const id = Number(formData.get('id'));
  if (Number.isInteger(id) && id > 0) await query('DELETE FROM landscape_assessments WHERE id = ?', [id]);
  redirect('/lanskap?pesan=dihapus');
}
