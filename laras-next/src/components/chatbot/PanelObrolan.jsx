'use client';
/**
 * Isi pop-up Tanya LARAS (pindahan chatbot.blade.php ke bentuk pop-up).
 * Jawaban dari /api/chatbot: server memilih bahasa warga atau teknis sesuai status login.
 * Percakapan tetap tersimpan selama halaman tidak dimuat ulang, walau pop-up ditutup.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

const SAPA = 'Halo, saya LARAS. Saya bisa menjelaskan kondisi lereng saat ini, cuaca, posko evakuasi terdekat, dan apa yang perlu disiapkan. Silakan bertanya.';
const CEPAT = [
  ['shield', 'Apakah lereng aman saat ini?'],
  ['directions_run', 'Ke mana saya harus mengungsi jika terjadi bahaya?'],
  ['warning', 'Apa saja tanda-tanda akan terjadi longsor?'],
  ['backpack', 'Apa yang harus disiapkan di tas siaga bencana?'],
  ['rainy', 'Bagaimana cuaca di Pacet hari ini?'],
];

function Gelembung({ dari, teks }) {
  const user = dari === 'user';
  return (
    <div className={`flex gap-2 ${user ? 'justify-end' : ''}`}>
      {!user && (
        <span className="w-7 h-7 rounded-lg bg-white border border-air-300 flex items-center justify-center shrink-0 overflow-hidden">
          <img src="/images/logo_laras.png" alt="" className="w-5 h-5 object-contain" />
        </span>
      )}
      <div className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-[13px] leading-relaxed whitespace-pre-line [overflow-wrap:anywhere] ${user ? 'bg-teal-500 text-white rounded-br-md' : 'bg-air-100 text-deep-900 rounded-tl-md'}`}>
        {teks === null ? (
          <><span className="inline-flex gap-1 animate-pulse" aria-hidden="true">● ● ●</span><span className="sr-only">LARAS sedang menyiapkan jawaban</span></>
        ) : teks}
      </div>
    </div>
  );
}

export default function PanelObrolan({ buka, onTutup }) {
  const [pesan, setPesan] = useState([{ dari: 'ai', teks: SAPA }]);
  const [riwayat, setRiwayat] = useState([]);   // dikirim ke server: [{role, text}] maks 10
  const [isi, setIsi] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const log = useRef(null);
  const input = useRef(null);

  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight, behavior: 'smooth' }); }, [pesan, buka]);
  useEffect(() => { if (buka) setTimeout(() => input.current?.focus(), 150); }, [buka]);

  const kirim = useCallback(async (teks) => {
    const msg = String(teks ?? '').trim().slice(0, 500);
    if (!msg || sibuk) return;
    setIsi('');
    setSibuk(true);
    setPesan((p) => [...p, { dari: 'user', teks: msg }, { dari: 'ai', teks: null }]);
    let balas;
    try {
      const r = await fetch('/api/chatbot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ message: msg, history: riwayat.slice(-8) }),
      });
      const d = await r.json().catch(() => ({}));
      if (r.status === 429) throw new Error('Terlalu banyak pertanyaan dalam waktu singkat. Tunggu sebentar lalu coba lagi.');
      if (r.status === 422) throw new Error('Pertanyaan terlalu panjang. Coba persingkat (maksimal 500 karakter).');
      if (!r.ok) throw new Error();
      balas = d.reply || 'Maaf, LARAS belum bisa menjawab saat ini.';
      setRiwayat((h) => [...h, { role: 'user', text: msg }, { role: 'ai', text: balas }].slice(-10));
    } catch (e) {
      balas = e.message || 'LARAS sedang tidak bisa dihubungi. Untuk keadaan darurat, hubungi 117.';
    }
    setPesan((p) => [...p.slice(0, -1), { dari: 'ai', teks: balas }]);
    setSibuk(false);
    input.current?.focus();
  }, [riwayat, sibuk]);

  const baru = () => { setPesan([{ dari: 'ai', teks: SAPA }]); setRiwayat([]); input.current?.focus(); };

  return (
    <>
      <div className="px-4 py-3 border-b border-air-200 flex items-center gap-3">
        <span className="w-9 h-9 rounded-xl bg-white border border-air-300 inline-flex items-center justify-center shrink-0 overflow-hidden">
          <img src="/images/logo_laras.png" alt="" className="w-7 h-7 object-contain" />
        </span>
        <div className="min-w-0">
          <p className="font-semibold text-deep-900 leading-tight">Tanya LARAS</p>
          <p className="text-[11px] text-deep-500 truncate">Asisten siaga longsor dari data sensor &amp; BMKG</p>
        </div>
        <button type="button" onClick={baru} className="ml-auto w-8 h-8 rounded-lg hover:bg-air-100 text-deep-600 inline-flex items-center justify-center" aria-label="Percakapan baru" title="Percakapan baru">
          <span className="material-symbols-outlined text-[19px]" aria-hidden="true">restart_alt</span>
        </button>
        <button type="button" onClick={onTutup} className="w-8 h-8 rounded-lg hover:bg-air-100 text-deep-600 inline-flex items-center justify-center" aria-label="Tutup chat">
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
        </button>
      </div>

      <div ref={log} className="flex-1 min-h-0 overflow-y-auto px-4 py-4 space-y-3" aria-live="polite">
        {pesan.map((p, i) => <Gelembung key={i} dari={p.dari} teks={p.teks} />)}
        {pesan.length === 1 && (
          <div className="pt-1 flex flex-wrap gap-1.5">
            {CEPAT.map(([ikon, teks]) => (
              <button key={teks} type="button" onClick={() => kirim(teks)} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-air-300 text-left text-[11.5px] font-semibold text-teal-700 hover:bg-air-100 transition">
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">{ikon}</span>{teks}
              </button>
            ))}
          </div>
        )}
      </div>

      <form className="border-t border-air-200 p-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); kirim(isi); }}>
        <label htmlFor="fabTanya" className="sr-only">Tulis pertanyaan</label>
        <input id="fabTanya" ref={input} type="text" maxLength={500} autoComplete="off" value={isi} onChange={(e) => setIsi(e.target.value)} placeholder="Tulis pertanyaan…"
          className="flex-1 min-w-0 text-[13px] bg-air-50 border border-air-300 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-teal-500" />
        <button type="submit" disabled={sibuk} aria-label="Kirim pertanyaan" className="shrink-0 inline-flex items-center px-3.5 rounded-xl bg-teal-500 hover:bg-teal-600 disabled:opacity-60 text-white">
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">send</span>
        </button>
      </form>
      <p className="px-4 pb-2.5 -mt-1 text-[10.5px] text-deep-400">Darurat? Jangan menunggu jawaban, telepon <a href="tel:117" className="font-bold text-rose-600">117</a>. Keputusan mengungsi ikuti arahan kader &amp; BPBD.</p>
    </>
  );
}
