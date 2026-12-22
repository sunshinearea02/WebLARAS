import Link from 'next/link';
import { LARAS } from '@/lib/laras';

/** Footer Beranda (pindahan dari dashboard.blade.php). */
export default function Footer() {
  const K = LARAS.kontak;
  return (
    <footer className="bg-deep-900 text-white">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-lg bg-white flex items-center justify-center overflow-hidden"><img src="/images/logo_laras.png" alt="" className="w-7 h-7 object-contain" /></span>
            <span className="leading-tight"><span className="block font-heading font-bold text-[16px]">LARAS</span><span className="block text-[10.5px] text-deep-200">Landslide Alert and Rescue Adaptive System</span></span>
          </div>
          <p className="mt-3 text-[12.5px] text-deep-200 leading-relaxed">Peringatan dini dan evakuasi longsor untuk warga Pacet, Mojokerto.</p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-cream-200">Layanan</p>
          <ul className="mt-2.5 space-y-1.5 text-[13px] text-deep-100">
            <li><Link href="/peta-evakuasi" className="hover:text-white">Pemantauan &amp; rute evakuasi</Link></li>
            <li><a href="#tanya-laras" className="hover:text-white">Tanya LARAS</a></li>
            <li><Link href="/edukasi" className="hover:text-white">Edukasi longsor</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-cream-200">Darurat 24 jam</p>
          <ul className="mt-2.5 space-y-1.5 text-[13px] text-deep-100">
            <li><a href={K.darurat.tel} className="hover:text-white">117 · Darurat bencana</a></li>
            {K.pusdalops_wa.map((wa) => (
              <li key={wa.nomor}><a href={wa.wa} target="_blank" rel="noopener" className="hover:text-white">{wa.nomor} · Pusdalops PB (WA)</a></li>
            ))}
            <li><a href={K.bpbd_kab.pusdalops_tel} className="hover:text-white">{K.bpbd_kab.pusdalops} · BPBD Kab. Mojokerto</a></li>
            <li><Link href="/kontak-darurat" className="font-semibold text-cream-200 hover:text-white">Alamat &amp; informasi kontak →</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-cream-200">Pengembang</p>
          <p className="mt-2.5 text-[13px] text-deep-100 leading-relaxed">Tim Bismillah Medalis<br />Departemen Teknik Komputer<br />Institut Teknologi Sepuluh Nopember</p>
          <p className="mt-2 text-[11.5px] text-deep-200">Sumber data: BMKG (cuaca), BNPB (kejadian bencana)</p>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row justify-between gap-1.5 text-[11.5px] text-deep-300">
          <span>© {new Date().getFullYear()} LARAS · Institut Teknologi Sepuluh Nopember</span>
          <span>Alat bantu peringatan dini. Ikuti selalu arahan kader desa dan BPBD.</span>
        </div>
      </div>
    </footer>
  );
}

/** Footer singkat untuk halaman selain Beranda (Pemantauan, Check-in, Edukasi). */
export function FooterRingkas() {
  return (
    <footer className="bg-deep-900 text-deep-300">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-3.5 text-[11.5px]">
        <span>© {new Date().getFullYear()} LARAS · Institut Teknologi Sepuluh Nopember</span>
      </div>
    </footer>
  );
}
