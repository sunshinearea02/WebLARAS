'use client';
import { useActionState, useState } from 'react';
import Link from 'next/link';
import { daftar } from './actions';

const INPUT = 'w-full px-4 py-3.5 rounded-xl bg-white border border-air-200 text-[15px] text-deep-900 placeholder:text-deep-400 focus:ring-2 focus:ring-teal-300 focus:border-teal-500 outline-none';

export default function FormDaftar() {
  const [state, aksi, sedang] = useActionState(daftar, null);
  const [lihat, setLihat] = useState(false);
  const v = state?.isian || {};

  if (state?.ok) {
    return (
      <div className="space-y-5" role="status">
        <span className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
          <span className="material-symbols-outlined text-[30px]" aria-hidden="true">how_to_reg</span>
        </span>
        <h2 className="text-[1.6rem] font-extrabold tracking-tight text-deep-900">Pendaftaran berhasil</h2>
        <p className="text-[15px] text-deep-600 leading-relaxed">Terima kasih, {state.nama}. Akun Anda akan aktif setelah disetujui Admin LARAS. Setelah itu Anda bisa masuk dengan email dan password tadi.</p>
        <Link href="/login" className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-teal-500 hover:bg-teal-600 text-white text-[15px] font-bold transition">
          Ke halaman masuk<span className="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_forward</span>
        </Link>
      </div>
    );
  }

  const kolom = (name, label, wajib, props) => (
    <label className="block">
      <span className="block text-[14px] font-semibold text-deep-800 mb-1.5">{label}{wajib && <span className="text-rose-500"> *</span>}</span>
      <input name={name} required={wajib} className={INPUT} {...props} />
    </label>
  );

  return (
    <form key={JSON.stringify(v)} action={aksi} className="space-y-5">
      <div>
        <h2 className="text-[1.6rem] font-extrabold tracking-tight text-deep-900">Daftar sebagai kader</h2>
        <p className="mt-1 text-[14px] text-deep-600">Akun Anda akan aktif setelah disetujui oleh Admin LARAS.</p>
      </div>

      {state?.galat?.length > 0 && (
        <div role="alert" className="border-l-4 border-rose-500 bg-rose-50 px-4 py-3 text-[14px] text-rose-800">
          <p className="font-bold mb-1">Periksa kembali isian form:</p>
          <ul className="list-disc list-inside">{state.galat.map((g) => <li key={g}>{g}</li>)}</ul>
        </div>
      )}

      {kolom('name', 'Nama Lengkap', true, { type: 'text', maxLength: 100, defaultValue: v.name, placeholder: 'Contoh: Budi Santoso', autoComplete: 'name' })}
      {kolom('email', 'Email', true, { type: 'email', maxLength: 100, defaultValue: v.email, placeholder: 'nama@email.com', autoComplete: 'email' })}
      {kolom('phone', 'Nomor Telepon / WhatsApp', false, { type: 'tel', maxLength: 20, defaultValue: v.phone, placeholder: '081234567890', autoComplete: 'tel' })}
      {kolom('password', 'Password', true, { type: lihat ? 'text' : 'password', minLength: 6, placeholder: 'Minimal 6 karakter', autoComplete: 'new-password' })}
      {kolom('password_confirmation', 'Ulangi Password', true, { type: lihat ? 'text' : 'password', minLength: 6, placeholder: 'Ketik ulang password', autoComplete: 'new-password' })}

      <label className="flex items-center gap-2.5 text-[14px] text-deep-700">
        <input type="checkbox" checked={lihat} onChange={(e) => setLihat(e.target.checked)} className="w-4 h-4 accent-teal-600" />Tampilkan password
      </label>

      <button type="submit" disabled={sedang} className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-teal-500 hover:bg-teal-600 disabled:opacity-60 text-white text-[15px] font-bold transition">
        {sedang ? 'Mengirim…' : 'Daftar'}
      </button>

      <p className="pt-5 border-t border-deep-900/10 text-[14px] text-deep-600">Sudah punya akun? <Link href="/login" className="font-bold text-teal-700 hover:underline">Masuk di sini</Link></p>
    </form>
  );
}
