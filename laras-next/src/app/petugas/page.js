/**
 * Kelola petugas (pindahan auth/register.blade.php Laravel), khusus admin:
 *   1. Menunggu persetujuan : pendaftar dari /daftar (status PENDING), tombol Setujui / Tolak
 *   2. Buat akun petugas    : akun buatan admin langsung aktif
 */
import { Suspense } from 'react';
import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import { sesiSaatIni } from '@/lib/sesi';
import { safe } from '@/lib/db';
import { daftarPendaftar } from './actions';
import KelolaPetugas from '@/components/petugas/KelolaPetugas';

export const metadata = { title: 'Kelola Petugas — LARAS' };

export default function Halaman() {
  return (
    <Suspense fallback={<p className="min-h-[60vh] flex items-center justify-center text-[13.5px] text-deep-500">Memuat…</p>}>
      <Isi />
    </Suspense>
  );
}

async function Isi() {
  await connection();
  const sesi = await sesiSaatIni();
  if (!sesi) redirect('/login?kembali=/petugas');
  if (sesi.peran !== 'admin') {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center">
        <h1 className="text-[1.3rem] font-bold text-deep-900">Khusus Admin</h1>
        <p className="mt-1 text-[13.5px] text-deep-600">Halaman ini hanya untuk admin. Hubungi admin bila perlu akun baru.</p>
      </div>
    );
  }
  const pending = await safe(() => daftarPendaftar(), []);
  return <KelolaPetugas pendingAwal={JSON.parse(JSON.stringify(pending))} namaAdmin={sesi.nama} />;
}
