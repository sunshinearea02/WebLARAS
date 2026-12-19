/** Daftar check-in warga terbaru (dipanggil halaman Check-in tiap 30 detik). Hanya baca. */
import { connection } from 'next/server';
import { semuaCheckin } from '@/lib/checkin';

export async function GET() {
  await connection();
  return Response.json({ checkins: await semuaCheckin() }, { headers: { 'Cache-Control': 'no-store' } });
}
