'use client';
/**
 * Foto laporan hambatan: buka kamera HP (kamera belakang) atau pilih dari galeri.
 * Foto diperkecil di HP sebelum dikirim (sisi terpanjang maks. 1280 px, JPEG), supaya hemat kuota.
 */
import { useRef, useState } from 'react';

const SISI_MAKS = 1280;

async function perkecil(file) {
  const gambar = await new Promise((ok, gagal) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); ok(img); };
    img.onerror = () => { URL.revokeObjectURL(url); gagal(new Error('Foto tidak bisa dibuka.')); };
    img.src = url;
  });
  const skala = Math.min(1, SISI_MAKS / Math.max(gambar.naturalWidth, gambar.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.round(gambar.naturalWidth * skala);
  c.height = Math.round(gambar.naturalHeight * skala);
  c.getContext('2d').drawImage(gambar, 0, 0, c.width, c.height);
  for (const q of [0.75, 0.6, 0.45]) {
    const data = c.toDataURL('image/jpeg', q);
    if (data.length < 900 * 1024) return data; // ±650 KB setelah base64 dibuka
  }
  throw new Error('Foto terlalu besar. Coba ambil ulang.');
}

export default function AmbilFoto({ nilai, onUbah }) {
  const kamera = useRef(null);
  const galeri = useRef(null);
  const [info, setInfo] = useState(null);

  const pilih = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) { setInfo('File yang dipilih bukan foto.'); return; }
    setInfo('Menyiapkan foto…');
    try { onUbah(await perkecil(file)); setInfo(null); } catch (err) { setInfo(err.message); }
  };

  return (
    <div>
      <span className="block text-[12px] font-semibold text-deep-600 mb-1">Foto hambatan <span className="text-rose-500">*</span></span>
      {nilai ? (
        <div className="relative">
          <img src={nilai} alt="Foto hambatan yang akan dikirim" className="w-full max-h-48 object-cover rounded-lg border border-air-300" />
          <button type="button" onClick={() => onUbah('')} className="absolute top-2 right-2 px-2.5 py-1 rounded-md bg-white/90 text-[12px] font-semibold text-rose-600 shadow">Hapus foto</button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => kamera.current?.click()} className="py-3 rounded-lg bg-teal-500 hover:bg-teal-600 text-white text-[13px] font-bold inline-flex items-center justify-center gap-1.5">
            <span className="material-symbols-outlined text-[19px]" aria-hidden="true">photo_camera</span>Buka kamera
          </button>
          <button type="button" onClick={() => galeri.current?.click()} className="py-3 rounded-lg border border-air-300 hover:bg-air-50 text-deep-700 text-[13px] font-bold inline-flex items-center justify-center gap-1.5">
            <span className="material-symbols-outlined text-[19px]" aria-hidden="true">photo_library</span>Dari galeri
          </button>
        </div>
      )}
      <input ref={kamera} type="file" accept="image/*" capture="environment" className="hidden" onChange={pilih} aria-label="Ambil foto dengan kamera" />
      <input ref={galeri} type="file" accept="image/*" className="hidden" onChange={pilih} aria-label="Pilih foto dari galeri" />
      {info && <p className="mt-1 text-[11.5px] text-deep-500" aria-live="polite">{info}</p>}
    </div>
  );
}
