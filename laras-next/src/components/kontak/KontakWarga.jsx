'use client';
/**
 * Kelola nomor WA warga per desa (tampilan sama dengan bagian "Nomor WA warga" di Laravel).
 * Menyimpan nomor tidak mengirim pesan apa pun.
 */
import { useActionState, useEffect, useMemo, useState, useTransition } from 'react';
import { useFormStatus } from 'react-dom';
import { tambahKontak, hapusKontak } from '@/app/kontak-warga/actions';

function Tambah() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-600 disabled:opacity-60 text-white text-sm font-bold">
      {pending ? 'Menyimpan…' : 'Tambah'}
    </button>
  );
}

export default function KontakWarga({ kontakAwal, desaList }) {
  const [kontak, setKontak] = useState(kontakAwal || []);
  const [info, setInfo] = useState(null);
  const [sibuk, mulai] = useTransition();
  const [state, aksi] = useActionState(tambahKontak, null);

  useEffect(() => {
    if (!state) return;
    if (state.kontak) setKontak(JSON.parse(JSON.stringify(state.kontak)));
    setInfo({ ok: state.ok, pesan: state.pesan });
  }, [state]);

  const grup = useMemo(() => {
    const m = new Map();
    for (const k of kontak) {
      const d = k.desa || '';
      if (!m.has(d)) m.set(d, []);
      m.get(d).push(k);
    }
    return [...m.entries()];
  }, [kontak]);

  const hapus = (k) => {
    if (!confirm(`Hapus ${k.phone}?`)) return;
    mulai(async () => {
      try {
        const r = await hapusKontak(k.id);
        if (r.kontak) setKontak(JSON.parse(JSON.stringify(r.kontak)));
        setInfo({ ok: r.ok, pesan: r.pesan });
      } catch {
        setInfo({ ok: false, pesan: 'Periksa koneksi lalu coba lagi.' });
      }
    });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      <div>
        <h1 className="text-[1.5rem] sm:text-[1.7rem] font-bold text-deep-900">Nomor WA warga</h1>
        <p className="text-[13.5px] text-deep-600 mt-1 max-w-3xl">
          Warga hanya menerima peringatan untuk desanya. Pilih &quot;Semua desa&quot; untuk penerima umum (mis. grup BPBD).
          Verifikasi peringatan tetap lewat WhatsApp kader.
        </p>
        <p className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[12.5px] text-amber-900 max-w-3xl">
          <span className="material-symbols-outlined text-[18px] text-amber-600" aria-hidden="true">info</span>
          Menyimpan nomor di sini tidak mengirim pesan. Nomor yang tersimpan akan ikut menerima peringatan berikutnya yang disetujui kader, jadi pastikan nomornya benar dan pemiliknya setuju.
        </p>
      </div>

      {kontakAwal === null && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">Tabel nomor warga belum bisa dibaca. Coba muat ulang halaman.</p>
      )}

      <form key={state?.kunci ?? 'form'} action={aksi} className="bg-white rounded-2xl border border-slate-200 p-5 grid sm:grid-cols-[180px_1fr_auto] gap-3 items-start">
        <label className="block">
          <span className="sr-only">Desa</span>
          <select name="desa" className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
            {desaList.map((d) => <option key={d} value={d}>Desa {d}</option>)}
            <option value="">Semua desa</option>
          </select>
        </label>
        <div className="space-y-2">
          <label className="block">
            <span className="sr-only">Nomor WhatsApp</span>
            <textarea name="phones" rows={2} required maxLength={5000} placeholder="081234567890, 081298765432 (bisa banyak, pisahkan koma atau baris baru) atau id grup 1203630xxxx@g.us"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </label>
          <label className="block">
            <span className="sr-only">Nama</span>
            <input name="name" maxLength={100} placeholder="Nama (opsional, bila 1 nomor)" className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </label>
        </div>
        <Tambah />
      </form>

      {info && (
        <p role="status" className={`text-sm font-semibold px-4 py-3 rounded-xl border ${info.ok ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-rose-50 border-rose-200 text-rose-700'}`}>{info.pesan}</p>
      )}

      <div className="grid sm:grid-cols-2 gap-3">
        {grup.length ? grup.map(([desa, list]) => (
          <div key={desa || 'semua'} className="bg-white rounded-2xl border border-slate-200 p-4">
            <p className="font-bold mb-2 text-deep-900">{desa === '' ? 'Semua desa' : `Desa ${desa}`} <span className="text-xs font-normal text-slate-400">({list.length})</span></p>
            <ul className="divide-y divide-slate-100 text-sm max-h-56 overflow-y-auto">
              {list.map((k) => (
                <li key={k.id} className="flex items-center justify-between py-1.5 gap-2">
                  <span className="font-mono truncate">{k.phone}{k.name && <span className="font-sans text-slate-400"> · {k.name}</span>}</span>
                  <button type="button" disabled={sibuk} onClick={() => hapus(k)} className="text-rose-600 text-xs font-semibold disabled:opacity-60">Hapus</button>
                </li>
              ))}
            </ul>
          </div>
        )) : (
          <p className="text-sm text-slate-400">Belum ada nomor warga.</p>
        )}
      </div>
    </div>
  );
}
