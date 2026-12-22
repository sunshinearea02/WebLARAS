/**
 * Data Lanskap & Kondisi Lapangan (pindahan resources/views/lanskap.blade.php).
 * Bisa dilihat semua orang; tombol isi, edit, dan hapus hanya untuk admin & kader.
 *   ?desa=Kemiri  menyaring per desa      ?node=ID  menyaring satu node
 */
import { Suspense } from 'react';
import Link from 'next/link';
import { connection } from 'next/server';
import { LARAS } from '@/lib/laras';
import { sesiSaatIni } from '@/lib/sesi';
import { KOLOM, daftarLanskap, semuaNode, labelNode, keBool } from '@/lib/lanskap';
import { PilihNode, TombolHapus } from '@/components/lanskap/Kecil';

export const metadata = { title: 'Data Lanskap — LARAS' };

const PESAN = {
  ditambah: 'Data lanskap berhasil ditambahkan!',
  diubah: 'Data lanskap berhasil diperbarui!',
  dihapus: 'Data lanskap berhasil dihapus!',
};

function Memuat() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-deep-500">
      <span className="w-9 h-9 rounded-full border-4 border-air-200 border-t-teal-500 animate-spin" aria-hidden="true" />
      <p className="text-[13.5px]">Memuat data lanskap…</p>
    </div>
  );
}

export default function Halaman({ searchParams }) {
  return (
    <Suspense fallback={<Memuat />}>
      <Isi searchParams={searchParams} />
    </Suspense>
  );
}

