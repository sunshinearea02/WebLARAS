'use client';
/**
 * Halaman Pemantauan & Evakuasi (bagian interaktif). Alurnya dibaca dari atas ke bawah:
 *   1. Kondisi sekarang  : ringkasan status + pilih desa
 *   2. Peta              : titik pantau, posko, rute evakuasi, laporan jalan
 *   3. Titik pantau      : penjelasan tiap titik dalam bahasa awam
 *   4. Hambatan jalan    : laporan warga + form lapor
 *   5. Langkah evakuasi  : apa yang dilakukan saat Bahaya + daftar posko (hanya warga)
 * Tombol + di peta: warga langsung melapor hambatan (wajib foto, lokasi dari GPS atau ketuk peta).
 * Admin & kader yang login mendapat menu: lapor hambatan, tambah posko, tambah node. Pop-up node/posko
 * untuk petugas juga punya tombol Edit lokasi / Nonaktifkan posko.
 * Logika peta sama dengan resources/views/peta-evakuasi.blade.php.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import { Reveal } from '@/components/home/Motion';
import KelolaPeta, { isianNode, nodeBaru, poskoBaru } from './KelolaPeta';
import AmbilFoto from './AmbilFoto';
import { nonaktifkanPosko, verifikasiLaporan, hapusLaporan } from '@/app/peta-evakuasi/actions';
import GulirKeHash from '@/components/GulirKeHash';
import {
  RANK, RADIUS_M, nodeState, effStatus, statusColor, esc, nodeInfo, nodePopupHtml, angkaNode, TINDAKAN_PETUGAS, nodeIconHtml, SEV_DOT, PRED_WARNA,
  JENIS_HAMBATAN, hazardImage, hazardPopup, poskoPopup, POSISI_SAYA, JALAN_PERBAIKAN, RUTE_VIA, RUTE_URL, menitJalan,
  PIN_SAYA_SVG, LEGENDA_HTML, STATUS_INFO,
} from './petaUtil';

const DOT = { AMAN: 'bg-emerald-500', WASPADA: 'bg-amber-500', BAHAYA: 'bg-rose-500' };
const PILL = { AMAN: 'bg-emerald-50 text-emerald-700', WASPADA: 'bg-amber-50 text-amber-700', BAHAYA: 'bg-rose-50 text-rose-700' };

const FORM_KOSONG = { type: JENIS_HAMBATAN[0][0], lat: '', lng: '', desc: '', reporter_name: '', foto: '' };

const PERBAIKAN = JALAN_PERBAIKAN.map((j, i) => ({
  id: 'perbaikan-' + (i + 1), type: 'Perbaikan Jalan', lat: j.lat, lng: j.lng, status: 'terverifikasi', pelapor: 'Data peta LARAS',
  desc: 'Jalan sedang diperbaiki dan tidak bisa dilewati. Rute evakuasi dialihkan.', tetap: true,
}));

const LANGKAH = [
  ['notifications_active', 'Terima peringatan', 'Pesan WhatsApp dari LARAS dan arahan kader, atau warna titik di peta berubah menjadi merah.'],
  ['backpack', 'Bawa tas siaga', 'Dokumen penting, obat, senter, dan air minum. Dahulukan lansia, anak, dan penyandang disabilitas.'],
  ['route', 'Ikuti garis biru', 'Jalan kaki lewat rute evakuasi di peta. Hindari jalan yang dilaporkan tertutup.'],
  ['how_to_reg', 'Lapor di posko', 'Daftarkan diri dan keluarga di posko supaya kader tahu siapa yang sudah aman.'],
];

/** Deretan tombol pilih desa untuk daftar (Semua + tiap desa). */
function PilihDesa({ daftar, nilai, set, label }) {
  return (
    <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label={label}>
      {['Semua', ...daftar].map((d) => {
        const on = nilai === d;
        return (
          <button key={d} type="button" role="tab" aria-selected={on} onClick={() => set(d)}
            className={`px-3 py-1.5 rounded-full text-[12.5px] font-semibold transition ${on ? 'bg-teal-500 text-white' : 'bg-white border border-air-300 text-deep-700 hover:border-teal-500'}`}>
            {d === 'Semua' ? 'Semua desa' : d === 'Lainnya' ? 'Tanpa desa' : d}
          </button>
        );
      })}
    </div>
  );
}

