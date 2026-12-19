/**
 * Panduan Pengisian Data Lanskap untuk kader (pindahan lanskap-panduan.blade.php).
 * Isinya dari src/lib/lanskapPanduan.js (salinan LandscapeGuide.php), lengkap dengan sumber.
 */
import Link from 'next/link';
import { BOBOT, KOLOM_PANDUAN, CEKLIS_CATATAN, SUMBER } from '@/lib/lanskapPanduan';
import GulirKeHash from '@/components/GulirKeHash';

export const metadata = { title: 'Panduan Pengisian Data Lanskap — LARAS' };

const KARTU = 'bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6';
const SUB = 'text-xs font-bold uppercase tracking-wider text-slate-700 mb-2';
const PIL = 'px-3 py-1.5 rounded-full bg-white border border-air-300 text-xs font-semibold text-deep-700 hover:bg-air-100';

export default function Panduan() {
  const kolom = Object.entries(KOLOM_PANDUAN);
  return (
    <div id="halaman-panduan" className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <GulirKeHash />
      <div>
        <Link href="/lanskap" className="inline-flex items-center gap-1 text-xs font-bold text-teal-600 hover:underline">
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_back</span> Kembali ke Data Lanskap
        </Link>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-4">Panduan Pengisian Data Lanskap</h1>
        <p className="text-slate-500 mt-2 text-sm max-w-2xl leading-relaxed">Cara menilai tiap kolom Data Lanskap di lapangan, lengkap dengan sumbernya.</p>
      </div>

      <div className="flex items-start gap-3 bg-teal-50 border border-teal-200 rounded-2xl p-4 sm:p-5">
        <span className="material-symbols-outlined text-teal-600 text-[28px] shrink-0" aria-hidden="true">radar</span>
        <div className="text-sm text-slate-700 leading-relaxed">
          <p className="font-bold text-slate-900">Semua kolom dinilai dalam radius 50 meter dari setiap node.</p>
          <p className="mt-1">Semua kolom diamati dalam lingkaran 50 m dengan node di tengah. Satu survei untuk satu node.</p>
        </div>
      </div>

      <nav className="flex flex-wrap gap-2" aria-label="Daftar isi">
        <a href="#persiapan" className={PIL}>Persiapan</a>
        {kolom.map(([k, f]) => <a key={k} href={`#${k}`} className={PIL}>{f.label}</a>)}
        <a href="#catatan" className={PIL}>Catatan Lapangan</a>
        <a href="#sumber" className={PIL}>Sumber</a>
      </nav>

      <section id="persiapan" className={`${KARTU} space-y-5`}>
        <h2 className="text-lg font-bold text-slate-900">Sebelum ke Lapangan</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm text-slate-600 leading-relaxed">
          <div>
            <h3 className={SUB}>Kapan survei dilakukan</h3>
            <ul className="list-disc pl-5 space-y-1">
              <li>Saat node pertama kali dipasang.</li>
              <li>Tiap 2–3 bulan saat perawatan node, terutama awal dan akhir musim hujan.</li>
              <li>Setelah hujan lebat, gempa, atau ada galian/pembukaan lahan baru.</li>
            </ul>
            <p className="mt-2">Bila kondisi berubah, ubah data node tersebut dengan tombol <strong>Edit</strong> supaya sistem memakai kondisi terbaru.</p>
          </div>
          <div>
            <h3 className={SUB}>Area yang diamati</h3>
            <p>Lingkaran berjari-jari <strong>50 m</strong> dengan node sebagai titik tengahnya. Utamakan bagian <strong>atas lereng</strong>: retakan dan aliran air dari atas paling berpengaruh.</p>
            <p className="mt-2">50 m ≈ meteran atau ±65 langkah orang dewasa dari node.</p>
          </div>
          <div className="md:col-span-2 bg-cream-50 border border-cream-200 rounded-xl p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-cream-800 mb-2">Perawatan node</h3>
            <ul className="list-disc pl-5 space-y-1 text-slate-700">
              <li>Lakukan perawatan setiap node <strong>2–3 bulan sekali</strong>: bersihkan panel surya dan corong hujan, cek probe dan kabel, pastikan alat tegak.</li>
              <li>Bila ada <strong>pemberitahuan node tidak mengirim data</strong>, segera cek node tersebut di lapangan.</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-slate-100 pt-5">
          <h3 className={SUB}>Bagaimana data ini dipakai</h3>
          <p className="text-sm text-slate-600 leading-relaxed">Isian form diubah menjadi <strong>skor lereng</strong> (0–1). Bobot tiap kolom:</p>
          <div className="mt-3 space-y-2">
            {BOBOT.map((w) => (
              <div key={w.label} className="flex items-center gap-3 text-xs">
                <span className="w-36 shrink-0 text-slate-600">{w.label}</span>
                <div className="flex-1 h-2.5 rounded-full bg-air-100 overflow-hidden"><div className="h-full bg-teal-500 rounded-full" style={{ width: `${w.weight * 4}%` }} /></div>
                <span className="w-10 text-right font-mono font-bold text-slate-700">{w.weight}%</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {kolom.map(([k, f]) => (
        <section key={k} id={k} className={`${KARTU} space-y-5`}>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{f.label}</h2>
            <p className="text-sm text-slate-600 mt-1 leading-relaxed">{f.what}</p>
          </div>
          <div>
            <h3 className={SUB}>Cara menilai di lapangan</h3>
            <ol className="list-decimal pl-5 space-y-1.5 text-sm text-slate-600 leading-relaxed">{f.steps.map((s) => <li key={s}>{s}</li>)}</ol>
          </div>
          <div>
            <h3 className={SUB}>Ciri setiap pilihan</h3>
            <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
              {Object.entries(f.options).map(([o, d]) => (
                <div key={o} className="grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-1 sm:gap-4 px-4 py-3 text-sm">
                  <span className="font-semibold text-slate-800">{o}</span><span className="text-slate-600 leading-relaxed">{d}</span>
                </div>
              ))}
            </div>
          </div>
          {f.basis?.length > 0 && (
            <div className="bg-air-50 border border-air-300 rounded-xl p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-teal-700 mb-2">Dasar dari Sumber Resmi</h3>
              <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
                {f.basis.map((b) => (
                  <li key={b.text} className="flex gap-2">
                    <span className="material-symbols-outlined text-[18px] text-teal-500 shrink-0" aria-hidden="true">bookmark</span>
                    <span>{b.text} <a href={`#sumber-${b.source}`} className="whitespace-nowrap text-xs font-semibold text-teal-600 hover:underline">({SUMBER[b.source]?.short})</a></span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {f.tips?.length > 0 && (
            <div className="bg-cream-50 border border-cream-200 rounded-xl p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-cream-800 mb-2">Perhatikan</h3>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700 leading-relaxed">{f.tips.map((t) => <li key={t}>{t}</li>)}</ul>
            </div>
          )}
          <p className="text-xs text-slate-500">Sumber:{' '}
            {f.sources.map((s, i) => <span key={s}><a href={`#sumber-${s}`} className="text-teal-600 hover:underline">{SUMBER[s]?.short}</a>{i < f.sources.length - 1 ? '; ' : ''}</span>)}
          </p>
        </section>
      ))}

      <section id="catatan" className={`${KARTU} space-y-3`}>
        <div>
          <h2 className="text-lg font-bold text-slate-900">Catatan Kondisi Lapangan</h2>
          <p className="text-sm text-slate-600 mt-1">Tulis di kolom Catatan dan simpan fotonya, agar BPBD bisa melihat perubahan lereng.</p>
        </div>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-sm text-slate-600">
          {CEKLIS_CATATAN.map((c) => <li key={c} className="flex gap-2"><span className="material-symbols-outlined text-[18px] text-teal-500" aria-hidden="true">check_circle</span>{c}</li>)}
        </ul>
        <p className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3">
          Retakan baru atau melebar, rembesan baru, atau pohon/tiang miring = tanda tanah bergerak. Segera lapor BPBD, jangan tunggu survei berikutnya.
        </p>
      </section>

      <section id="sumber" className={KARTU}>
        <h2 className="text-lg font-bold text-slate-900 mb-3">Sumber Rujukan</h2>
        <ol className="list-decimal pl-5 space-y-3 text-sm">
          {Object.entries(SUMBER).map(([k, s]) => (
            <li key={k} id={`sumber-${k}`}>
              {s.url ? <a href={s.url} target="_blank" rel="noopener" className="font-semibold text-teal-700 hover:underline">{s.title}</a> : <span className="font-semibold text-slate-800">{s.title}</span>}
              <p className="text-slate-500 text-xs mt-0.5">{s.note}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="text-center pb-4">
        <Link href="/lanskap" className="inline-flex items-center gap-2 px-6 py-3 bg-teal-500 hover:bg-teal-600 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md">
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">edit_document</span> Isi Data Lanskap
        </Link>
      </div>
    </div>
  );
}
