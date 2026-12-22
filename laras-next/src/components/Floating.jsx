'use client';
/**
 * Tombol mengambang di pojok kanan bawah (pindahan partials/floating.blade.php):
 *   - Telepon darurat : menu nomor yang bisa langsung ditelepon
 *   - Tanya LARAS     : chatbot langsung di pop-up. Link mana pun ke "#tanya-laras" juga membuka pop-up ini.
 */
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import PanelObrolan from './chatbot/PanelObrolan';
import { LARAS } from '@/lib/laras';

const K = LARAS.kontak;

export default function Floating() {
  const [open, setOpen] = useState(null); // 'call' | 'chat' | null
  const wrap = useRef(null);

  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && setOpen(null);
    const luar = (e) => { if (wrap.current && !wrap.current.contains(e.target)) setOpen((o) => (o === 'call' ? null : o)); };
    // link "#tanya-laras" (beranda, footer) membuka pop-up chat, tidak pindah halaman
    const tautan = (e) => {
      const a = e.target.closest?.('a[href$="#tanya-laras"]');
      if (!a) return;
      e.preventDefault();
      setOpen('chat');
    };
    document.addEventListener('keydown', esc);
    document.addEventListener('click', luar);
    document.addEventListener('click', tautan);
    if (window.location.hash === '#tanya-laras') {
      setOpen('chat');
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    return () => { document.removeEventListener('keydown', esc); document.removeEventListener('click', luar); document.removeEventListener('click', tautan); };
  }, []);

  const toggle = (k) => setOpen((o) => (o === k ? null : k));

  return (
    <div ref={wrap} className="fixed z-[1100] right-4 bottom-4 sm:right-6 sm:bottom-6 flex flex-col items-end gap-3">
      {/* PANEL TELEPON DARURAT (mengikuti kontak resmi BPBD Provinsi Jawa Timur) */}
      <div data-open={open === 'call'} role="dialog" aria-label="Kontak Darurat"
        className="fab-panel absolute bottom-0 right-[68px] sm:right-[72px] w-[min(320px,calc(100vw-96px))] bg-white border border-air-300 rounded-2xl shadow-float overflow-hidden">
        <div className="px-4 pt-3 pb-3.5 bg-rose-600 text-white">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[12px] font-bold uppercase tracking-wide leading-snug">Keadaan darurat?<br />Hubungi layanan setempat</p>
            <button type="button" onClick={() => setOpen(null)} className="w-7 h-7 -mr-1 rounded-lg hover:bg-white/15 inline-flex items-center justify-center" aria-label="Tutup Kontak Darurat">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
            </button>
          </div>
          <a href={K.darurat.tel} className="mt-1 flex items-center gap-2.5 hover:opacity-90">
            <span className="material-symbols-outlined text-[30px]" aria-hidden="true">call</span>
            <span className="font-heading font-extrabold text-[2.4rem] leading-none">{K.darurat.nomor}</span>
          </a>
          <p className="mt-1 text-[11px] text-rose-100">Ketersediaan layanan mengikuti kabupaten / kota.</p>
        </div>
        <div className="p-2.5 space-y-2 max-h-[55vh] overflow-y-auto">
          <div className="rounded-xl border border-air-300 p-2.5">
            <p className="text-[11.5px] font-bold text-deep-800">Pusdalops PB BPBD Jatim · WhatsApp</p>
            {K.pusdalops_wa.map((wa, i) => (
              <div key={wa.nomor}>
                {i > 0 && <p className="text-[10.5px] text-deep-400 my-0.5">atau</p>}
                <a href={wa.wa} target="_blank" rel="noopener" className="mt-1 flex items-center gap-2 text-[13.5px] font-bold text-deep-900 hover:text-teal-700">
                  <span className="material-symbols-outlined text-[18px] text-rose-600" aria-hidden="true">chat</span>{wa.nomor}
                </a>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-air-300 p-2.5">
            <p className="text-[11.5px] font-bold text-deep-800">{K.bpbd_kab.nama}</p>
            <a href={K.bpbd_kab.pusdalops_tel} className="mt-1 flex items-center justify-between gap-2 text-[13px] hover:text-teal-700">
              <span className="text-deep-500 text-[11.5px]">Pusdalops</span><span className="font-bold text-deep-900">{K.bpbd_kab.pusdalops}</span>
            </a>
            <a href={K.bpbd_kab.tel} className="mt-0.5 flex items-center justify-between gap-2 text-[13px] hover:text-teal-700">
              <span className="text-deep-500 text-[11.5px]">Kantor</span><span className="font-bold text-deep-900">{K.bpbd_kab.telp}</span>
            </a>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <a href={K.darurat_umum.tel} className="rounded-xl border border-air-300 hover:bg-air-100 p-2.5">
              <span className="block text-[11px] text-deep-500">Darurat umum</span>
              <span className="block text-[14px] font-bold text-deep-900">{K.darurat_umum.nomor}</span>
            </a>
            <a href={K.kader.tel} className="rounded-xl border border-air-300 hover:bg-air-100 p-2.5">
              <span className="block text-[11px] text-deep-500">Kader / posko desa</span>
              <span className="block text-[12.5px] font-bold text-deep-900 whitespace-nowrap">{K.kader.nomor}</span>
            </a>
          </div>
        </div>
        <Link href="/kontak-darurat" className="flex items-center justify-between px-4 py-2.5 border-t border-air-200 bg-air-50 hover:bg-air-100 text-[12.5px] font-semibold text-teal-700">
          Alamat &amp; informasi kontak<span aria-hidden="true">→</span>
        </Link>
      </div>

      {/* PANEL CHAT: Tanya LARAS */}
      <div data-open={open === 'chat'} role="dialog" aria-label="Chatbot Tanya LARAS"
        className="fab-panel fixed sm:absolute inset-x-3 bottom-[152px] sm:inset-x-auto sm:bottom-[136px] sm:right-0 sm:w-[390px] h-[min(560px,calc(100dvh-180px))] bg-white border border-air-300 rounded-2xl shadow-float flex flex-col overflow-hidden">
        <PanelObrolan buka={open === 'chat'} onTutup={() => setOpen(null)} />
      </div>

      <button type="button" onClick={() => toggle('call')} className="fab fab-img fab-call" aria-expanded={open === 'call'} aria-label="Telepon Darurat 117" title="Telepon Darurat 117">
        <img src="/images/icons/telepon.png" alt="" className="fab-ikon" />
        <span className="fab-tutup material-symbols-outlined text-[26px]" aria-hidden="true">close</span>
      </button>
      <button type="button" onClick={() => toggle('chat')} className="fab fab-img" aria-expanded={open === 'chat'} aria-label="Tanya LARAS" title="Tanya LARAS">
        <img src="/images/icons/chat.png" alt="" className="fab-ikon" />
        <span className="fab-tutup material-symbols-outlined text-[26px]" aria-hidden="true">close</span>
      </button>
    </div>
  );
}
