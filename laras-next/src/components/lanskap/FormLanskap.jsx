'use client';
/** Form isi / edit data lanskap (pindahan lanskap-form.blade.php). */
import Link from 'next/link';
import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { simpanLanskap } from '@/app/lanskap/actions';

const PILIH = [
  ['dominant_vegetation', 'Jenis Vegetasi Dominan'],
  ['slope_classification', 'Klasifikasi Kemiringan Lereng'],
  ['drainage_condition', 'Kondisi Drainase'],
  ['soil_cracking', 'Keretakan Tanah'],
  ['soil_type', 'Jenis Tanah'],
  ['landslide_history', 'Riwayat Kejadian Longsor'],
];
const INPUT = 'w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none';
const LABEL = 'block text-xs font-bold uppercase text-slate-700';
const JUDUL = 'text-xs font-bold uppercase tracking-widest text-slate-400 mb-4 font-mono';

function CaraMenilai({ kolom }) {
  return <Link href={`/lanskap/panduan#${kolom}`} target="_blank" className="text-[11px] font-semibold text-teal-600 hover:underline">Cara menilai?</Link>;
}

function Simpan({ edit }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="px-7 py-3 bg-teal-500 hover:bg-teal-600 disabled:opacity-60 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all">
      {pending ? 'Menyimpan…' : edit ? 'Simpan Perubahan' : 'Simpan Data Lanskap'}
    </button>
  );
}

/** awal: nilai awal form (data yang diedit), opsi: pilihan tiap kolom. */
export default function FormLanskap({ nodes, opsi, awal, edit }) {
  const [state, aksi] = useActionState(simpanLanskap, null);
  const v = (k) => awal?.[k] ?? '';
  return (
    <form action={aksi} className={`bg-white rounded-2xl border ${edit ? 'border-amber-300 ring-2 ring-amber-100' : 'border-slate-200'} shadow-sm p-6 md:p-8 space-y-8`}>
      {state?.galat?.length > 0 && (
        <div role="alert" className="bg-rose-50 border border-rose-200 text-rose-700 text-xs px-4 py-3 rounded-xl">
          <p className="font-bold mb-1">Periksa kembali isian form:</p>
          <ul className="list-disc list-inside space-y-0.5">{state.galat.map((g) => <li key={g}>{g}</li>)}</ul>
        </div>
      )}
      {edit && (
        <>
          <input type="hidden" name="id" value={edit.id} />
          <div className="flex items-center justify-between bg-amber-50 border border-amber-200 text-amber-800 text-xs px-4 py-3 rounded-xl">
            <span>Mengedit data: <strong>{edit.location_name}</strong></span>
            <Link href={`/lanskap?node=${edit.node_id}`} className="font-bold hover:underline">Batal edit</Link>
          </div>
        </>
      )}

      <div>
        <h3 className={JUDUL}>Identitas Lokasi</h3>
        {!nodes.length && (
          <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs px-4 py-3 rounded-xl">
            Belum ada data di tabel <strong>sensor_nodes</strong>. Tambahkan node dulu sebelum mengisi data lanskap.
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label htmlFor="node_id" className={`${LABEL} mb-1.5`}>Node Sensor <span className="text-rose-500">*</span></label>
            <select id="node_id" name="node_id" required defaultValue={v('node_id')} className={INPUT}>
              <option value="">— Pilih Node Sensor —</option>
              {nodes.map((n) => <option key={n.id} value={n.id}>{n.label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="location_name" className={`${LABEL} mb-1.5`}>Nama / ID Lokasi <span className="text-rose-500">*</span></label>
            <input id="location_name" type="text" name="location_name" required maxLength={255} defaultValue={v('location_name')}
              placeholder="Contoh: Titik Sensor A - Lereng Utara" className={INPUT} />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="field_notes" className={`${LABEL} mb-1.5`}>Catatan Kondisi Lapangan</label>
            <textarea id="field_notes" name="field_notes" rows={3} maxLength={5000} defaultValue={v('field_notes')}
              placeholder="Catatan bebas, observasi tambahan dari lapangan..." className={INPUT} />
          </div>
        </div>
      </div>

      <div>
        <h3 className={JUDUL}>Kondisi Fisik Lereng</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {PILIH.map(([k, label]) => (
            <div key={k}>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor={k} className={LABEL}>{label}</label><CaraMenilai kolom={k} />
              </div>
              <select id={k} name={k} defaultValue={v(k)} className={INPUT}>
                <option value="">— Pilih {label} —</option>
                {(opsi[k] || []).map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 className={JUDUL}>Konteks Area &amp; Intervensi Manusia</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <fieldset>
            <div className="flex items-center justify-between mb-1.5">
              <legend className={LABEL}>Pemotongan Lereng Buatan Manusia</legend><CaraMenilai kolom="artificial_slope_cutting" />
            </div>
            <div className="flex gap-3 mt-1.5">
              {[['ada', 'Ada'], ['tidak_ada', 'Tidak Ada']].map(([val, l]) => (
                <label key={val} className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-sm cursor-pointer flex-1 justify-center hover:bg-slate-50">
                  <input type="radio" name="artificial_slope_cutting" value={val} defaultChecked={v('artificial_slope_cutting') === val} className="accent-teal-600" />{l}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="md:col-span-2">
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="geosynthetic_reinforcement" className={LABEL}>Terdapat Perkuatan Geosintetik</label><CaraMenilai kolom="geosynthetic_reinforcement" />
            </div>
            <select id="geosynthetic_reinforcement" name="geosynthetic_reinforcement" defaultValue={v('geosynthetic_reinforcement')} className={INPUT}>
              <option value="">— Pilih Jenis Perkuatan —</option>
              {(opsi.geosynthetic_reinforcement || []).map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="pt-2 flex justify-end"><Simpan edit={!!edit} /></div>
    </form>
  );
}
