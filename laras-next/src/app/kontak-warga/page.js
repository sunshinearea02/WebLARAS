/**
 * Nomor WA warga penerima peringatan (pindahan bagian "Nomor WA warga" di verifikasi.blade.php). Admin & kader.
 * Verifikasi peringatan sendiri tetap lewat WhatsApp; halaman ini hanya mengelola daftar penerimanya.
 */
import { Suspense } from 'react';
import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import { sesiSaatIni } from '@/lib/sesi';
import { safe } from '@/lib/db';
import { daftarKontak, daftarDesa } from '@/lib/kontakWarga';
import KontakWarga from '@/components/kontak/KontakWarga';

export const metadata = { title: 'Nomor WA Warga — LARAS', robots: { index: false } };

export default function Halaman() {
  return (
    <Suspense fallback={<p className="min-h-[60vh] flex items-center justify-center text-[13.5px] text-deep-500">Memuat…</p>}>
      <Isi />
    </Suspense>
  );
}

async function Isi() {
  await connection();
  if (!(await sesiSaatIni())) redirect('/login?kembali=/kontak-warga');
  const [kontak, desa] = await Promise.all([safe(() => daftarKontak(), null), safe(() => daftarDesa(), [])]);
  return <KontakWarga kontakAwal={kontak ? JSON.parse(JSON.stringify(kontak)) : null} desaList={desa} />;
}
