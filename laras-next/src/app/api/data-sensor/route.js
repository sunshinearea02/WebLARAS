/**
 * Baris sensor_data terbaru untuk halaman Data Sensor realtime (dipanggil tiap 3 detik). Khusus petugas.
 * Hanya MEMBACA Supabase: tidak memicu pengecekan atau pengiriman WhatsApp.
 *   ?limit=100   jumlah baris (10-500)
 *   ?node=<id>   satu node saja (kosong = semua)
 */
import { dataSensorTerbaru } from '@/lib/sensor';
import { sesiSaatIni } from '@/lib/sesi';

export async function GET(request) {
  if (!(await sesiSaatIni())) return Response.json({ error: 'Perlu login petugas.' }, { status: 401 });
  const p = new URL(request.url).searchParams;
  const rows = await dataSensorTerbaru({ limit: p.get('limit'), nodeId: p.get('node') });
  return Response.json({ rows, server_ms: Date.now() }, { headers: { 'Cache-Control': 'no-store' } });
}
