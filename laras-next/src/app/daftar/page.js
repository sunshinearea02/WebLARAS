/**
 * Pendaftaran mandiri calon kader (pindahan auth/signup.blade.php). Tata letak sama dengan /login.
 * Akun berstatus PENDING sampai disetujui admin di /petugas.
 */
import FormDaftar from './FormDaftar';

export const metadata = { title: 'Daftar Kader — LARAS', robots: { index: false } };

const LANGKAH = [
  ['edit_note', 'Isi form', 'Nama, email, nomor WhatsApp, dan password.'],
  ['hourglass_top', 'Tunggu persetujuan', 'Admin LARAS memeriksa dan menyetujui akun Anda.'],
  ['login', 'Masuk sebagai kader', 'Catat check-in warga, isi data lanskap, dan cek laporan jalan.'],
];

export default function Daftar() {
  return (
    <section className="layar grid grid-cols-1 lg:grid-cols-2">
      <div className="relative bg-deep-900 text-white overflow-hidden">
        <img src="/images/laras-node-lapangan.jpg" alt="" className="absolute inset-0 w-full h-full object-cover opacity-25" />
        <div className="absolute inset-0 bg-gradient-to-br from-deep-900 via-deep-900/90 to-deep-900/60" aria-hidden="true" />
        <div className="relative h-full flex flex-col justify-center max-w-[560px] ml-auto px-4 sm:px-6 lg:pr-14 py-12 lg:py-16">
          <p className="text-[13px] font-bold tracking-wider uppercase text-teal-300">Calon kader</p>
          <h1 className="mt-2 text-[1.9rem] sm:text-[2.4rem] lg:text-[2.8rem] leading-[1.1] font-extrabold tracking-tight">Daftar Akun Kader</h1>
          <p className="mt-3 text-[15px] text-deep-100 leading-relaxed max-w-[46ch]">Khusus kader desa yang membantu pemantauan dan evakuasi. Warga tidak perlu mendaftar.</p>
          <ol className="mt-8 border-t border-white/15 hidden sm:block">
            {LANGKAH.map(([ic, nama, ket], i) => (
              <li key={nama} className="flex items-start gap-4 py-4 border-b border-white/15">
                <span className="w-11 h-11 shrink-0 rounded-full bg-white/10 text-teal-300 flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]" aria-hidden="true">{ic}</span>
                </span>
                <span>
                  <span className="block text-[15px] font-semibold">{i + 1}. {nama}</span>
                  <span className="block text-[13.5px] text-deep-200">{ket}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <div className="bg-cream-50 flex items-center">
        <div className="w-full max-w-[560px] mr-auto px-4 sm:px-6 lg:pl-14 py-12 lg:py-16">
          <FormDaftar />
        </div>
      </div>
    </section>
  );
}
