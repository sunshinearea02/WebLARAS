/**
 * Data terbaru semua titik untuk Dashboard Sensor (dipanggil tiap 10 detik). Khusus petugas.
 * Sama seperti /api/nodes-now di Next.js: TIDAK memicu pengecekan / pengiriman WhatsApp.
 */
import { nodesForMap, terbaruDenganHujan } from '@/lib/sensor';
import { sesiSaatIni } from '@/lib/sesi';

export async function GET() {
  if (!(await sesiSaatIni())) return Response.json({ error: 'Perlu login petugas.' }, { status: 401 });
  const [nodes, latest] = await Promise.all([nodesForMap(), terbaruDenganHujan()]);
  return Response.json({ nodes, latest }, { headers: { 'Cache-Control': 'no-store' } });
}
