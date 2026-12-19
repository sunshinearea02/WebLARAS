'use server';
/**
 * Login & logout petugas. Aturannya sama dengan AuthController Laravel:
 * - email + password dicocokkan ke tabel users (hash bcrypt "$2y$" dari Laravel),
 * - hanya akun admin/kader berstatus ACTIVE yang boleh masuk,
 * - maksimal 10 percobaan per menit per alamat IP (Laravel: throttle:10,1).
 */
import bcrypt from 'bcryptjs';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { first, safe } from '@/lib/db';
import { buatToken, COOKIE_SESI, PERAN_PETUGAS, UMUR_INGAT, UMUR_SESI } from '@/lib/sesi';

const BATAS = 10, JENDELA_MS = 60_000;
const percobaan = new Map(); // ip -> [waktu...]
// hash palsu: tetap menjalankan bcrypt walau email tidak ada, supaya waktu jawabnya sama
let hashPalsu;
const HASH_PALSU = () => (hashPalsu ??= bcrypt.hashSync(String(Math.random()), 12));

function bolehCoba(ip) {
  const kini = Date.now();
  const daftar = (percobaan.get(ip) || []).filter((t) => kini - t < JENDELA_MS);
  daftar.push(kini);
  percobaan.set(ip, daftar);
  return daftar.length <= BATAS;
}

/** Hanya izinkan tujuan di situs ini sendiri (cegah open redirect). */
function tujuanAman(t) {
  return typeof t === 'string' && t.startsWith('/') && !t.startsWith('//') && !t.startsWith('/\\') ? t : '/';
}

export async function masuk(_prev, formData) {
  const email = String(formData.get('email') || '').trim();
  const password = String(formData.get('password') || '');
  const ingat = formData.get('ingat') === '1';
  const kembali = { email };

  if (!email || !password) return { ...kembali, galat: 'Email dan password wajib diisi.' };

  const h = await headers();
  const ip = (h.get('x-forwarded-for') || '').split(',')[0].trim() || h.get('x-real-ip') || 'lokal';
  if (!bolehCoba(ip)) return { ...kembali, galat: 'Terlalu banyak percobaan. Tunggu 1 menit lalu coba lagi.' };

  const u = await safe(() => first('select id, name, password, role, status from users where lower(email) = lower(?)', [email]), undefined);
  if (u === undefined) return { ...kembali, galat: 'Server sedang bermasalah. Coba lagi sebentar lagi.' };

  // Laravel menyimpan "$2y$", bcryptjs memakai "$2a$" / "$2b$": isinya sama.
  const hash = u?.password ? String(u.password).replace(/^\$2y\$/, '$2a$') : HASH_PALSU();
  const cocok = await bcrypt.compare(password, hash);
  if (!u || !cocok) return { ...kembali, galat: 'Email atau password yang Anda masukkan salah.' };

  if (!PERAN_PETUGAS.includes(u.role) || u.status !== 'ACTIVE') {
    const galat = u.status === 'PENDING' ? 'Akun Anda masih menunggu persetujuan Admin.'
      : u.status !== 'ACTIVE' ? 'Akun Anda sedang nonaktif. Hubungi Admin.'
      : 'Akun ini tidak memiliki akses petugas (Admin / Kader).';
    return { ...kembali, galat };
  }

  const umur = ingat ? UMUR_INGAT : UMUR_SESI;
  const kini = Math.floor(Date.now() / 1000);
  (await cookies()).set(COOKIE_SESI, buatToken({ uid: Number(u.id), iat: kini, exp: kini + umur }), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    ...(ingat ? { maxAge: umur } : {}),
  });

  redirect(tujuanAman(String(formData.get('kembali') || '/')));
}

export async function keluar() {
  (await cookies()).delete(COOKIE_SESI);
  redirect('/');
}
