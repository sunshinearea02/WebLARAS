'use server';
/**
 * Kelola akun petugas (pindahan AuthController@register/approve/reject Laravel). Khusus admin.
 * - Setujui : pendaftar PENDING jadi ACTIVE (bisa login)
 * - Tolak   : akun PENDING dihapus (sama dengan Laravel)
 * - Buat    : admin langsung membuat akun kader/admin berstatus ACTIVE
 * Aturan isian & hash password ada di lib/akun.js.
 */
import { first, query } from '@/lib/db';
import { sesiSaatIni, PERAN_PETUGAS } from '@/lib/sesi';
import { sekarangWib } from '@/lib/waktu';
import { cekAkun, simpanAkun } from '@/lib/akun';

async function admin() {
  const s = await sesiSaatIni();
  return s?.peran === 'admin' ? s : null;
}

export async function daftarPendaftar() {
  return query("select id, name, email, phone, created_at from users where status = 'PENDING' order by created_at desc, id desc");
}

export async function setujui(id) {
  if (!(await admin())) return { ok: false, pesan: 'Hanya admin yang boleh menyetujui akun.' };
  const u = await first("select id, name from users where id = ? and status = 'PENDING'", [Number(id)]);
  if (!u) return { ok: false, pesan: 'Pendaftar tidak ditemukan atau sudah diproses.', pending: await daftarPendaftar() };
  await query("update users set status = 'ACTIVE', updated_at = ? where id = ?", [sekarangWib(), u.id]);
  return { ok: true, pesan: `Akun ${u.name} disetujui dan sekarang bisa login.`, pending: await daftarPendaftar() };
}

export async function tolak(id) {
  if (!(await admin())) return { ok: false, pesan: 'Hanya admin yang boleh menolak akun.' };
  const u = await first("select id, name from users where id = ? and status = 'PENDING'", [Number(id)]);
  if (!u) return { ok: false, pesan: 'Pendaftar tidak ditemukan atau sudah diproses.', pending: await daftarPendaftar() };
  await query("delete from users where id = ? and status = 'PENDING'", [u.id]);
  return { ok: true, pesan: `Pendaftaran ${u.name} ditolak.`, pending: await daftarPendaftar() };
}

export async function buatAkun(_prev, fd) {
  if (!(await admin())) return { galat: ['Hanya admin yang boleh membuat akun petugas.'] };
  const { isian, galat, password } = await cekAkun(fd);
  const role = String(fd.get('role') || 'kader');
  if (!PERAN_PETUGAS.includes(role)) galat.push('Peran harus Kader atau Admin.');
  if (galat.length) return { galat, isian: { ...isian, role } };
  await simpanAkun(isian, password, role, 'ACTIVE');
  return { ok: true, pesan: `Akun ${role} "${isian.name}" berhasil dibuat.`, kunci: Date.now() };
}
