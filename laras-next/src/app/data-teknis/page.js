/**
 * Dashboard Sensor (khusus admin & kader). Pindahan DashboardController@teknis + data-teknis.blade.php.
 * Isinya: ringkasan titik, prediksi, grafik riwayat, dan tabel data lengkap (dulu /data-sensor).
 * Belum login -> diarahkan ke /login lalu kembali ke sini.
 */
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import DashboardSensor from '@/components/dashboard/DashboardSensor';
import { LARAS } from '@/lib/laras';
import { nodesForMap, riwayatSemuaNode, terbaruDenganHujan } from '@/lib/sensor';
import { sesiSaatIni } from '@/lib/sesi';

export const metadata = { title: 'Dashboard Sensor — LARAS', robots: { index: false } };

async function Isi() {
  await connection(); // selalu dibaca saat diminta (sesi + data terbaru)
  if (!(await sesiSaatIni())) redirect('/login?kembali=/data-teknis');
  const [nodes, latest, logs] = await Promise.all([nodesForMap(), terbaruDenganHujan(), riwayatSemuaNode()]);
  return <DashboardSensor nodesAwal={nodes} latestAwal={latest} logsAwal={logs} desaUtama={LARAS.desa} urlPeta="/peta-evakuasi" />;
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
