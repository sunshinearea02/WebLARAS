/**
 * Isi / edit data lanskap (pindahan lanskap-form.blade.php), khusus admin & kader.
 *   ?node=ID memilih node,  ?edit=ID mengedit data yang sudah ada
 */
import { Suspense } from 'react';
import Link from 'next/link';
import { connection } from 'next/server';
import { notFound, redirect } from 'next/navigation';
import { LARAS } from '@/lib/laras';
import { sesiSaatIni } from '@/lib/sesi';
import { semuaNode, ambilLanskap, labelNode, keBool } from '@/lib/lanskap';
import { OPSI } from '@/lib/lanskapPanduan';
import FormLanskap from '@/components/lanskap/FormLanskap';

export const metadata = { title: 'Isi Data Lanskap — LARAS' };

export default function Halaman({ searchParams }) {
  return (
    <Suspense fallback={<p className="min-h-[60vh] flex items-center justify-center text-[13.5px] text-deep-500">Memuat form…</p>}>
      <Isi searchParams={searchParams} />
    </Suspense>
  );
}

async function Isi({ searchParams }) {
  await connection();
  const sp = await searchParams;
  const q = new URLSearchParams(Object.entries(sp || {}).filter(([, x]) => typeof x === 'string'));
  const sesi = await sesiSaatIni();
  if (!sesi) redirect(`/login?kembali=${encodeURIComponent('/lanskap/isi' + (q.size ? '?' + q : ''))}`);

  const idEdit = /^\d+$/.test(sp?.edit ?? '') ? Number(sp.edit) : null;
  const [nodes, edit] = await Promise.all([semuaNode(), idEdit ? ambilLanskap(idEdit) : null]);
  if (idEdit && !edit) notFound();

  const nodeAwal = edit?.node_id ?? (/^\d+$/.test(sp?.node ?? '') ? Number(sp.node) : '');
  const potong = edit ? keBool(edit.artificial_slope_cutting) : null;
  const awal = { ...(edit || {}), node_id: nodeAwal === '' ? '' : String(nodeAwal),
    artificial_slope_cutting: potong === null ? '' : potong ? 'ada' : 'tidak_ada' };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      <div>
        <Link href="/lanskap" className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-teal-700 hover:underline">
          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">arrow_back</span>Kembali ke Data Lanskap
        </Link>
        <h1 className="mt-2 text-[1.5rem] sm:text-[1.7rem] font-bold text-deep-900">{edit ? 'Edit Data Lanskap' : 'Isi Data Lanskap'}</h1>
        <p className="text-[13.5px] text-deep-600 mt-1 max-w-2xl">Kondisi lereng dalam radius 50 m dari node, pelengkap data sensor.</p>
        {LARAS.bukuPanduan && (
          <a href={LARAS.bukuPanduan} target="_blank" rel="noopener" className="mt-3 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-air-200 border border-air-300 text-deep-800 text-[12px] font-semibold hover:bg-air-300 transition">
            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">menu_book</span>Buku panduan kader
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">open_in_new</span>
          </a>
        )}
      </div>
      <FormLanskap key={edit?.id ?? 'baru'} nodes={nodes.map((n) => ({ id: n.id, label: labelNode(n) }))} opsi={OPSI} awal={awal}
        edit={edit ? { id: edit.id, node_id: edit.node_id, location_name: edit.location_name } : null} />
    </div>
  );
}
