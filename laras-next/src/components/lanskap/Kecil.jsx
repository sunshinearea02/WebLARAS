'use client';
/** Bagian kecil halaman lanskap yang butuh JavaScript di browser. */
import { useRouter } from 'next/navigation';
import { hapusLanskap } from '@/app/lanskap/actions';

/** Pilihan node: langsung pindah saat dipilih. */
export function PilihNode({ nodes, nilai, desa }) {
  const router = useRouter();
  return (
    <div className="flex items-center gap-2">
      <label htmlFor="filterNode" className="text-[12px] font-semibold text-deep-600">Node</label>
      <select id="filterNode" value={nilai ?? ''} onChange={(e) => {
        const q = new URLSearchParams();
        if (desa) q.set('desa', desa);
        if (e.target.value) q.set('node', e.target.value);
        router.push(`/lanskap${q.size ? '?' + q : ''}`);
      }} className="px-3 py-1.5 border border-air-300 rounded-lg text-[12.5px] font-semibold text-deep-700 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500">
        <option value="">{desa ? `Semua node di ${desa}` : 'Semua node'}</option>
        {nodes.map((n) => <option key={n.id} value={n.id}>{n.label}</option>)}
      </select>
    </div>
  );
}

/** Tombol hapus dengan konfirmasi. */
export function TombolHapus({ id }) {
  return (
    <form action={hapusLanskap} className="inline" onSubmit={(e) => { if (!confirm('Hapus data lanskap ini?')) e.preventDefault(); }}>
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="ml-2 text-rose-600 hover:underline text-[12px] font-semibold">Hapus</button>
    </form>
  );
}

