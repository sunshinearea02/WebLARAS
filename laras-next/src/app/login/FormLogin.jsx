'use client';
import { useActionState, useEffect, useState } from 'react';
import { masuk } from './actions';

export default function FormLogin({ urlDaftar }) {
  const [state, aksi, sedang] = useActionState(masuk, { email: '' });
  const [lihat, setLihat] = useState(false);
  const [kembali, setKembali] = useState('/');

  // ?kembali=/halaman → setelah masuk kembali ke halaman itu
  useEffect(() => {
    const k = new URLSearchParams(window.location.search).get('kembali');
    if (k) setKembali(k);
  }, []);

  const input = 'w-full px-4 py-3.5 rounded-xl bg-white border border-air-200 text-[15px] text-deep-900 placeholder:text-deep-400 focus:ring-2 focus:ring-teal-300 focus:border-teal-500 outline-none';

  return (
    <form action={aksi} className="space-y-5" noValidate>
      <h2 className="text-[1.6rem] font-extrabold tracking-tight text-deep-900">Masuk ke sistem</h2>

      {state?.galat && (
        <p role="alert" className="flex items-start gap-3 border-l-4 border-rose-500 bg-rose-50 px-4 py-3 text-[14px] text-rose-800">
          <span className="material-symbols-outlined text-[20px] text-rose-600" aria-hidden="true">error</span>{state.galat}
        </p>
      )}

      <input type="hidden" name="kembali" value={kembali} />

      <label className="block">
        <span className="block text-[14px] font-semibold text-deep-800 mb-1.5">Email</span>
        <input type="email" name="email" required autoComplete="username" defaultValue={state?.email} key={state?.email}
          placeholder="nama@email.com" className={input} />
      </label>

      <label className="block">
        <span className="block text-[14px] font-semibold text-deep-800 mb-1.5">Password</span>
        <span className="relative block">
          <input type={lihat ? 'text' : 'password'} name="password" required autoComplete="current-password"
            placeholder="Password Anda" className={`${input} pr-12`} />
          <button type="button" onClick={() => setLihat((v) => !v)} aria-label={lihat ? 'Sembunyikan password' : 'Tampilkan password'}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg text-deep-500 hover:bg-air-100 flex items-center justify-center">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">{lihat ? 'visibility_off' : 'visibility'}</span>
          </button>
        </span>
      </label>

      <label className="flex items-center gap-2.5 text-[14px] text-deep-700">
        <input type="checkbox" name="ingat" value="1" className="w-4 h-4 accent-teal-600" />
        Ingat saya di perangkat ini (30 hari)
      </label>

      <button type="submit" disabled={sedang}
        className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-teal-500 hover:bg-teal-600 disabled:opacity-60 text-white text-[15px] font-bold transition">
        {sedang ? 'Memeriksa…' : 'Masuk'}
        {!sedang && <span className="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_forward</span>}
      </button>

      <div className="pt-5 border-t border-deep-900/10 text-[14px] text-deep-600 space-y-1">
        <p>Calon kader? <a href={urlDaftar} className="font-bold text-teal-700 hover:underline">Daftar sebagai kader</a></p>
        <p className="text-[13px] text-deep-500">Akun aktif setelah disetujui Admin.</p>
      </div>
    </form>
  );
}
