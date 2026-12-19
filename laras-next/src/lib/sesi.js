/**
 * Sesi login petugas (admin / kader).
 * Isi sesi disimpan di cookie httpOnly yang ditandatangani HMAC-SHA256 dengan SESSION_SECRET,
 * jadi tidak bisa diubah dari browser. Tiap kali dibaca, akun dicek lagi ke tabel `users`
 * (masih ada, masih ACTIVE, masih admin/kader) supaya akun yang dinonaktifkan langsung keluar.
 */
import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { first, safe } from '@/lib/db';

export const COOKIE_SESI = 'laras_sesi';
export const PERAN_PETUGAS = ['admin', 'kader'];
const JAM = 3600;
export const UMUR_SESI = 8 * JAM;           // tanpa "Ingat saya": 8 jam
export const UMUR_INGAT = 30 * 24 * JAM;    // dengan "Ingat saya": 30 hari

function rahasia() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error('SESSION_SECRET belum diisi (minimal 32 karakter).');
  return s;
}
const b64 = (buf) => Buffer.from(buf).toString('base64url');
const tanda = (isi) => createHmac('sha256', rahasia()).update(isi).digest();

export function buatToken(data) {
  const isi = b64(JSON.stringify(data));
  return `${isi}.${b64(tanda(isi))}`;
}

export function bacaToken(token) {
  if (!token || typeof token !== 'string') return null;
  const [isi, sig] = token.split('.');
  if (!isi || !sig) return null;
  const a = Buffer.from(sig, 'base64url');
  const b = tanda(isi);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(isi, 'base64url').toString('utf8'));
    if (!data.exp || Date.now() / 1000 > data.exp) return null;
    return data;
  } catch { return null; }
}

/** Petugas yang sedang login, atau null. */
export async function sesiSaatIni() {
  const data = bacaToken((await cookies()).get(COOKIE_SESI)?.value);
  if (!data?.uid) return null;
  const u = await safe(() => first('select id, name, email, role, status from users where id = ?', [data.uid]), null);
  if (!u || u.status !== 'ACTIVE' || !PERAN_PETUGAS.includes(u.role)) return null;
  return { id: Number(u.id), nama: u.name, email: u.email, peran: u.role };
}
