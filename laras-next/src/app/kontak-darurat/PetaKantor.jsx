'use client';
import { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';

/** Peta kecil lokasi kantor BPBD (Leaflet + OpenStreetMap). Leaflet hanya jalan di browser. */
export default function PetaKantor({ lat, lng, nama }) {
  const el = useRef(null);

  useEffect(() => {
    let map;
    let batal = false;
    import('leaflet').then(({ default: L }) => {
      if (batal || !el.current) return;
      L.Icon.Default.mergeOptions({
        iconUrl: '/leaflet/marker-icon.png', iconRetinaUrl: '/leaflet/marker-icon-2x.png', shadowUrl: '/leaflet/marker-shadow.png',
      });
      map = L.map(el.current, { scrollWheelZoom: false }).setView([lat, lng], 16);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(map);
      L.marker([lat, lng]).addTo(map).bindPopup(nama);
    });
    return () => { batal = true; map?.remove(); };
  }, [lat, lng, nama]);

  return <div ref={el} className="mt-4 rounded-xl border border-air-300 overflow-hidden h-[260px] z-0" role="img" aria-label={`Peta lokasi kantor ${nama}`} />;
}
