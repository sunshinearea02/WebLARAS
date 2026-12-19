/** Foto satu laporan hambatan jalan (dipisah dari daftar supaya peta tetap ringan). */
import { connection } from 'next/server';
import { fotoLaporan } from '@/lib/laporan';

export async function GET(_req, { params }) {
  await connection();
  const { id } = await params;
  if (!/^\d+$/.test(id)) return new Response('Tidak ditemukan', { status: 404 });
  const f = await fotoLaporan(Number(id));
  if (!f) return new Response('Tidak ditemukan', { status: 404 });
  return new Response(f.data, { headers: { 'Content-Type': f.tipe, 'Cache-Control': 'public, max-age=86400, immutable' } });
}