function jarakM(a, b) {
  const R = 6371000, r = Math.PI / 180;
  const dLat = (b[0] - a[0]) * r, dLng = (b[1] - a[1]) * r;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export default function PetaEvakuasi({ initialNodes, posko: poskoAwal, initialHazards, jenisPosko, stasiun, center, zoom, urlCheckin, wilayah, petugas = null }) {
  const [nodes, setNodes] = useState(initialNodes);
  const [posko, setPosko] = useState(poskoAwal);
  const [hazards, setHazards] = useState(initialHazards);
  const [selDesa, setSelDesa] = useState('Semua');
  const [diperbarui, setDiperbarui] = useState(null);
  const [hint, setHint] = useState(null);          // { title, text }
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(FORM_KOSONG);
  const [gpsInfo, setGpsInfo] = useState(null);
  const [menuPlus, setMenuPlus] = useState(false);
  const [kelola, setKelola] = useState(null);     // form node / posko petugas: { jenis, data }
  const [kirim, setKirim] = useState(false);
  const [pesan, setPesan] = useState(null);        // { ok, title, text }
  const [ruteInfo, setRuteInfo] = useState(null);

  const el = useRef(null);
  const M = useRef({});                             // L, map, layer penanda
  const disentuh = useRef(false);
  const jp = useCallback((p) => jenisPosko[p.jenis] || jenisPosko.evakuasi, [jenisPosko]);

  const semuaHambatan = useMemo(() => [...hazards, ...PERBAIKAN], [hazards]);
  const mapNodes = useMemo(() => nodes.filter((n) => Number.isFinite(parseFloat(n.lat)) && Number.isFinite(parseFloat(n.lng))), [nodes]);

  // ===== Kelompok desa =====
  const desaGroups = useMemo(() => {
    const g = {};
    nodes.forEach((n) => { const k = n.desa || 'Lainnya'; (g[k] = g[k] || []).push(n); });
    return Object.keys(g).sort((a, b) => (a === 'Lainnya' ? 1 : b === 'Lainnya' ? -1 : a.localeCompare(b)))
      .map((name) => {
        const f = g[name].map(nodeState).filter((s) => RANK[s]).sort((a, b) => RANK[b] - RANK[a]);
        return { name, nodes: g[name], status: f[0] || 'UNKNOWN' };
      });
  }, [nodes]);

  const nodesTampil = selDesa === 'Semua' ? nodes : nodes.filter((n) => (n.desa || 'Lainnya') === selDesa);
  // Daftar titik & daftar posko punya pilihan desa sendiri (awalnya ikut desa yang dipilih di atas)
  const [desaNode, setDesaNode] = useState('Semua');
  const [desaPosko, setDesaPosko] = useState('Semua');
  useEffect(() => { setDesaNode(selDesa); setDesaPosko(selDesa); }, [selDesa]);
  const namaDesa = useMemo(() => desaGroups.map((d) => d.name), [desaGroups]);
  const daftarNode = desaNode === 'Semua' ? nodes : nodes.filter((n) => (n.desa || 'Lainnya') === desaNode);

  const ringkas = useMemo(() => {
    const r = { BAHAYA: 0, WASPADA: 0, AMAN: 0, LAIN: 0 };
    nodesTampil.forEach((n) => { const s = nodeState(n); r[RANK[s] ? s : 'LAIN']++; });
    return r;
  }, [nodesTampil]);

  const hazardPlace = useCallback((h) => {
    const p = [Number(h.lat), Number(h.lng)];
    let best = null, d = Infinity;
    mapNodes.forEach((n) => { const dist = jarakM(p, [parseFloat(n.lat), parseFloat(n.lng)]); if (dist < d) { d = dist; best = n; } });
    if (!best) return { desa: 'Lainnya', text: p[0].toFixed(5) + ', ' + p[1].toFixed(5) };
    return { desa: best.desa || 'Lainnya', text: '±' + (Math.round(d / 10) * 10) + ' m dari ' + (best.node_name || best.node_code) + (best.desa ? ', Desa ' + best.desa : '') };
  }, [mapNodes]);

  const hambatanTampil = useMemo(() => {
    const semua = semuaHambatan.map((h) => ({ ...h, place: hazardPlace(h) }));
    const list = selDesa === 'Semua' ? semua : semua.filter((h) => h.place.desa === selDesa);
    return list.sort((a, b) => (a.status === 'terverifikasi') - (b.status === 'terverifikasi'));
  }, [semuaHambatan, hazardPlace, selDesa]);

  // ===== Bingkai peta mengikuti desa yang dipilih =====
  const bingkai = useCallback(() => {
    const { L, map } = M.current;
    if (!map) return;
    const pilih = selDesa === 'Semua' ? mapNodes : mapNodes.filter((n) => (n.desa || 'Lainnya') === selDesa);
    const pts = pilih.map((n) => [parseFloat(n.lat), parseFloat(n.lng)]);
    if (selDesa === 'Semua') posko.forEach((p) => pts.push([p.lat, p.lng]));
    if (pts.length > 1) map.fitBounds(L.latLngBounds(pts), { padding: [40, 40], maxZoom: 17 });
    else if (pts.length === 1) map.setView(pts[0], 17);
  }, [selDesa, mapNodes, posko]);

  // ===== Buat peta sekali =====
  useEffect(() => {
    let batal = false;
    import('leaflet').then(({ default: L }) => {
      if (batal || !el.current || M.current.map) return;
      const map = L.map(el.current, { scrollWheelZoom: false }).setView(center, zoom);
      M.current = { L, map, nodeMarkers: {}, nodeCircles: {}, hazardMarkers: {} };
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', maxZoom: 19,
      }).addTo(map);
      map.on('focus', () => map.scrollWheelZoom.enable());
      ['pointerdown', 'wheel', 'touchstart', 'keydown'].forEach((ev) =>
        el.current.addEventListener(ev, () => { disentuh.current = true; }, { once: true, passive: true }));

      // Posko (penandanya dibuat ulang tiap daftar posko berubah, lihat efek di bawah)
      M.current.lapisPosko = L.layerGroup().addTo(map);

      // Stasiun utama
      if (stasiun) {
        L.marker([stasiun.lat, stasiun.lng], {
          icon: L.icon({ iconUrl: '/images/icons/stasiun.svg', iconSize: [36, 36], iconAnchor: [18, 18], popupAnchor: [0, -18] }), zIndexOffset: 800,
        }).addTo(map).bindPopup(`<div style="font-family:Inter,sans-serif;min-width:180px"><p style="font-weight:700;font-size:13px;margin:0 0 2px;color:#6d28d9">${esc(stasiun.nama)}</p><p style="font-size:11px;color:#64748b;margin:0 0 4px">${esc(stasiun.lokasi)}</p><p style="font-size:11px;color:#334155;margin:0">${esc(stasiun.ket)}</p></div>`);
      }

      // Posisi saya
      L.marker(POSISI_SAYA, {
        icon: L.divIcon({
          className: '',
          html: `<div style="position:relative;width:34px;height:46px"><span class="posisi-saya-ring"></span>${PIN_SAYA_SVG}<span style="position:absolute;left:38px;top:6px;white-space:nowrap;font:700 11px Inter,sans-serif;color:#0f172a;background:rgba(255,255,255,.92);padding:1px 6px;border-radius:6px;box-shadow:0 1px 2px rgba(0,0,0,.2)">Posisi Anda</span></div>`,
          iconSize: [34, 46], iconAnchor: [17, 43], popupAnchor: [0, -40],
        }),
        zIndexOffset: 1200,
      }).addTo(map).bindPopup(`<div style="font-family:Inter,sans-serif;min-width:170px"><p style="font-weight:700;font-size:13px;margin:0 0 2px;color:#be185d">Posisi Anda saat ini</p><p style="font-size:11px;color:#64748b;margin:0">${POSISI_SAYA[0].toFixed(6)}, ${POSISI_SAYA[1].toFixed(6)}</p></div>`);

      // Tombol "+" lapor jalan
      const Plus = L.Control.extend({
        options: { position: 'topright' },
        onAdd() {
          const c = L.DomUtil.create('div', 'leaflet-control lapor-plus-wrap');
          const b = L.DomUtil.create('a', 'lapor-plus-btn', c);
          b.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">add</span>';
          b.href = '#'; b.title = petugas ? 'Tambah laporan, posko, atau node' : 'Laporkan hambatan / penutupan jalan'; b.setAttribute('aria-label', b.title);
          L.DomEvent.disableClickPropagation(c);
          L.DomEvent.on(b, 'click', (e) => { L.DomEvent.preventDefault(e); window.dispatchEvent(new Event('laras:plus')); });
          return c;
        },
      });
      map.addControl(new Plus());

      // Legenda
      const Legenda = L.Control.extend({
        options: { position: 'topright' },
        onAdd() {
          const wrap = L.DomUtil.create('div', 'leaflet-control legenda-wrap');
          const panel = L.DomUtil.create('div', 'legenda-panel', wrap);
          panel.innerHTML = LEGENDA_HTML;
          const btn = L.DomUtil.create('a', 'legenda-btn', wrap);
          btn.href = '#'; btn.title = 'Arti simbol di peta'; btn.setAttribute('aria-label', 'Tampilkan legenda peta');
          btn.innerHTML = '<img src="/images/icons/peta.png" alt="">';
          L.DomEvent.disableClickPropagation(wrap);
          L.DomEvent.disableScrollPropagation(wrap);
          L.DomEvent.on(btn, 'click', (e) => { L.DomEvent.preventDefault(e); panel.classList.toggle('terbuka'); });
          L.DomEvent.on(panel.querySelector('.legenda-tutup'), 'click', () => panel.classList.remove('terbuka'));
          return wrap;
        },
      });
      map.addControl(new Legenda());

      M.current.lapisRute = L.layerGroup().addTo(map);
      setDiperbarui(new Date());
      window.dispatchEvent(new Event('laras:peta-siap'));
    });
    return () => { batal = true; M.current.map?.remove(); M.current = {}; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ===== Titik pantau: buat / perbarui penanda setiap data berubah =====
  const [siap, setSiap] = useState(false);
  useEffect(() => {
    const f = () => setSiap(true);
    window.addEventListener('laras:peta-siap', f);
    return () => window.removeEventListener('laras:peta-siap', f);
  }, []);

  useEffect(() => {
    const { L, map, nodeMarkers, nodeCircles } = M.current;
    if (!siap || !map) return;
    const circleStyle = (n) => { const c = statusColor(effStatus(n)); return { color: c, weight: 1.5, fillColor: c, fillOpacity: 0.12, dashArray: nodeState(n) === 'OFFLINE' ? '4 4' : null }; };
    const icon = (n) => L.divIcon({ className: '', html: nodeIconHtml(n), iconSize: [22, 22], iconAnchor: [11, 11], popupAnchor: [0, -12] });
    mapNodes.forEach((n) => {
      const pos = [parseFloat(n.lat), parseFloat(n.lng)];
      const z = effStatus(n) === 'BAHAYA' ? 1000 : 500;
      if (nodeMarkers[n.id]) {
        nodeMarkers[n.id].setLatLng(pos).setIcon(icon(n)).setZIndexOffset(z).setPopupContent(nodePopupHtml(n, petugas));
        nodeCircles[n.id].setLatLng(pos).setStyle(circleStyle(n)).setPopupContent(nodePopupHtml(n, petugas));
      } else {
        nodeCircles[n.id] = L.circle(pos, { radius: RADIUS_M, ...circleStyle(n) }).addTo(map).bindPopup(nodePopupHtml(n, petugas), { maxWidth: 260 });
        nodeMarkers[n.id] = L.marker(pos, { icon: icon(n), zIndexOffset: z }).addTo(map).bindPopup(nodePopupHtml(n, petugas), { maxWidth: 260 });
      }
    });
  }, [siap, mapNodes]);

  // ===== Posko =====
  useEffect(() => {
    const { L, map, lapisPosko } = M.current;
    if (!siap || !map || !lapisPosko) return;
    lapisPosko.clearLayers();
    M.current.poskoMarkers = {};
    posko.forEach((p) => {
      M.current.poskoMarkers[String(p.id)] = L.marker([p.lat, p.lng], { icon: L.icon({ iconUrl: jp(p).ikon, iconSize: [38, 38], iconAnchor: [19, 19], popupAnchor: [0, -20], className: 'posko-marker' }) })
        .addTo(lapisPosko).bindPopup(poskoPopup(p, jp(p), urlCheckin, !!petugas), { maxWidth: 270 });
    });
  }, [siap, posko, jp, urlCheckin, petugas]);

  // ===== Hambatan jalan =====
  useEffect(() => {
    const { L, map, hazardMarkers } = M.current;
    if (!siap || !map) return;
    const ada = new Set();
    semuaHambatan.forEach((h) => {
      ada.add(String(h.id));
      const tanda = h.status + (petugas ? ':p' : '');
      if (hazardMarkers[h.id]?._tanda === tanda) return;
      if (hazardMarkers[h.id]) map.removeLayer(hazardMarkers[h.id]);
      hazardMarkers[h.id] = L.marker([h.lat, h.lng], {
        icon: L.icon({ iconUrl: hazardImage(h.type), iconSize: [32, 32], iconAnchor: [16, 16], popupAnchor: [0, -16] }),
        opacity: h.status === 'terverifikasi' ? 1 : 0.75, zIndexOffset: 700,
      }).addTo(map).bindPopup(hazardPopup(h, !!petugas));
      hazardMarkers[h.id]._tanda = tanda;
    });
    Object.keys(hazardMarkers).forEach((id) => { if (!ada.has(id)) { map.removeLayer(hazardMarkers[id]); delete hazardMarkers[id]; } });
  }, [siap, semuaHambatan, petugas]);

  // ===== Rute evakuasi dari posisi saya ke posko terdekat (lewat titik bantu, menghindari perbaikan jalan) =====
  useEffect(() => {
    const { L, map, lapisRute } = M.current;
    if (!siap || !map || !posko.length) return;
    let batal = false;
    const ruteMelalui = async (daftar) => {
      const koordinat = daftar.map((t) => `${t[1]},${t[0]}`).join(';');
      const res = await fetch(`${RUTE_URL}${koordinat}?overview=full&geometries=geojson`);
      const d = await res.json();
      if (!res.ok || d.code !== 'Ok' || !d.routes?.length) throw new Error('rute tidak ditemukan');
      const titik = [daftar[0], ...d.routes[0].geometry.coordinates.map(([x, y]) => [y, x]), daftar[daftar.length - 1]];
      let jarak = 0;
      for (let i = 1; i < titik.length; i++) jarak += map.distance(titik[i - 1], titik[i]);
      return { titik, jarak };
    };
    (async () => {
      const hasil = await Promise.all(posko.map((p) => ruteMelalui([POSISI_SAYA, ...RUTE_VIA, [p.lat, p.lng]]).then((r) => ({ ...r, p })).catch(() => null)));
      if (batal) return;
      const ok = hasil.filter(Boolean);
      let pilih, cadangan = false;
      if (ok.length) pilih = ok.reduce((x, y) => (y.jarak < x.jarak ? y : x));
      else {
        const akhir = RUTE_VIA[RUTE_VIA.length - 1];
        const p = posko.reduce((x, y) => (map.distance(akhir, [y.lat, y.lng]) < map.distance(akhir, [x.lat, x.lng]) ? y : x));
        const titik = [POSISI_SAYA, ...RUTE_VIA, [p.lat, p.lng]];
        let jarak = 0;
        for (let i = 1; i < titik.length; i++) jarak += map.distance(titik[i - 1], titik[i]);
        pilih = { p, titik, jarak }; cadangan = true;
      }
      const meter = Math.round(pilih.jarak / 10) * 10;
      setRuteInfo({ posko: pilih.p.nama, meter, menit: menitJalan(pilih.jarak), cadangan });
      const info = `<div style="font-family:Inter,sans-serif;min-width:190px"><p style="font-weight:700;font-size:13px;margin:0 0 4px">Rute evakuasi</p><p style="font-size:12px;margin:0"><b style="color:#be185d">Posisi Anda</b> &rarr; <b>${esc(pilih.p.nama)}</b></p><p style="font-size:11px;color:#475569;margin:6px 0 0">${cadangan ? 'Garis lurus (rute jalan belum tersedia)' : 'Lewat jalan, jalan kaki'}: ±${meter} m, ±${menitJalan(pilih.jarak)} menit</p><p style="font-size:11px;color:#b45309;margin:4px 0 0">Menghindari ${JALAN_PERBAIKAN.length} titik perbaikan jalan.</p></div>`;
      lapisRute.clearLayers();
      L.polyline(pilih.titik, { color: '#ffffff', weight: 8, opacity: 0.9 }).addTo(lapisRute);
      L.polyline(pilih.titik, { color: '#2563eb', weight: 5, opacity: 0.95, dashArray: cadangan ? '6, 8' : '10, 8' }).addTo(lapisRute).bindPopup(info);
    })();
    return () => { batal = true; };
  }, [siap, posko]);

  // Bingkai ulang saat desa berganti (atau ukuran peta berubah sebelum pengguna menyentuh peta)
  useEffect(() => { if (siap) bingkai(); }, [siap, selDesa]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!siap || !window.ResizeObserver) return;
    const ro = new ResizeObserver(() => { M.current.map?.invalidateSize(); if (!disentuh.current) bingkai(); });
    ro.observe(el.current);
    return () => ro.disconnect();
  }, [siap, bingkai]);

  // ===== Data terbaru tiap 30 detik =====
  useEffect(() => {
    const t = setInterval(() => {
      fetch('/api/nodes-now', { headers: { Accept: 'application/json' } })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (d && Array.isArray(d.nodes)) { setNodes(d.nodes); setDiperbarui(new Date()); } })
        .catch(() => {});
    }, 30000);
    return () => clearInterval(t);
  }, []);

  // ===== Desa dari ?desa= atau pilihan terakhir =====
  useEffect(() => {
    const q = new URLSearchParams(location.search).get('desa');
    let saved = null;
    try { saved = localStorage.getItem('larasDesaPeta'); } catch { /* */ }
    const cari = [q, saved].find((c) => c && (c === 'Semua' || desaGroups.some((d) => d.name.toLowerCase() === c.toLowerCase())));
    if (cari && cari !== 'Semua') setSelDesa(desaGroups.find((d) => d.name.toLowerCase() === cari.toLowerCase()).name);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const pilihDesa = (name) => {
    setSelDesa(name);
    try { localStorage.setItem('larasDesaPeta', name); } catch { /* */ }
  };

  // ===== Fokus ke penanda =====
  const fokus = (marker) => {
    const { map } = M.current;
    if (!marker || !map) return;
    disentuh.current = true;
    document.getElementById('peta')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    map.flyTo(marker.getLatLng(), Math.max(map.getZoom(), 17), { duration: 0.6 });
    setTimeout(() => marker.openPopup(), 650);
  };

  // ===== Pilih titik di peta untuk laporan jalan =====
  const pilihTitik = useCallback(() => {
    const { map } = M.current;
    if (!map) return;
    setModal(false);
    setHint({ title: 'Pilih titik hambatan', text: 'Ketuk lokasi jalan yang terhambat. Form laporan akan terbuka lagi.' });
    document.getElementById('peta')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const h = (e) => {
      M.current.pick = null;
      setHint(null);
      setForm((f) => ({ ...f, lat: e.latlng.lat.toFixed(6), lng: e.latlng.lng.toFixed(6) }));
      setModal(true);
    };
    if (M.current.pick) map.off('click', M.current.pick);
    M.current.pick = h;
    map.once('click', h);
  }, []);
  const batalPilih = () => {
    const { map, pick } = M.current;
    if (map && pick) map.off('click', pick);
    M.current.pick = null;
    hint?.onBatal?.();
    setHint(null);
  };
  /** Petugas: ketuk peta untuk mengisi koordinat node / posko. */
  const pilihPeta = useCallback((judul, onPilih, onBatal) => {
    const { map } = M.current;
    if (!map) return;
    setHint({ title: judul, text: 'Ketuk lokasinya di peta. Form akan terbuka lagi dengan koordinat itu.', onBatal });
    document.getElementById('peta')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const h = (e) => {
      M.current.pick = null;
      setHint(null);
      onPilih(e.latlng.lat.toFixed(6), e.latlng.lng.toFixed(6));
    };
    if (M.current.pick) map.off('click', M.current.pick);
    M.current.pick = h;
    map.once('click', h);
  }, []);

  // ===== Lapor hambatan: lokasi otomatis dari GPS HP =====
  const ambilGps = useCallback(() => {
    if (!navigator.geolocation) { setGpsInfo('Perangkat ini tidak mendukung GPS. Pilih titik di peta.'); return; }
    setGpsInfo('Mengambil lokasi Anda…');
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setForm((f) => ({ ...f, lat: p.coords.latitude.toFixed(6), lng: p.coords.longitude.toFixed(6) }));
        setGpsInfo(`Lokasi dari GPS (akurasi ±${Math.round(p.coords.accuracy)} m). Pastikan Anda berada di dekat hambatan.`);
      },
      (e) => setGpsInfo(e.code === 1 ? 'Izin lokasi ditolak. Izinkan lokasi di browser, atau pilih titik di peta.' : 'Lokasi GPS belum didapat. Pilih titik di peta.'),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 },
    );
  }, []);
  const bukaLaporan = useCallback(() => {
    setMenuPlus(false);
    setModal(true);
    setForm((f) => { if (!f.lat) ambilGps(); return f; });
  }, [ambilGps]);

  // ===== Tombol + di peta =====
  useEffect(() => {
    const f = () => (petugas ? setMenuPlus((x) => !x) : bukaLaporan());
    window.addEventListener('laras:plus', f);
    return () => window.removeEventListener('laras:plus', f);
  }, [petugas, bukaLaporan]);

  const desaList = useMemo(() => [...new Set(nodes.map((n) => (n.desa || '').trim()).filter(Boolean))].sort(), [nodes]);
  const tengahPeta = () => {
    const c = M.current.map?.getCenter();
    return c ? [c.lat.toFixed(6), c.lng.toFixed(6)] : ['', ''];
  };

  // ===== Tombol petugas di dalam pop-up (Edit lokasi node, Nonaktifkan posko) =====
  useEffect(() => {
    if (!petugas) return;
    const f = async (e) => {
      const ed = e.target.closest('[data-edit-node]');
      if (ed) {
        const n = nodes.find((x) => String(x.id) === ed.dataset.editNode);
        if (n) { M.current.map?.closePopup(); setKelola({ jenis: 'node', data: isianNode(n) }); }
        return;
      }
      const vl = e.target.closest('[data-verif-laporan], [data-hapus-laporan]');
      if (vl) {
        const hapus = vl.hasAttribute('data-hapus-laporan');
        const id = hapus ? vl.dataset.hapusLaporan : vl.dataset.verifLaporan;
        if (hapus && !confirm('Hapus laporan ini dari peta? Laporan yang dihapus tidak bisa dikembalikan.')) return;
        M.current.map?.closePopup();
        try {
          const r = await (hapus ? hapusLaporan(id) : verifikasiLaporan(id));
          if (r.hazards) setHazards(r.hazards);
          setPesan({ ok: r.ok, title: r.ok ? (hapus ? 'Laporan dihapus' : 'Laporan diverifikasi') : 'Belum berhasil', text: r.pesan });
        } catch { setPesan({ ok: false, title: 'Belum berhasil', text: 'Periksa koneksi lalu coba lagi.' }); }
        return;
      }
      const na = e.target.closest('[data-nonaktif-posko]');
      if (na) {
        const p = posko.find((x) => String(x.id) === na.dataset.nonaktifPosko);
        if (!p || !confirm(`Nonaktifkan ${p.nama}? Posko tidak tampil lagi di peta, data check-in tetap tersimpan.`)) return;
        M.current.map?.closePopup();
        try {
          const r = await nonaktifkanPosko(p.id);
          if (r.posko) setPosko(r.posko);
          setPesan({ ok: r.ok, title: r.ok ? 'Posko dinonaktifkan' : 'Belum berhasil', text: r.pesan });
        } catch { setPesan({ ok: false, title: 'Belum berhasil', text: 'Periksa koneksi lalu coba lagi.' }); }
      }
    };
    document.addEventListener('click', f);
    return () => document.removeEventListener('click', f);
  }, [petugas, nodes, posko]);

  const kelolaSelesai = useCallback((state) => {
    if (state.nodes) setNodes(state.nodes);
    if (state.posko) setPosko(state.posko);
    setPesan({ ok: true, title: 'Tersimpan', text: state.pesan });
  }, []);

  const kirimLaporan = async (e) => {
    e.preventDefault();
    if (!form.foto) { setPesan({ ok: false, title: 'Foto belum ada', text: 'Ambil foto hambatan dulu dengan tombol Buka kamera.' }); return; }
    setKirim(true);
    try {
      const res = await fetch('/api/laporan-jalan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...form, lat: parseFloat(form.lat), lng: parseFloat(form.lng), reporter_name: form.reporter_name || null }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.message || 'Terjadi kesalahan server.');
      setHazards((h) => [body.report, ...h]);
      setModal(false);
      setForm(FORM_KOSONG);
      setGpsInfo(null);
      setPesan({ ok: true, title: 'Laporan terkirim', text: body.message });
    } catch (err) {
      setPesan({ ok: false, title: 'Laporan belum terkirim', text: err.message });
    } finally {
      setKirim(false);
    }
  };

  const jamDiperbarui = diperbarui ? diperbarui.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '–';

  return (
    <>
      <GulirKeHash />
      {/* ============ 1. KONDISI SEKARANG ============ */}
      <section className="bg-deep-900 text-white relative overflow-hidden">
        <div className="absolute -right-32 -top-40 w-[480px] h-[480px] rounded-full bg-teal-500/20 blur-3xl" aria-hidden="true" />
        <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 pt-12 pb-10 sm:pt-16">
          <Reveal>
            <p className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-teal-200">
              <span className="relative flex w-2.5 h-2.5"><span className="absolute inset-0 rounded-full bg-teal-300 animate-ping opacity-60" /><span className="relative w-2.5 h-2.5 rounded-full bg-teal-300" /></span>
              Langsung dari sensor · diperbarui {jamDiperbarui}
            </p>
            <h1 className="mt-3 text-[1.9rem] sm:text-[2.4rem] lg:text-[2.8rem] leading-[1.1] font-extrabold tracking-tight max-w-[22ch]">
              Pemantauan Lereng & Rute Evakuasi
            </h1>
            <p className="mt-3 text-[15px] text-deep-100 max-w-[60ch] leading-relaxed">
              Kec. {wilayah.kecamatan}, Kab. {wilayah.kabupaten}. Pilih desa, lihat kondisi lereng, lalu ikuti garis biru ke posko terdekat.
            </p>
          </Reveal>

          {/* ringkasan status: blok warna, sama dengan Beranda */}
          <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              ['BAHAYA', 'Bahaya', 'bg-rose-600 text-white', 'emergency_home'],
              ['WASPADA', 'Waspada', 'bg-amber-400 text-deep-900', 'warning'],
              ['AMAN', 'Aman', 'bg-emerald-600 text-white', 'check_circle'],
              ['LAIN', 'Belum ada data / tidak aktif', 'bg-white/10 text-white', 'signal_disconnected'],
            ].map(([k, label, warna, ikon], i) => (
              <Reveal key={k} delay={i * 80} className={`rounded-2xl px-5 py-4 ${warna}`}>
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">{ikon}</span>
                <p className="mt-1 font-heading font-extrabold text-[2rem] leading-none">{ringkas[k]}</p>
                <p className="mt-1 text-[12.5px] font-semibold opacity-90">{label}</p>
              </Reveal>
            ))}
          </div>

          {/* pilih desa */}
          <div className="mt-8 flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1 text-[12.5px] font-semibold text-deep-200 shrink-0">
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">location_on</span>Pilih desa
            </span>
            <div className="no-scrollbar flex-1 min-w-0 overflow-x-auto flex gap-2" role="tablist" aria-label="Pilih desa">
              {[{ name: 'Semua', label: 'Semua desa', sub: nodes.length + ' titik', dot: null },
                ...desaGroups.map((d) => ({ name: d.name, label: d.name === 'Lainnya' ? 'Tanpa desa' : d.name, sub: (STATUS_INFO[d.status]?.label || 'Belum ada data') + ' · ' + d.nodes.length + ' titik', dot: DOT[d.status] || 'bg-slate-300' }))]
                .map((c) => {
                  const on = c.name === selDesa;
                  return (
                    <button key={c.name} type="button" role="tab" aria-selected={on} onClick={() => pilihDesa(c.name)}
                      className={`shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-[12.5px] font-semibold transition ${on ? 'bg-teal-300 text-deep-900' : 'bg-white/10 text-white hover:bg-white/20'}`}>
                      {c.dot ? <span className={`w-2.5 h-2.5 rounded-full ${c.dot}`} /> : <span className="material-symbols-outlined text-[16px]">select_all</span>}
                      {c.label}<span className={`font-normal ${on ? 'text-deep-700' : 'text-deep-200'}`}>{c.sub}</span>
                    </button>
                  );
                })}
            </div>
          </div>
        </div>
      </section>

      {/* ============ 2. PETA ============ */}
      <section id="peta" className="relative bg-deep-900">
        <div ref={el} className="peta-layar w-full z-0" role="region" aria-label="Peta pemantauan dan evakuasi" />
        {petugas && menuPlus && (
          <div className="absolute top-[58px] right-[58px] z-[1010] w-60 bg-white rounded-xl shadow-float border border-air-300 py-1.5" role="menu" aria-label="Tambah di peta">
            {[
              ['report', 'Lapor hambatan jalan', 'Langsung terverifikasi', bukaLaporan],
              ['add_home', 'Tambah posko', 'Posko utama / evakuasi', () => { setMenuPlus(false); const [la, lo] = tengahPeta(); setKelola({ jenis: 'posko', data: poskoBaru(la, lo) }); }],
              ['sensors', 'Tambah node', 'Titik pantau sensor baru', () => { setMenuPlus(false); const [la, lo] = tengahPeta(); setKelola({ jenis: 'node', data: nodeBaru(desaList, la, lo) }); }],
            ].map(([ikon, judul, ket, aksi]) => (
              <button key={judul} type="button" role="menuitem" onClick={aksi} className="w-full flex items-center gap-3 px-3.5 py-2.5 text-left hover:bg-air-50">
                <span className="w-9 h-9 shrink-0 rounded-lg bg-air-100 text-teal-700 flex items-center justify-center"><span className="material-symbols-outlined text-[20px]" aria-hidden="true">{ikon}</span></span>
                <span className="min-w-0"><span className="block text-[13.5px] font-semibold text-deep-900">{judul}</span><span className="block text-[11.5px] text-deep-500">{ket}</span></span>
              </button>
            ))}
            <button type="button" onClick={() => setMenuPlus(false)} className="w-full mt-1 pt-2 pb-1 border-t border-air-200 text-[12px] font-semibold text-slate-500 hover:text-slate-700">Tutup</button>
          </div>
        )}
        {hint && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[1010] w-[min(92%,440px)]" role="status" aria-live="polite">
            <div className="flex items-start gap-3 bg-white rounded-xl shadow-float border border-air-300 px-3.5 py-3">
              <span className="w-9 h-9 shrink-0 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center"><span className="material-symbols-outlined text-[20px]" aria-hidden="true">touch_app</span></span>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-bold text-deep-900">{hint.title}</p>
                <p className="text-[12px] text-deep-600 leading-relaxed">{hint.text}</p>
              </div>
              <button type="button" onClick={batalPilih} className="shrink-0 px-2.5 py-1 rounded-md text-[12px] font-semibold text-slate-600 hover:bg-slate-100">Batal</button>
            </div>
          </div>
        )}
        {ruteInfo && (
          <div className="absolute left-3 bottom-3 sm:left-4 sm:bottom-4 z-[1000] max-w-[calc(100%-90px)] bg-white/95 backdrop-blur rounded-xl shadow-float border border-air-200 px-3.5 py-2.5 flex items-center gap-3">
            <span className="w-9 h-9 shrink-0 rounded-full bg-blue-600 text-white flex items-center justify-center"><span className="material-symbols-outlined text-[20px]" aria-hidden="true">directions_walk</span></span>
            <span className="min-w-0">
              <span className="block text-[11.5px] text-deep-500">Rute terdekat dari posisi Anda</span>
              <span className="block text-[13.5px] font-bold text-deep-900 truncate">{ruteInfo.posko} · ±{ruteInfo.meter} m · ±{ruteInfo.menit} menit</span>
            </span>
          </div>
        )}
      </section>

      {/* ============ 3. TITIK PANTAU ============ */}
      <section className="bg-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <Reveal className="lg:col-span-4">
            <h2 className="text-[1.8rem] sm:text-[2.2rem] leading-[1.1] font-extrabold tracking-tight text-deep-900">Kondisi tiap titik pantau</h2>
            <p className="mt-3 text-[15px] text-deep-600 leading-relaxed">
              Setiap titik mewakili lereng dalam radius ±{RADIUS_M} m. Ketuk titik untuk melihat artinya dan apa yang perlu dilakukan.
            </p>
            <PilihDesa daftar={namaDesa} nilai={desaNode} set={setDesaNode} label="Pilih desa untuk daftar titik pantau" />
            <p className="mt-4 text-[13px] text-deep-500">{daftarNode.length} titik{desaNode !== 'Semua' ? ` di Desa ${desaNode}` : ''}</p>
          </Reveal>
          <div className="lg:col-span-8">
            {daftarNode.length ? (
              <div className="border-t border-air-200">
                {daftarNode.map((n) => {
                  const { state, info, bacaan, prediksi } = nodeInfo(n);
                  return (
                    <details key={n.id} className="group border-b border-air-200">
                      <summary className="flex items-center gap-4 py-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                        <span className={`w-3 h-3 shrink-0 rounded-full ${DOT[state] || 'bg-slate-400'}`} />
                        <span className="flex-1 min-w-0">
                          <span className="block text-[15.5px] font-semibold text-deep-900 truncate">{n.node_name || n.node_code}</span>
                          <span className="block text-[12.5px] text-deep-500">Desa {n.desa || '-'} · data {n.last_at || 'belum ada'}</span>
                        </span>
                        <span className={`shrink-0 px-2.5 py-0.5 rounded-full text-[12px] font-semibold ${PILL[state] || 'bg-slate-100 text-slate-600'}`}>{info.label}</span>
                        <span className="material-symbols-outlined text-[22px] text-deep-400 transition group-open:rotate-180" aria-hidden="true">expand_more</span>
                      </summary>
                      <div className="pb-5 pl-7 text-[13.5px] text-deep-700 space-y-2.5">
                        <p><b className="text-deep-900">Artinya:</b> {info.arti}</p>
                        {bacaan.length > 0 && (
                          <div>
                            <p className="font-semibold text-deep-900">Kondisi saat ini:</p>
                            <ul className="mt-1 space-y-1">
                              {bacaan.map((x) => <li key={x.teks} className="flex items-start gap-2"><span className="mt-[7px] w-2 h-2 rounded-full shrink-0" style={{ background: SEV_DOT[x.sev] }} />{x.teks}</li>)}
                            </ul>
                          </div>
                        )}
                        <p><b className="text-deep-900">Prediksi 1 jam ke depan:</b> <span className="font-semibold" style={{ color: PRED_WARNA[prediksi.st] || '#64748b' }}>{prediksi.teks}</span></p>
                        <p className="border-l-4 border-teal-500 bg-air-50 px-3 py-2">{petugas
                          ? <><b className="text-deep-900">Tindakan petugas:</b> {TINDAKAN_PETUGAS[state] || TINDAKAN_PETUGAS.NODATA}</>
                          : <><b className="text-deep-900">Yang perlu dilakukan:</b> {info.todo}</>}</p>
                        {petugas && (
                          <dl className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                            {[...angkaNode(n), ['Baterai', n.battery != null ? `${n.battery}%` : '–']].map(([k, v]) => (
                              <div key={k} className="rounded-lg bg-air-50 border border-air-200 px-3 py-2">
                                <dt className="text-[11.5px] text-deep-500">{k}</dt><dd className="text-[15px] font-bold text-deep-900">{v}</dd>
                              </div>
                            ))}
                          </dl>
                        )}
                        <div className="flex flex-wrap gap-2">
                        {petugas && (
                          <>
                            <a href={`${petugas.urlLanskap}?node=${encodeURIComponent(n.id)}`} className="px-3.5 py-2 rounded-full border border-air-300 hover:bg-air-100 text-[12.5px] font-semibold text-deep-700">Detail lanskap</a>
                            <a href={`${petugas.urlLanskapIsi}?node=${encodeURIComponent(n.id)}`} className="px-3.5 py-2 rounded-full border border-teal-500 text-teal-700 hover:bg-air-50 text-[12.5px] font-semibold">Isi data lanskap</a>
                          </>
                        )}
                        <button type="button" onClick={() => fokus(M.current.nodeMarkers?.[n.id])} className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-teal-500 hover:bg-teal-600 text-white text-[12.5px] font-semibold">
                          <span className="material-symbols-outlined text-[17px]">my_location</span>Lihat di peta
                        </button>
                        </div>
                      </div>
                    </details>
                  );
                })}
              </div>
            ) : (
              <p className="py-6 text-[14px] text-deep-500 border-y border-air-200">{nodes.length ? 'Belum ada titik pantau di desa ini.' : 'Belum ada titik pantau terdaftar.'}</p>
            )}
          </div>
        </div>
      </section>

      {/* ============ 4. POSKO (petugas) / HAMBATAN JALAN (warga) ============ */}
      {petugas ? (
      <section id="posko" className="bg-cream-50">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <Reveal className="lg:col-span-4">
            <h2 className="text-[1.8rem] sm:text-[2.2rem] leading-[1.1] font-extrabold tracking-tight text-deep-900">Daftar posko</h2>
            <p className="mt-3 text-[15px] text-deep-600 leading-relaxed">Posko utama dan posko evakuasi beserta jumlah warga yang sudah check-in. Desa posko mengikuti titik pantau terdekat.</p>
            <PilihDesa daftar={namaDesa} nilai={desaPosko} set={setDesaPosko} label="Pilih desa untuk daftar posko" />
            <button type="button" onClick={() => { const c = M.current.map?.getCenter(); setKelola({ jenis: 'posko', data: poskoBaru(c ? c.lat.toFixed(6) : '', c ? c.lng.toFixed(6) : '') }); }}
              className="mt-6 inline-flex items-center gap-2 px-5 py-3 rounded-full bg-teal-500 hover:bg-teal-600 text-white text-[14.5px] font-bold transition">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">add_home</span>Tambah posko
            </button>
            {(() => {
              const tunggu = hazards.filter((h) => h.status !== 'terverifikasi');
              return (
                <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
                  <p className="text-[13px] font-bold text-deep-900 flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[18px] text-amber-600" aria-hidden="true">pending_actions</span>
                    {tunggu.length ? `${tunggu.length} laporan jalan menunggu verifikasi` : 'Semua laporan jalan sudah diverifikasi'}
                  </p>
                  {tunggu.length > 0 && (
                    <ul className="mt-2 space-y-1.5">
                      {tunggu.slice(0, 6).map((h) => (
                        <li key={h.id} className="flex items-center gap-2 text-[12.5px]">
                          <img src={hazardImage(h.type)} alt="" className="w-5 h-5 shrink-0" />
                          <span className="flex-1 min-w-0 truncate text-deep-700">{h.type}{h.waktu ? ` · ${h.waktu}` : ''}</span>
                          <button type="button" onClick={() => fokus(M.current.hazardMarkers?.[h.id])} className="shrink-0 px-2.5 py-1 rounded-full bg-white border border-amber-300 text-[11.5px] font-semibold text-amber-800 hover:bg-amber-100">Cek</button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="mt-2 text-[11.5px] text-deep-500">Ketuk ikon laporan di peta untuk Verifikasi atau Hapus.</p>
                </div>
              );
            })()}
          </Reveal>
          <div className="lg:col-span-8">
            {(() => {
              const daftar = posko.map((p) => ({ ...p, tempat: hazardPlace(p) })).filter((p) => desaPosko === 'Semua' || p.tempat.desa === desaPosko);
              return (
                <>
                  <p className="text-[13px] text-deep-500 mb-2">{daftar.length} posko{desaPosko !== 'Semua' ? ` di Desa ${desaPosko}` : ''}</p>
                  {daftar.length ? (
                    <ul className="border-t border-deep-900/10">
                      {daftar.map((p) => {
                        const j = jp(p);
                        return (
                          <li key={`${p.id}-${p.nama}`} className="flex flex-wrap sm:flex-nowrap items-start gap-4 py-4 border-b border-deep-900/10">
                            <img src={j.ikon} alt="" className="w-10 h-10 rounded-full shrink-0" />
                            <div className="flex-1 min-w-0">
                              <p className="text-[15px] font-semibold text-deep-900 flex flex-wrap items-center gap-2">
                                {p.nama}
                                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold text-white" style={{ background: j.warna }}>{j.label}</span>
                                {!p.dariDb && <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-air-100 text-deep-600">bawaan</span>}
                              </p>
                              <p className="text-[12.5px] text-teal-700 font-medium mt-0.5 flex items-center gap-1"><span className="material-symbols-outlined text-[15px]" aria-hidden="true">location_on</span>{p.tempat.desa === 'Lainnya' ? p.tempat.text : `Desa ${p.tempat.desa}`}{p.lokasi && p.lokasi !== '-' ? ` · ${p.lokasi}` : ''}</p>
                              <p className="text-[12.5px] text-deep-600 mt-0.5"><b className="text-deep-900">{p.warga || 0}</b> warga check-in{p.kapasitas ? ` dari ${p.kapasitas} tempat` : ''}</p>
                            </div>
                            <div className="shrink-0 flex flex-wrap gap-2">
                              <button type="button" onClick={() => fokus(M.current.poskoMarkers?.[String(p.id)])} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-air-300 bg-white hover:bg-air-100 text-[12.5px] font-semibold text-teal-700">
                                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">my_location</span>Lihat
                              </button>
                              <a href={`${urlCheckin}?posko=${encodeURIComponent(p.id)}`} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-air-300 bg-white hover:bg-air-100 text-[12.5px] font-semibold text-deep-700">
                                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">groups</span>Warga
                              </a>
                              {p.dariDb && (
                                <button type="button" data-nonaktif-posko={p.id} className="inline-flex items-center px-3 py-1.5 rounded-full border border-rose-200 bg-white hover:bg-rose-50 text-[12.5px] font-semibold text-rose-600">Nonaktifkan</button>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="py-6 text-[14px] text-deep-500 border-y border-deep-900/10">{posko.length ? 'Belum ada posko di desa ini.' : 'Belum ada posko.'}</p>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      </section>
      ) : (
      <section id="lapor-jalan" className="bg-cream-50">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <Reveal className="lg:col-span-4">
            <h2 className="text-[1.8rem] sm:text-[2.2rem] leading-[1.1] font-extrabold tracking-tight text-deep-900">Ada jalan yang tertutup?</h2>
            <p className="mt-3 text-[15px] text-deep-600 leading-relaxed">
              Laporkan jalan tertutup, rusak, atau tergenang supaya warga lain bisa memutar. Tidak perlu login. Laporan dicek kader.
            </p>
            <button type="button" onClick={bukaLaporan} className="mt-6 inline-flex items-center gap-2 px-5 py-3 rounded-full bg-amber-500 hover:bg-amber-600 text-white text-[14.5px] font-bold transition">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">add_road</span>Laporkan kondisi jalan
            </button>
          </Reveal>
          <div className="lg:col-span-8">
            <p className="text-[13px] text-deep-500 mb-2">{hambatanTampil.length} laporan{selDesa !== 'Semua' ? ` di sekitar Desa ${selDesa}` : ''}</p>
            {hambatanTampil.length ? (
              <ul className="border-t border-deep-900/10">
                {hambatanTampil.map((h) => {
                  const ok = h.status === 'terverifikasi';
                  return (
                    <Reveal as="li" key={h.id} className="flex items-start gap-4 py-4 border-b border-deep-900/10">
                      <img src={hazardImage(h.type)} alt="" className="w-9 h-9 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-[15px] font-semibold text-deep-900 flex flex-wrap items-center gap-2">
                          {h.type}
                          <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${ok ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{ok ? 'Terverifikasi' : 'Belum diverifikasi'}</span>
                        </p>
                        <p className="text-[12.5px] text-teal-700 font-medium mt-0.5 flex items-center gap-1"><span className="material-symbols-outlined text-[15px]">location_on</span>{h.place.text}</p>
                        {h.desc && <p className="text-[13px] text-deep-600 mt-0.5">{h.desc}</p>}
                        <p className="text-[11.5px] text-deep-400 mt-0.5">{h.pelapor || 'Warga'}{h.waktu ? ' · ' + h.waktu : ''}</p>
                      </div>
                      <button type="button" onClick={() => fokus(M.current.hazardMarkers?.[h.id])} className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-air-300 bg-white hover:bg-air-100 text-[12.5px] font-semibold text-teal-700">
                        <span className="material-symbols-outlined text-[16px]">my_location</span>Lihat
                      </button>
                    </Reveal>
                  );
                })}
              </ul>
            ) : (
              <p className="py-6 text-[14px] text-deep-500 border-y border-deep-900/10">Tidak ada laporan hambatan jalan {selDesa === 'Semua' ? 'saat ini.' : `di sekitar Desa ${selDesa}.`}</p>
            )}
          </div>
        </div>
      </section>
      )}

      {/* ============ 5. LANGKAH EVAKUASI + POSKO (hanya warga; petugas memakai Daftar posko di atas) ============ */}
      {!petugas && (
      <>
      <section id="evakuasi" className="bg-deep-900 text-white relative overflow-hidden">
        <div className="absolute -left-40 -bottom-40 w-[520px] h-[520px] rounded-full bg-teal-500/15 blur-3xl" aria-hidden="true" />
        <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 py-16 sm:py-24">
          <Reveal className="max-w-2xl">
            <h2 className="text-[1.8rem] sm:text-[2.2rem] lg:text-[2.6rem] leading-[1.1] font-extrabold tracking-tight">Saat status berubah menjadi Bahaya</h2>
            <p className="mt-3 text-[15px] text-deep-100 leading-relaxed">Empat langkah dari rumah sampai posko. Ikuti selalu arahan kader dan BPBD.</p>
          </Reveal>
          <ol className="mt-14 relative grid grid-cols-1 lg:grid-cols-4 gap-10 lg:gap-8">
            <span className="hidden lg:block absolute top-7 left-7 right-7 border-t-2 border-dashed border-teal-300/40" aria-hidden="true" />
            <span className="lg:hidden absolute top-7 bottom-7 left-7 border-l-2 border-dashed border-teal-300/40" aria-hidden="true" />
            {LANGKAH.map(([ikon, judul, ket], i) => (
              <Reveal as="li" key={judul} delay={i * 150} className="relative pl-20 lg:pl-0">
                <span className="absolute left-0 top-0 lg:static w-14 h-14 rounded-full bg-teal-300 text-deep-900 ring-4 ring-deep-900 flex items-center justify-center">
                  <span className="material-symbols-outlined text-[26px]" aria-hidden="true">{ikon}</span>
                </span>
                <p className="lg:mt-6 text-[12px] font-bold tracking-wider text-teal-300">LANGKAH {String(i + 1).padStart(2, '0')}</p>
                <h3 className="mt-1 text-[1.15rem] font-bold leading-snug">{judul}</h3>
                <p className="mt-2 text-[14px] text-deep-100 leading-relaxed">{ket}</p>
              </Reveal>
            ))}
          </ol>

          <div className="mt-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <Reveal className="lg:col-span-4">
              <p className="text-[12px] font-semibold uppercase tracking-wider text-cream-200">Posko evakuasi</p>
              {ruteInfo && (
                <p className="mt-3 text-[14px] text-deep-100 leading-relaxed">
                  Dari posisi Anda, posko terdekat adalah <b className="text-white">{ruteInfo.posko}</b>: ±{ruteInfo.meter} m atau ±{ruteInfo.menit} menit jalan kaki{ruteInfo.cadangan ? ' (perkiraan garis lurus)' : ''}.
                </p>
              )}
              <a href={urlCheckin} className="mt-5 inline-flex items-center gap-2 px-5 py-3 rounded-full bg-teal-300 text-deep-900 hover:bg-teal-200 text-[14.5px] font-bold transition">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">how_to_reg</span>Check-in di posko
              </a>
            </Reveal>
            <ul className="lg:col-span-8 divide-y divide-white/10 border-y border-white/10">
              {posko.length ? posko.map((p, i) => {
                const j = jp(p);
                return (
                  <Reveal as="li" key={`${p.id}-${p.nama}`} delay={i * 80} className="py-4 flex items-center gap-4">
                    <img src={j.ikon} alt="" className="w-10 h-10 rounded-full shrink-0 bg-white" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15.5px] font-semibold truncate">{p.nama ?? 'Posko'}</span>
                      <span className="block text-[12.5px] text-deep-200 truncate">{p.lokasi && p.lokasi !== '-' ? p.lokasi : j.label} · {p.warga || 0} warga terdata</span>
                    </span>
                    <a href={`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`} target="_blank" rel="noopener" className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-white/30 hover:bg-white/10 text-[12.5px] font-semibold">
                      <span className="material-symbols-outlined text-[16px]">directions</span>Arah
                    </a>
                  </Reveal>
                );
              }) : <li className="py-4 text-[14px] text-deep-200">Daftar posko belum tersedia. Tanyakan kepada kader desa.</li>}
            </ul>
          </div>
        </div>
      </section>

      </>
      )}

      {/* ============ Form node / posko (petugas) ============ */}
      {petugas && (
        <KelolaPeta buka={kelola} setBuka={setKelola} nodes={nodes} jenisPosko={jenisPosko} onSelesai={kelolaSelesai} pilihPeta={pilihPeta} />
      )}

      {/* ============ Form laporan jalan ============ */}
      {modal && (
        <div className="fixed inset-0 z-[1300] flex items-center justify-center bg-deep-900/50 px-4 py-6 overflow-y-auto" onClick={(e) => { if (e.target === e.currentTarget) setModal(false); }}>
          <form onSubmit={kirimLaporan} className="w-full max-w-md bg-white rounded-2xl shadow-float p-6 space-y-4 my-auto" aria-label="Laporkan hambatan jalan">
            <div className="flex items-center justify-between border-b border-air-200 pb-3">
              <h3 className="font-bold text-deep-900 text-[17px]">Laporkan Hambatan Jalan</h3>
              <button type="button" onClick={() => setModal(false)} className="text-slate-500 hover:text-slate-800 font-bold text-xl" aria-label="Tutup">&times;</button>
            </div>
            <label className="block">
              <span className="block text-[12px] font-semibold text-deep-600 mb-1">Jenis hambatan</span>
              <span className="flex items-center gap-2">
                <img src={hazardImage(form.type)} alt="" className="w-8 h-8 shrink-0" />
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="w-full px-3 py-2 border border-air-300 rounded-lg text-[13px] focus:ring-2 focus:ring-teal-500 focus:outline-none">
                  {JENIS_HAMBATAN.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </span>
            </label>
            <AmbilFoto nilai={form.foto} onUbah={(foto) => setForm((f) => ({ ...f, foto }))} />
            <div>
              <span className="block text-[12px] font-semibold text-deep-600 mb-1">Lokasi hambatan <span className="text-rose-500">*</span></span>
              {form.lat && <p className="mb-1.5 rounded-lg bg-air-100 border border-air-200 px-3 py-2 text-[12.5px] font-mono text-deep-800">{form.lat}, {form.lng}</p>}
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={ambilGps} className="py-2.5 bg-air-100 hover:bg-air-200 text-teal-700 rounded-lg text-[12.5px] font-bold transition inline-flex items-center justify-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">my_location</span>Lokasi saya
                </button>
                <button type="button" onClick={pilihTitik} className="py-2.5 border border-air-300 hover:bg-air-50 text-deep-700 rounded-lg text-[12.5px] font-bold transition inline-flex items-center justify-center gap-1.5">
                  <img src="/images/icons/pin.svg" alt="" className="w-4 h-4" />Pilih di peta
                </button>
              </div>
              {gpsInfo && <p className="mt-1 text-[11.5px] text-deep-500" aria-live="polite">{gpsInfo}</p>}
            </div>
            <label className="block">
              <span className="block text-[12px] font-semibold text-deep-600 mb-1">Keterangan tambahan</span>
              <textarea rows={2} maxLength={300} value={form.desc} onChange={(e) => setForm({ ...form, desc: e.target.value })} placeholder="Contoh: Material longsor menutup jalur..." className="w-full px-3 py-2 border border-air-300 rounded-lg text-[13px] focus:ring-2 focus:ring-teal-500 focus:outline-none" />
            </label>
            {petugas ? (
              <p className="text-[11.5px] text-deep-500">Dilaporkan atas nama Anda sebagai petugas dan langsung tampil terverifikasi.</p>
            ) : (
              <label className="block">
                <span className="block text-[12px] font-semibold text-deep-600 mb-1">Nama pelapor <span className="font-normal text-deep-400">(boleh dikosongkan)</span></span>
                <input type="text" maxLength={60} value={form.reporter_name} onChange={(e) => setForm({ ...form, reporter_name: e.target.value })} placeholder="Contoh: Budi, RT 02 Padusan" className="w-full px-3 py-2 border border-air-300 rounded-lg text-[13px] focus:ring-2 focus:ring-teal-500 focus:outline-none" />
                <span className="block text-[11.5px] text-deep-400 mt-1">Laporan berlabel &quot;belum diverifikasi&quot; sampai dicek kader.</span>
              </label>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setModal(false)} className="px-4 py-2 rounded-lg text-[13px] font-bold text-slate-600 hover:bg-slate-100">Batal</button>
              <button type="submit" disabled={kirim || !form.lat || !form.foto} className="px-4 py-2 rounded-lg bg-teal-500 hover:bg-teal-600 disabled:opacity-60 text-white text-[13px] font-bold">{kirim ? 'Mengirim…' : 'Kirim laporan'}</button>
            </div>
          </form>
        </div>
      )}

      {pesan && (
        <div className="fixed inset-0 z-[1400] flex items-center justify-center bg-deep-900/50 px-4" role="alertdialog" aria-live="assertive">
          <div className="w-full max-w-sm bg-white rounded-2xl shadow-float p-6 text-center">
            <span className={`mx-auto w-12 h-12 rounded-full flex items-center justify-center ${pesan.ok ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
              <span className="material-symbols-outlined text-[26px]">{pesan.ok ? 'check_circle' : 'error'}</span>
            </span>
            <p className="mt-3 font-bold text-deep-900 text-[16px]">{pesan.title}</p>
            <p className="mt-1 text-[13.5px] text-deep-600 leading-relaxed">{pesan.text}</p>
            <button type="button" onClick={() => setPesan(null)} className="mt-5 w-full py-2.5 rounded-lg bg-teal-500 hover:bg-teal-600 text-white text-[13.5px] font-bold">Mengerti</button>
          </div>
        </div>
      )}
    </>
  );
}
