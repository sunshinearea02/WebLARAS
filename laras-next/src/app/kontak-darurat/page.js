/**
 * Kontak & Alamat darurat (pindahan kontak.blade.php).
 * Sumber: situs resmi BPBD Provinsi Jawa Timur, lihat LARAS.kontak di src/lib/laras.js.
 */
import { LARAS } from '@/lib/laras';
import PetaKantor from './PetaKantor';

export const metadata = { title: 'Kontak Darurat & Alamat — LARAS' };

const maps = (lat, lng) => `https://www.google.com/maps?q=${lat},${lng}`;

export default function Kontak() {
  const K = LARAS.kontak;
  const jat = K.bpbd_jatim;
  const kab = K.bpbd_kab;

  return (
    <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-6 md:py-8">
      <div className="mb-6">
        <h1 className="text-[1.5rem] sm:text-[1.75rem] font-bold text-deep-900">Kontak &amp; Alamat</h1>
        <p className="text-[14px] text-deep-600 mt-1 max-w-2xl">Nomor darurat dan alamat lembaga kebencanaan untuk Kec. Pacet, Mojokerto.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <aside className="lg:col-span-4 space-y-4">
          <section className="rounded-2xl bg-rose-600 text-white p-5">
            <p className="text-[12.5px] font-bold uppercase tracking-wide leading-snug">Keadaan darurat?<br />Hubungi layanan setempat</p>
            <a href={K.darurat.tel} className="mt-2 flex items-center gap-3 hover:opacity-90">
              <span className="material-symbols-outlined text-[40px]" aria-hidden="true">call</span>
              <span className="font-heading font-extrabold text-[3.2rem] leading-none">{K.darurat.nomor}</span>
            </a>
            <p className="mt-2 text-[12px] text-rose-100">Ketersediaan layanan mengikuti kabupaten / kota.</p>
            <div className="mt-4 rounded-xl bg-white text-deep-900 p-3.5">
              <p className="text-[12.5px] font-bold">Pusdalops PB · WhatsApp</p>
              {K.pusdalops_wa.map((wa, i) => (
                <div key={wa.nomor}>
                  {i > 0 && <p className="text-[11px] text-deep-400 my-1">atau</p>}
                  <a href={wa.wa} target="_blank" rel="noopener" className="mt-1.5 flex items-center gap-2 text-[15px] font-bold hover:text-teal-700">
                    <span className="material-symbols-outlined text-[20px] text-rose-600" aria-hidden="true">chat</span>{wa.nomor}
                  </a>
                </div>
              ))}
            </div>
          </section>

          <section className="card p-4">
            <p className="k-label">Nomor lain</p>
            <ul className="mt-2 divide-y divide-air-200 text-[13.5px]">
              <li className="py-2 flex justify-between gap-3"><span className="text-deep-600">Darurat umum (gratis)</span><a href={K.darurat_umum.tel} className="font-bold hover:text-teal-700">{K.darurat_umum.nomor}</a></li>
              <li className="py-2 flex justify-between gap-3"><span className="text-deep-600">Kader / posko desa</span><a href={K.kader.tel} className="font-bold hover:text-teal-700">{K.kader.nomor}</a></li>
            </ul>
          </section>
        </aside>

        <div className="lg:col-span-8 space-y-4">
          <section className="card p-4 sm:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="k-label">{kab.nama}</h2>
              <span className="text-[11.5px] px-2 py-0.5 rounded-full bg-air-200 text-deep-800 font-semibold">Wilayah pantau LARAS</span>
            </div>
            <dl className="k-row mt-3">
              <dt>Alamat</dt><dd>{kab.alamat}</dd>
              <dt>Telepon</dt><dd><a href={kab.tel} className="font-semibold hover:text-teal-700">{kab.telp}</a></dd>
              <dt>Pusdalops</dt><dd><a href={kab.pusdalops_tel} className="font-semibold hover:text-teal-700">{kab.pusdalops}</a></dd>
            </dl>
          </section>

          <section className="card p-4 sm:p-5">
            <h2 className="k-label">{jat.nama}</h2>
            <p className="mt-2 text-[13.5px] text-deep-700 leading-relaxed">Penanggulangan bencana tingkat provinsi Jawa Timur.</p>
            <dl className="k-row mt-3">
              <dt>Alamat</dt><dd>{jat.alamat}</dd>
              <dt>Telepon</dt><dd><a href={jat.tel} className="font-semibold hover:text-teal-700">{jat.telp}</a></dd>
              <dt>Email</dt><dd><a href={`mailto:${jat.email}`} className="hover:text-teal-700">{jat.email}</a></dd>
              <dt>Website</dt><dd><a href={jat.website} target="_blank" rel="noopener" className="hover:text-teal-700">{jat.website.split('://')[1]}</a></dd>
              <dt>Koordinat</dt><dd className="font-mono text-[12.5px]">{jat.lat}, {jat.lng}</dd>
            </dl>
            <PetaKantor lat={jat.lat} lng={jat.lng} nama={jat.nama} />
            <a href={maps(jat.lat, jat.lng)} target="_blank" rel="noopener" className="mt-2 inline-flex items-center gap-1 text-[12.5px] font-semibold text-teal-700 hover:underline">
              Buka di Google Maps <span className="material-symbols-outlined text-[16px]" aria-hidden="true">open_in_new</span>
            </a>
          </section>

          <a href={K.sumber_kabkota} target="_blank" rel="noopener" className="group card p-4 sm:p-5 flex items-center gap-4 hover:border-teal-500 transition">
            <span className="w-11 h-11 shrink-0 rounded-xl bg-air-200 text-deep-800 group-hover:bg-teal-500 group-hover:text-white flex items-center justify-center transition">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">location_city</span>
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-[14px] font-semibold text-deep-900">BPBD kabupaten / kota lain di Jawa Timur</span>
              <span className="block text-[12.5px] text-deep-500">Kontak Pusdalops 38 kabupaten/kota di situs BPBD Jatim</span>
            </span>
            <span className="material-symbols-outlined text-[18px] text-deep-400 group-hover:text-teal-600" aria-hidden="true">open_in_new</span>
          </a>

          <p className="text-[12px] text-deep-500">Sumber: situs resmi BPBD Provinsi Jawa Timur (<a href={K.sumber_alamat} target="_blank" rel="noopener" className="underline hover:text-teal-700">Kedudukan &amp; Alamat</a> dan <a href={K.sumber_kabkota} target="_blank" rel="noopener" className="underline hover:text-teal-700">BPBD Kab. / Kota</a>).</p>
        </div>
      </div>
    </main>
  );
}
