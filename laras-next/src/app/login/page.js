/**
 * Login petugas (admin & kader). Pindahan auth/login.blade.php.
 * Warga tidak perlu login. Pendaftaran kader di /daftar, persetujuannya di /petugas (admin).
 */
import FormLogin from './FormLogin';

export const metadata = { title: 'Masuk Petugas — LARAS', robots: { index: false } };

const PERAN = [
  ['admin_panel_settings', 'Admin', 'Kelola akun petugas, titik pantau, dan posko.'],
  ['badge', 'Kader', 'Cek peringatan, catat check-in warga, dan verifikasi laporan jalan.'],
];

export default function Login() {
  return (
    <section className="layar grid grid-cols-1 lg:grid-cols-2">
      {/* kiri: penjelasan, di atas foto lapangan */}
      <div className="relative bg-deep-900 text-white overflow-hidden">
        <img src="/images/laras-node-lapangan.jpg" alt="" className="absolute inset-0 w-full h-full object-cover opacity-25" />
        <div className="absolute inset-0 bg-gradient-to-br from-deep-900 via-deep-900/90 to-deep-900/60" aria-hidden="true" />
        <div className="relative h-full flex flex-col justify-center max-w-[560px] ml-auto px-4 sm:px-6 lg:pr-14 py-12 lg:py-16">
          <p className="text-[13px] font-bold tracking-wider uppercase text-teal-300">Khusus petugas</p>
          <h1 className="mt-2 text-[1.9rem] sm:text-[2.4rem] lg:text-[2.8rem] leading-[1.1] font-extrabold tracking-tight">Masuk Kader &amp; Admin</h1>
          <p className="mt-3 text-[15px] text-deep-100 leading-relaxed max-w-[46ch]">
            Masuk untuk mengelola data lapangan. Warga tidak perlu login untuk melihat peta, status, atau mencari keluarga.
          </p>
          <ul className="mt-8 border-t border-white/15 hidden sm:block">
            {PERAN.map(([ic, nama, ket]) => (
              <li key={nama} className="flex items-start gap-4 py-4 border-b border-white/15">
                <span className="w-11 h-11 shrink-0 rounded-full bg-white/10 text-teal-300 flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]" aria-hidden="true">{ic}</span>
                </span>
                <span>
                  <span className="block text-[15px] font-semibold">{nama}</span>
                  <span className="block text-[13.5px] text-deep-200">{ket}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* kanan: form */}
      <div className="bg-cream-50 flex items-center">
        <div className="w-full max-w-[560px] mr-auto px-4 sm:px-6 lg:pl-14 py-12 lg:py-16">
          <FormLogin urlDaftar="/daftar" />
        </div>
      </div>
    </section>
  );
}
