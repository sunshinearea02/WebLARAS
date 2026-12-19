'use client';
/**
 * Kelola petugas, khusus admin (tampilan sama dengan halaman Laravel /register):
 * kartu "Menunggu Persetujuan" lalu kartu "Buat Akun Petugas".
 */
import { useActionState, useEffect, useState, useTransition } from 'react';
import { useFormStatus } from 'react-dom';
import { buatAkun, setujui, tolak } from '@/app/petugas/actions';

const INPUT = 'w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-500 outline-none bg-white';
const LABEL = 'block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5';

/** "2026-12-20 10:05:00" → "20/12/2026 10:05" */
function tgl(t) {
  const m = String(t || '').match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]} ${m[4]}:${m[5]}` : '-';
}

function TombolBuat() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="w-full py-3 bg-teal-500 hover:bg-teal-600 disabled:opacity-60 text-white font-bold text-xs uppercase tracking-widest rounded-xl shadow-md transition">
      {pending ? 'Menyimpan…' : 'Buat Akun Petugas'}
    </button>
  );
}

export default function KelolaPetugas({ pendingAwal, namaAdmin }) {
  const [pending, setPending] = useState(pendingAwal);
  const [info, setInfo] = useState(null);           // { ok, pesan } hasil setujui / tolak
  const [sibuk, mulai] = useTransition();
  const [state, aksi] = useActionState(buatAkun, null);
  const [lihat, setLihat] = useState(false);

  useEffect(() => { if (state?.ok) setInfo(null); }, [state]);

  const proses = (fn, p) => mulai(async () => {
    try {
      const r = await fn(p.id);
      if (r.pending) setPending(JSON.parse(JSON.stringify(r.pending)));
      setInfo({ ok: r.ok, pesan: r.pesan });
    } catch {
      setInfo({ ok: false, pesan: 'Periksa koneksi lalu coba lagi.' });
    }
  });

  const isian = state?.ok ? {} : state?.isian || {};

  return (
    <div className="flex flex-col items-center gap-6 px-4 py-10">
      {/* ===== Pendaftar menunggu persetujuan ===== */}
      <section className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4" aria-labelledby="judul-pending">
        <div className="flex items-center justify-between">
          <h2 id="judul-pending" className="text-sm font-black text-slate-900 tracking-tight">Menunggu Persetujuan</h2>
          <span className={`text-[11px] font-bold font-mono px-2.5 py-1 rounded-full ${pending.length ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500'}`}>{pending.length} pendaftar</span>
        </div>

        {info && (
          <p role="status" className={`text-xs font-semibold p-3 rounded-xl border ${info.ok ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-rose-50 border-rose-200 text-rose-700'}`}>{info.pesan}</p>
        )}

        {pending.length ? pending.map((p) => (
          <div key={p.id} className="flex items-center justify-between gap-3 border border-slate-100 rounded-xl px-4 py-3">
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-800 truncate">{p.name}</p>
              <p className="text-[11px] text-slate-500 truncate">{p.email}{p.phone ? ' · ' + p.phone : ''}</p>
              <p className="text-[10px] text-slate-400 font-mono">Daftar {tgl(p.created_at)}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button type="button" disabled={sibuk} onClick={() => proses(setujui, p)} className="px-3 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-600 disabled:opacity-60 text-white text-xs font-bold transition">Setujui</button>
              <button type="button" disabled={sibuk} onClick={() => { if (confirm(`Tolak dan hapus pendaftaran ${p.name}?`)) proses(tolak, p); }} className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 disabled:opacity-60 text-rose-600 text-xs font-bold transition">Tolak</button>
            </div>
          </div>
        )) : (
          <p className="text-xs text-slate-400">Belum ada pendaftar baru.</p>
        )}
      </section>

      {/* ===== Buat akun petugas ===== */}
      <section className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-sm p-8 space-y-6" aria-labelledby="judul-buat">
        <div className="text-center">
          <img src="/images/logo_laras.png" alt="" className="w-12 h-12 rounded-xl object-cover shadow-sm mx-auto mb-3" />
          <h1 id="judul-buat" className="text-xl font-black text-slate-900 tracking-tight">Buat Akun Petugas</h1>
          <p className="text-xs text-slate-500 mt-1">Akun yang dibuat Admin di sini langsung aktif.</p>
          <p className="text-[11px] text-slate-400 mt-1">Login sebagai: <strong>{namaAdmin}</strong> (admin)</p>
        </div>

        {state?.ok && <p role="status" className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold p-3 rounded-xl">{state.pesan}</p>}
        {state?.galat?.length > 0 && (
          <div role="alert" className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3 rounded-xl space-y-1">
            <p className="font-bold">Periksa kembali isian form:</p>
            <ul className="list-disc list-inside">{state.galat.map((g) => <li key={g}>{g}</li>)}</ul>
          </div>
        )}

        <form key={state?.kunci ?? 'form'} action={aksi} className="space-y-4">
          <label className="block">
            <span className={LABEL}>Nama Lengkap <span className="text-rose-500">*</span></span>
            <input type="text" name="name" required maxLength={100} defaultValue={isian.name} placeholder="Contoh: Budi Santoso" className={INPUT} />
          </label>
          <label className="block">
            <span className={LABEL}>Email <span className="text-rose-500">*</span></span>
            <input type="email" name="email" required maxLength={100} defaultValue={isian.email} placeholder="nama@email.com" className={INPUT} />
          </label>
          <label className="block">
            <span className={LABEL}>Nomor Telepon / WhatsApp</span>
            <input type="tel" name="phone" maxLength={20} defaultValue={isian.phone} placeholder="081234567890" className={INPUT} />
          </label>
          <label className="block">
            <span className={LABEL}>Peran (Role) <span className="text-rose-500">*</span></span>
            <select name="role" required defaultValue={isian.role || 'kader'} className={`${INPUT} font-medium`}>
              <option value="kader">Kader</option>
              <option value="admin">Admin</option>
            </select>
          </label>
          <label className="block">
            <span className={LABEL}>Password <span className="text-rose-500">*</span></span>
            <input type={lihat ? 'text' : 'password'} name="password" required minLength={6} autoComplete="new-password" placeholder="Minimal 6 karakter" className={INPUT} />
          </label>
          <label className="block">
            <span className={LABEL}>Ulangi Password <span className="text-rose-500">*</span></span>
            <input type={lihat ? 'text' : 'password'} name="password_confirmation" required minLength={6} autoComplete="new-password" placeholder="Ketik ulang password" className={INPUT} />
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input type="checkbox" checked={lihat} onChange={(e) => setLihat(e.target.checked)} className="accent-teal-600" />Tampilkan password
          </label>
          <TombolBuat />
        </form>

        <div className="text-center pt-2 border-t border-slate-100">
          <a href="/data-teknis" className="text-xs text-teal-700 font-bold hover:underline">← Kembali ke Dashboard Sensor</a>
        </div>
      </section>
    </div>
  );
}
