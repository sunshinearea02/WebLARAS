'use server';
/**
 * Tambah / hapus nomor WA warga (pindahan VerifikasiController@storeWarga/destroyWarga). Admin & kader.
 * TIDAK mengirim WhatsApp. Tetapi nomor yang disimpan akan ikut menerima peringatan berikutnya.
 */
import { first, query } from '@/lib/db';
import { sesiSaatIni } from '@/lib/sesi';
import { sekarangWib } from '@/lib/waktu';
import { daftarKontak, uraiNomor } from '@/lib/kontakWarga';

const TOLAK = { ok: false, pesan: 'Sesi Anda sudah berakhir. Silakan masuk lagi sebagai petugas.' };

export async function tambahKontak(_prev, fd) {
  if (!(await sesiSaatIni())) return TOLAK;
  const desa = String(fd.get('desa') ?? '').trim().slice(0, 100) || null;
  const nama = String(fd.get('name') ?? '').trim();
  const raw = String(fd.get('phones') ?? '');
  if (nama.length > 100) return { ok: false, pesan: 'Nama maksimal 100 karakter.' };
  if (!raw.trim() || raw.length > 5000) return { ok: false, pesan: 'Isi nomor dulu (maksimal 5000 karakter).' };
  const nomor = uraiNomor(raw);
  if (!nomor.length) return { ok: false, pesan: 'Nomor tidak valid. Contoh: 081234567890 atau 1203630xxxx@g.us' };

  const kini = sekarangWib();
  for (const p of nomor) {
    const ada = await first(desa === null
      ? 'select id from warga_contacts where desa is null and phone = ?'
      : 'select id from warga_contacts where desa = ? and phone = ?', desa === null ? [p] : [desa, p]);
    const n = nomor.length === 1 ? nama || null : null;
    if (ada) await query('update warga_contacts set name = ?, active = ?, updated_at = ? where id = ?', [n, true, kini, ada.id]);
    else await query('insert into warga_contacts (desa, name, phone, active, created_at, updated_at) values (?, ?, ?, ?, ?, ?)', [desa, n, p, true, kini, kini]);
  }
  return { ok: true, pesan: `${nomor.length} nomor ditambahkan untuk ${desa ? `Desa ${desa}` : 'semua desa'}.`, kontak: await daftarKontak(), kunci: Date.now() };
}

export async function hapusKontak(id) {
  if (!(await sesiSaatIni())) return TOLAK;
  const k = await first('select id, phone from warga_contacts where id = ?', [Number(id)]);
  if (!k) return { ok: false, pesan: 'Nomor tidak ditemukan.', kontak: await daftarKontak() };
  await query('delete from warga_contacts where id = ?', [k.id]);
  return { ok: true, pesan: `Nomor ${k.phone} dihapus.`, kontak: await daftarKontak() };
}
