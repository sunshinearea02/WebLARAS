/**
 * Check-in Warga (pindahan resources/views/checkin.blade.php).
 *   Warga         : tampilan mengalir (ringkasan, cara check-in, posko, cari keluarga)
 *   Admin & kader : form check-in lalu tabel data warga per posko (bisa dihapus)
 */
import { Suspense } from 'react';
import { connection } from 'next/server';
import { LARAS } from '@/lib/laras';
import { sesiSaatIni } from '@/lib/sesi';
import { daftarPosko } from '@/lib/sensor';
import { semuaCheckin } from '@/lib/checkin';
import CheckinWarga from '@/components/checkin/CheckinWarga';
import CheckinPetugas from '@/components/checkin/CheckinPetugas';
import { FooterRingkas } from '@/components/Footer';

export const metadata = { title: 'Check-in Warga — LARAS' };

function Memuat() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-deep-500">
      <span className="w-9 h-9 rounded-full border-4 border-air-200 border-t-teal-500 animate-spin" aria-hidden="true" />
      <p className="text-[13.5px]">Memuat daftar warga…</p>
    </div>
  );
}

export default function Halaman() {
  return (
    <Suspense fallback={<Memuat />}>
      <Isi />
    </Suspense>
  );
}

async function Isi() {
  await connection();
  const [posko, checkins, sesi] = await Promise.all([daftarPosko(), semuaCheckin(), sesiSaatIni()]);
  return (
    <>
      {sesi
        ? <CheckinPetugas initial={checkins} posko={posko} jenisPosko={LARAS.jenisPosko} />
        : <CheckinWarga initial={checkins} posko={posko} jenisPosko={LARAS.jenisPosko} />}
      <FooterRingkas />
    </>
  );
}
