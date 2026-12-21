/**
 * Data Sensor realtime (khusus admin & kader): tabel lengkap sensor_data + hasil AI,
 * diperbarui otomatis tiap 3 detik. Belum login -> diarahkan ke /login lalu kembali ke sini.
 */
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import DataSensorLive from '@/components/dashboard/DataSensorLive';
import { query, safe } from '@/lib/db';
import { dataSensorTerbaru } from '@/lib/sensor';
import { sesiSaatIni } from '@/lib/sesi';

export const metadata = { title: 'Data Sensor Realtime — LARAS', robots: { index: false } };

async function Isi() {
  await connection(); // selalu dibaca saat diminta (sesi + data terbaru)
  if (!(await sesiSaatIni())) redirect('/login?kembali=/data-sensor');
  const [nodes, rows] = await Promise.all([
    safe(() => query('SELECT id, node_code, node_name, desa FROM sensor_nodes ORDER BY node_code'), []),
    dataSensorTerbaru({ limit: 100 }),
  ]);
  return <DataSensorLive nodes={nodes} rowsAwal={rows} />;
}

export default function Halaman() {
  return (
    <Suspense fallback={(
      <div className="layar bg-cream-50 flex items-center justify-center">
        <p className="flex items-center gap-2 text-[15px] text-deep-500">
          <span className="material-symbols-outlined animate-spin" aria-hidden="true">progress_activity</span>Memuat data sensor…
        </p>
      </div>
    )}>
      <Isi />
    </Suspense>
  );
}
