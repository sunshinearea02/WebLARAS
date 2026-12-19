/**
 * Data titik pantau terbaru untuk peta (dipanggil peta tiap 30 detik).
 *
 * Beda dengan /api/nodes-now di Laravel: di sini TIDAK menjalankan pengecekan peringatan
 * WhatsApp. Pengiriman WA tetap diurus Laravel/n8n, jadi membuka web Next.js tidak akan
 * memicu pesan ke warga.
 */
import { connection } from 'next/server';
import { nodesForMap } from '@/lib/sensor';

export async function GET() {
  await connection(); // selalu data terbaru, jangan dijadikan halaman statis
  const nodes = await nodesForMap();
  return Response.json({ nodes }, { headers: { 'Cache-Control': 'no-store' } });
}