/** "2026-12-20 10:05:00" -> "20/12/2026 10:05" */
const tgl = (t) => {
  const m = String(t || '').match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]} ${m[4]}:${m[5]}` : '-';
};

const nilai = (e, k) => {
  if (k === 'artificial_slope_cutting') {
    const b = keBool(e[k]);
    return b === null ? '-' : b ? 'Ada' : 'Tidak ada';
  }
  return e[k] || '-';
};

async function Isi({ searchParams }) {
  await connection();
  const sp = await searchParams;
  const nodeId = /^\d+$/.test(sp?.node ?? '') ? Number(sp.node) : null;
  const [sesi, semua] = await Promise.all([sesiSaatIni(), semuaNode()]);
  const pilihan = nodeId ? semua.find((n) => Number(n.id) === nodeId) ?? null : null;
  const desa = (typeof sp?.desa === 'string' && sp.desa) || pilihan?.desa || null;
  const entries = await daftarLanskap({ nodeId, desa });

  const desaList = [...new Set(semua.map((n) => (n.desa || '').trim()).filter(Boolean))].sort();
  const nodes = (desa ? semua.filter((n) => n.desa === desa) : semua).map((n) => ({ id: n.id, label: labelNode(n) }));
  const bisaKelola = !!sesi;
  const urlIsi = `/lanskap/isi${pilihan ? `?node=${pilihan.id}` : ''}`;
  const pesan = PESAN[sp?.pesan];

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[1.5rem] sm:text-[1.7rem] font-bold text-deep-900">Data Lanskap &amp; Kondisi Lapangan</h1>
          <p className="text-[13.5px] text-deep-600 mt-1 max-w-2xl">Kondisi lereng dalam radius 50 m dari tiap node, pelengkap data sensor.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {LARAS.bukuPanduan && (
          <a href={LARAS.bukuPanduan} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-air-200 border border-air-300 text-deep-800 text-[12.5px] font-semibold hover:bg-air-300 transition">
            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">menu_book</span>Buku panduan kader
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">open_in_new</span>
          </a>
        )}
          {bisaKelola && (
            <Link href={urlIsi} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-500 hover:bg-teal-600 text-white text-[12.5px] font-semibold transition">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>Isi data lanskap
            </Link>
          )}
        </div>
      </div>

      {pesan && <div role="status" className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-[13px] font-semibold px-4 py-3 rounded-xl">{pesan}</div>}

      {/* Pilih desa */}
      <div className="card px-3 py-2 flex items-center gap-3">
        <span className="hidden sm:inline-flex items-center gap-1 text-[12px] font-semibold text-deep-500 shrink-0">
          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">location_on</span>Pilih desa
        </span>
        <nav className="no-scrollbar flex-1 min-w-0 overflow-x-auto flex gap-2" aria-label="Pilih desa">
          {[null, ...desaList].map((d) => {
            const aktif = (desa ?? null) === d;
            return (
              <Link key={d ?? '_semua'} href={d ? `/lanskap?desa=${encodeURIComponent(d)}` : '/lanskap'} aria-current={aktif ? 'true' : undefined}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[12.5px] font-semibold transition ${aktif ? 'bg-teal-500 border-teal-500 text-white' : 'bg-white border-air-300 text-deep-700 hover:border-teal-500'}`}>
                {d === null ? <><span className="material-symbols-outlined text-[16px]" aria-hidden="true">select_all</span>Semua desa</> : d}
              </Link>
            );
          })}
        </nav>
      </div>

      <section className="card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-bold text-deep-900 text-[15px]">
            {pilihan ? `Data lanskap ${labelNode(pilihan)}` : desa ? `Data lanskap Desa ${desa}` : 'Semua data lanskap'}
            <span className="ml-1 whitespace-nowrap px-2 py-0.5 rounded-full bg-air-100 text-deep-700 text-[11.5px] font-semibold">{entries.length} data</span>
          </h2>
          <PilihNode nodes={nodes} nilai={pilihan?.id} desa={desa} />
        </div>

        {!entries.length ? (
          <div className="mt-4 rounded-xl border border-dashed border-air-300 p-8 text-center text-[13px] text-deep-500">
            {pilihan ? 'Belum ada data lanskap untuk node ini.' : desa ? `Belum ada data lanskap di Desa ${desa}.` : 'Belum ada data lanskap yang tersimpan.'}
            {bisaKelola && <Link href={urlIsi} className="block mt-2 font-semibold text-teal-700 hover:underline">Isi data lanskap sekarang</Link>}
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-[12.5px] text-left text-deep-700">
              <thead className="text-[11px] text-white uppercase bg-deep-900">
                <tr>
                  <th className="px-3 py-2.5 whitespace-nowrap">Node</th>
                  <th className="px-3 py-2.5 min-w-[150px]">Lokasi</th>
                  {KOLOM.map(([k, l]) => <th key={k} className="px-3 py-2.5 whitespace-nowrap">{l}</th>)}
                  <th className="px-3 py-2.5 min-w-[180px]">Catatan</th>
                  <th className="px-3 py-2.5 whitespace-nowrap">Diperbarui</th>
                  {bisaKelola && <th className="px-3 py-2.5">Aksi</th>}
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={e.id} className="border-b border-air-200 hover:bg-air-50 align-top">
                    <td className="px-3 py-2.5 whitespace-nowrap font-semibold text-deep-900">{e.node_code || '-'}<span className="block text-[11px] font-normal text-deep-500">{e.desa ? `Desa ${e.desa}` : ''}</span></td>
                    <td className="px-3 py-2.5">{e.location_name || '-'}</td>
                    {KOLOM.map(([k]) => <td key={k} className="px-3 py-2.5 whitespace-nowrap">{nilai(e, k)}</td>)}
                    <td className="px-3 py-2.5 text-deep-600"><span className="line-clamp-3" title={e.field_notes || ''}>{e.field_notes || '-'}</span></td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-[11.5px] text-deep-500">{tgl(e.updated_at || e.created_at)}{e.user_name && <span className="block">oleh {e.user_name}</span>}</td>
                    {bisaKelola && (
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <Link href={`/lanskap/isi?edit=${e.id}`} className="text-teal-700 hover:underline text-[12px] font-semibold">Edit</Link>
                        <TombolHapus id={e.id} />
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
