'use client';
/** Form check-in warga di posko, khusus admin & kader (pindahan formCheckin di checkin.blade.php). */
import { useActionState, useEffect, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { simpanCheckin } from '@/app/check-in/actions';

const KONDISI = ['Sehat', 'Luka Ringan', 'Luka Berat', 'Lansia / Rentan'];
const INPUT = 'w-full px-3.5 py-2.5 border border-air-300 rounded-lg text-[14px] text-deep-800 bg-white focus:ring-2 focus:ring-teal-500 focus:outline-none';
const LABEL = 'block text-[12px] font-semibold text-deep-600 mb-1';

function Tombol() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="w-full inline-flex items-center justify-center gap-1.5 bg-teal-500 hover:bg-teal-600 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg text-[14px] transition">
      <span className="material-symbols-outlined text-[19px]" aria-hidden="true">how_to_reg</span>{pending ? 'Menyimpan…' : 'Simpan check-in'}
    </button>
  );
}

export default function FormCheckin({ posko, jenisPosko, onTersimpan }) {
  const [state, aksi] = useActionState(simpanCheckin, null);
  const [pilih, setPilih] = useState(posko[0] ? String(posko[0].id) : '');
  const lokasi = posko.find((p) => String(p.id) === pilih)?.lokasi;

  useEffect(() => { if (state?.ok && state.checkins) onTersimpan(state.checkins); }, [state, onTersimpan]);

  return (
    <form key={state?.kunci ?? 'awal'} action={aksi} className="card p-5 sm:p-6">
      <h2 className="font-bold text-deep-900 text-[15px] flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" aria-hidden="true" />Form check-in warga</h2>
      {state?.ok && <p role="status" className="mt-3 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-[13px] font-semibold text-emerald-700">{state.pesan}</p>}
      {state && !state.ok && (
        <div role="alert" className="mt-3 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-[12.5px] text-rose-700">
          {state.pesan && <p className="font-semibold">{state.pesan}</p>}
          {state.galat && <ul className="list-disc list-inside">{state.galat.map((g) => <li key={g}>{g}</li>)}</ul>}
        </div>
      )}
      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-3.5">
        <div>
          <label htmlFor="posko_id" className={LABEL}>Posko evakuasi</label>
          <select id="posko_id" name="posko_id" required value={pilih} onChange={(e) => setPilih(e.target.value)} className={INPUT}>
            {posko.map((p) => <option key={`${p.id}-${p.nama}`} value={String(p.id)}>{p.nama} · {(jenisPosko[p.jenis] || jenisPosko.evakuasi)?.label}</option>)}
          </select>
        </div>
        <div>
          <span className={LABEL}>Lokasi posko</span>
          <p className="rounded-lg bg-air-100 border border-air-200 px-3 py-2.5 text-[12.5px] text-deep-700 min-h-[44px]">{lokasi || '-'}</p>
        </div>
        <div>
          <label htmlFor="nama_lengkap" className={LABEL}>Nama lengkap</label>
          <input id="nama_lengkap" name="nama_lengkap" type="text" required maxLength={255} placeholder="Contoh: Budi Santoso" className={INPUT} />
        </div>
        <div>
          <label htmlFor="asal" className={LABEL}>Asal / RT / RW</label>
          <input id="asal" name="asal" type="text" required maxLength={255} placeholder="Contoh: Dusun Padusan RT 02 RW 01" className={INPUT} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="usia" className={LABEL}>Usia (tahun)</label>
            <input id="usia" name="usia" type="number" inputMode="numeric" min={0} max={120} required placeholder="38" className={INPUT} />
          </div>
          <div>
            <label htmlFor="kondisi" className={LABEL}>Kondisi</label>
            <select id="kondisi" name="kondisi" required defaultValue="Sehat" className={INPUT}>
              {KONDISI.map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
          </div>
        </div>
        <div className="flex items-end"><Tombol /></div>
      </div>
    </form>
  );
}
