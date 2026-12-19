/** Riwayat 1000 baris terbaru satu titik (status, prakiraan, keyakinan model). Khusus petugas. */
import { riwayatNode } from '@/lib/sensor';
import { sesiSaatIni } from '@/lib/sesi';

export async function GET(request) {
  if (!(await sesiSaatIni())) return Response.json({ error: 'Perlu login petugas.' }, { status: 401 });
  const id = Number(new URL(request.url).searchParams.get('node_id'));
  if (!Number.isInteger(id) || id <= 0) return Response.json({ error: 'node_id tidak valid.' }, { status: 422 });
  return Response.json({ rows: await riwayatNode(id, 1000) }, { headers: { 'Cache-Control': 'no-store' } });
}
