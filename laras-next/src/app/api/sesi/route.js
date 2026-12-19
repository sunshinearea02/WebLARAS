import { sesiSaatIni } from '@/lib/sesi';

/** Dipakai navbar untuk tahu apakah petugas sedang login (tanpa membuka isi cookie di browser). */
export async function GET() {
  const p = await sesiSaatIni();
  return Response.json({ petugas: p ? { nama: p.nama, peran: p.peran } : null }, { headers: { 'Cache-Control': 'no-store' } });
}
