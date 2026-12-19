'use server';
/**
 * Pendaftaran mandiri calon kader (pindahan AuthController@signup Laravel).
 * Akun selalu berperan kader dengan status PENDING sampai disetujui admin di /petugas.
 * Maksimal 5 pendaftaran per menit per alamat IP (Laravel: throttle:5,1).
 */
import { headers } from 'next/headers';
import { cekAkun, simpanAkun } from '@/lib/akun';

const BATAS = 5, JENDELA_MS = 60_000;
const percobaan = new Map();

export async function daftar(_prev, fd) {
  const h = await headers();
  const ip = (h.get('x-forwarded-for') || '').split(',')[0].trim() || h.get('x-real-ip') || 'lokal';
  const kini = Date.now();
  const list = (percobaan.get(ip) || []).filter((t) => kini - t < JENDELA_MS);
  list.push(kini);
  percobaan.set(ip, list);
  if (list.length > BATAS) return { galat: ['Terlalu banyak percobaan. Tunggu 1 menit lalu coba lagi.'] };

  const { isian, galat, password } = await cekAkun(fd);
  if (galat.length) return { galat, isian };
  await simpanAkun(isian, password, 'kader', 'PENDING');
  return { ok: true, nama: isian.name };
}
