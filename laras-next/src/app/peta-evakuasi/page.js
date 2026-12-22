/**
 * Pemantauan & Evakuasi (pindahan resources/views/peta-evakuasi.blade.php).
 * Data diambil di server tiap kunjungan, lalu peta memperbarui status sendiri tiap 30 detik.
 * Admin & kader yang login juga melihat angka sensor per titik dan bagian "Kelola titik pantau & posko".
 */
import { Suspense } from 'react';
import { connection } from 'next/server';
import { LARAS } from '@/lib/laras';
import { nodesForMap, daftarPosko } from '@/lib/sensor';
import { untukPeta } from '@/lib/laporan';
import { sesiSaatIni } from '@/lib/sesi';
import PetaEvakuasi from '@/components/peta/PetaEvakuasi';
import { FooterRingkas } from '@/components/Footer';

export const metadata = { title: 'Pemantauan & Evakuasi — LARAS' };

function Memuat() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-deep-500">
      <span className="w-9 h-9 rounded-full border-4 border-air-200 border-t-teal-500 animate-spin" aria-hidden="true" />
      <p className="text-[13.5px]">Memuat peta dan data sensor…</p>
    </div>
  );
}

export default function Halaman() {
  return (
    <Suspense fallback={<Memuat />}>
      <IsiPeta />
    </Suspense>
  );
}

async function IsiPeta() {
  await connection();
  const [nodes, posko, laporan, sesi] = await Promise.all([nodesForMap(), daftarPosko(), untukPeta(), sesiSaatIni()]);

  return (
    <div id="halaman-peta">
      <PetaEvakuasi
        initialNodes={nodes}
        posko={posko}
        initialHazards={laporan}
        jenisPosko={LARAS.jenisPosko}
        stasiun={LARAS.stasiun}
        center={LARAS.center}
        zoom={LARAS.zoom}
        urlCheckin="/check-in"
        petugas={sesi ? { urlLanskap: '/lanskap', urlLanskapIsi: '/lanskap/isi' } : null}
      />
      <FooterRingkas />
    </div>
  );
}
