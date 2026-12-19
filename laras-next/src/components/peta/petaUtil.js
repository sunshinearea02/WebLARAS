/**
 * Logika & teks peta evakuasi, pindahan langsung dari resources/views/peta-evakuasi.blade.php.
 * Angka ambang (15 menit tidak aktif, ambang kebasahan tanah & hujan, radius 50 m) sama persis.
 */

// ===== Status node: node yang > 15 menit tidak mengirim data dianggap tidak aktif =====
export const FRESH_MIN = 15;
export const RANK = { AMAN: 1, WASPADA: 2, BAHAYA: 3 };
export const RADIUS_M = 50;

export function nodeState(n) {
  const st = String(n.status || '').toUpperCase();
  if (st === 'UNKNOWN' || n.age_min === null || n.age_min === undefined) return 'NODATA';
  if (n.age_min > FRESH_MIN) return 'OFFLINE';
  return RANK[st] ? st : 'PENDING';
}
export const effStatus = (n) => (nodeState(n) === 'OFFLINE' ? 'OFFLINE' : String(n.status || '').toUpperCase());

export function statusColor(status) {
  status = (status || '').toUpperCase();
  if (status === 'BAHAYA') return '#e11d48';
  if (status === 'WASPADA') return '#f59e0b';
  if (status === 'AMAN') return '#10b981';
  return '#94a3b8';
}

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const STATUS_INFO = {
  AMAN: { label: 'Aman', arti: 'Lereng di sekitar titik ini stabil.', todo: 'Beraktivitas seperti biasa, tetap waspada saat hujan deras dan lama.' },
  WASPADA: { label: 'Waspada', arti: 'Tanah mulai jenuh air atau ada tanda pergerakan. Longsor bisa terjadi bila hujan berlanjut.', todo: 'Siapkan tas siaga, jauhi tebing, dan ikuti arahan kader.' },
  BAHAYA: { label: 'Bahaya', arti: 'Risiko longsor tinggi di sekitar titik ini.', todo: 'Segera tinggalkan area ini dan menuju posko lewat rute evakuasi.' },
  OFFLINE: { label: 'Tidak mengirim data', arti: 'Alat di titik ini lebih dari 15 menit tidak mengirim data, jadi kondisinya belum bisa dipastikan.', todo: 'Perhatikan tanda alam di sekitar Anda dan ikuti arahan kader.' },
  PENDING: { label: 'Sedang dicek', arti: 'Data baru masuk dan sedang dianalisis sistem.', todo: 'Tunggu beberapa saat, status akan muncul otomatis.' },
  NODATA: { label: 'Belum ada data', arti: 'Alat di titik ini belum pernah mengirim data.', todo: 'Ikuti arahan kader dan informasi BPBD.' },
};

/** Tindakan untuk admin & kader (dipakai bila petugas login, menggantikan saran untuk warga). */
export const TINDAKAN_PETUGAS = {
  AMAN: 'Pantau rutin. Pastikan alat tetap mengirim data dan baterainya cukup.',
  WASPADA: 'Cek lereng di sekitar titik ini, pantau lebih sering saat hujan, dan minta warga menyiapkan tas siaga.',
  BAHAYA: 'Cek kondisi lapangan, balas verifikasi peringatan lewat WhatsApp, lalu arahkan warga ke posko.',
  OFFLINE: 'Cek alat di lapangan: baterai, panel surya, dan sinyal LoRa ke stasiun.',
  PENDING: 'Tunggu hasil analisis AI. Bila lama tidak muncul, cek stasiun (Raspberry Pi).',
  NODATA: 'Pastikan alat sudah terpasang, menyala, dan terdaftar dengan kode node yang benar.',
};
export const SEV_DOT = { ok: '#10b981', warn: '#f59e0b', bad: '#e11d48' };
export const PRED_WARNA = { AMAN: '#047857', WASPADA: '#b45309', BAHAYA: '#be123c' };

/** Bacaan sensor dalam bahasa sehari-hari (ambang sama dengan halaman Data Teknis). */
export function bacaanAwam(n) {
  const out = [];
  const tanah = (v, lapis) => {
    if (v === null || v === undefined) return null;
    if (v > 75) return { sev: 'bad', teks: lapis + ' sangat basah, hampir jenuh air' };
    if (v > 55) return { sev: 'warn', teks: lapis + ' basah' };
    if (v > 30) return { sev: 'ok', teks: lapis + ' lembap (normal)' };
    return { sev: 'ok', teks: lapis + ' kering' };
  };
  const a = tanah(n.moisture, 'Tanah permukaan'); if (a) out.push(a);
  const b = tanah(n.moisture_deep, 'Tanah bagian dalam'); if (b) out.push(b);
  const r = n.rain;
  if (r !== null && r !== undefined) {
    out.push(r > 50 ? { sev: 'bad', teks: 'Hujan sangat lebat di lokasi' } : r > 20 ? { sev: 'bad', teks: 'Hujan lebat di lokasi' }
      : r > 5 ? { sev: 'warn', teks: 'Hujan sedang di lokasi' } : r > 0 ? { sev: 'ok', teks: 'Hujan ringan di lokasi' }
        : { sev: 'ok', teks: 'Tidak hujan di lokasi' });
  }
  return out;
}

export function nodeInfo(n) {
  const state = nodeState(n);
  const info = STATUS_INFO[state] || STATUS_INFO.NODATA;
  const bacaan = RANK[state] ? bacaanAwam(n) : [];
  const fc = RANK[state] && RANK[n.forecast] ? n.forecast : null;
  const prediksi = !fc ? { teks: 'Belum tersedia', st: null }
    : {
      st: fc,
      teks: RANK[fc] > RANK[state] ? 'Diperkirakan memburuk menjadi ' + STATUS_INFO[fc].label
        : RANK[fc] < RANK[state] ? 'Diperkirakan membaik menjadi ' + STATUS_INFO[fc].label
          : 'Diperkirakan tetap ' + STATUS_INFO[fc].label,
    };
  return { state, info, bacaan, prediksi };
}

/** Angka sensor ringkas untuk petugas: [label, nilai]. */
export function angkaNode(n) {
  const a = (v, u) => (v === null || v === undefined || v === '' ? '–' : `${v}${u}`);
  return [['Tanah dangkal', a(n.moisture, '%')], ['Tanah dalam', a(n.moisture_deep, '%')],
    ['Curah hujan', a(n.rain, ' mm/jam')], ['Kemiringan', a(n.tilt, '°')]];
}

/** Pop-up khusus petugas: data sensor ringkas, status, prediksi, dan tautan data lanskap (sama dengan Laravel). */
export function nodePopupPetugas(n, petugas) {
  const { state, info, prediksi } = nodeInfo(n);
  const warna = statusColor(effStatus(n));
  const baris = angkaNode(n).map(([k, v]) => `<div style="background:#f5f8fb;border:1px solid #d6e4ef;border-radius:8px;padding:5px 7px"><div style="font-size:10.5px;color:#4f5d96">${k}</div><div style="font-size:13.5px;font-weight:700;color:#1d2a62">${esc(v)}</div></div>`).join('');
  const btn = 'display:flex;align-items:center;justify-content:center;gap:4px;flex:1;font-size:11.5px;font-weight:700;padding:7px 8px;border-radius:8px;text-decoration:none';
  const q = `?node=${encodeURIComponent(n.id)}`;
  return `
    <div style="font-family:Inter,sans-serif;width:250px;color:#133332">
      <p style="font-weight:700;font-size:13.5px;margin:0">${esc(n.node_name || n.node_code)} <span style="font-weight:600;font-size:11px;color:#6f7db0">${esc(n.node_code || '')}</span></p>
      <p style="font-size:11px;color:#64748b;margin:1px 0 8px">Desa ${esc(n.desa || '-')} · radius ±${RADIUS_M} m${n.battery != null ? ` · baterai ${esc(n.battery)}%` : ''}</p>
      <span style="display:inline-block;font-size:11px;font-weight:700;color:#fff;background:${warna};padding:3px 10px;border-radius:999px">${esc(info.label)}</span>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-top:8px">${baris}</div>
      <p style="font-size:12px;margin:8px 0 0"><b>Prediksi 1 jam:</b> <span style="font-weight:600;color:${PRED_WARNA[prediksi.st] || '#64748b'}">${esc(prediksi.teks)}</span></p>
      <p style="font-size:12px;margin:6px 0 0;padding:6px 8px;border-radius:8px;background:#f5f8fb;border:1px solid #d6e4ef;line-height:1.5"><b>Tindakan petugas:</b> ${esc(TINDAKAN_PETUGAS[state] || TINDAKAN_PETUGAS.NODATA)}</p>
      <p style="font-size:10.5px;color:#94a3b8;margin:4px 0 0">Data terakhir: ${n.last_at ? esc(n.last_at) : 'belum ada'}</p>
      <div style="display:flex;gap:6px;margin-top:9px">
        <a href="${esc(petugas.urlLanskapIsi + q)}" style="${btn};background:#437118;color:#fff">+ Isi data lanskap</a>
        <a href="${esc(petugas.urlLanskap + q)}" style="${btn};background:#eaf1f7;color:#1d2a62;border:1px solid #bcd2e5">Detail lanskap</a>
      </div>
      <button type="button" data-edit-node="${esc(n.id)}" style="display:block;width:100%;margin-top:6px;font-size:11.5px;font-weight:700;padding:7px 8px;border-radius:8px;background:#fff;color:#437118;border:1px solid #437118;cursor:pointer">Edit lokasi node</button>
    </div>`;
}

export function nodePopupHtml(n, petugas = null) {
  if (petugas) return nodePopupPetugas(n, petugas);
  const { info, bacaan, prediksi } = nodeInfo(n);
  const warna = statusColor(effStatus(n));
  const list = bacaan.map((x) => `<li style="display:flex;gap:6px;align-items:flex-start;margin:2px 0"><span style="width:8px;height:8px;border-radius:50%;background:${SEV_DOT[x.sev]};margin-top:5px;flex-shrink:0"></span><span>${esc(x.teks)}</span></li>`).join('');
  return `
    <div style="font-family:Inter,sans-serif;width:240px;color:#1d2a62">
      <p style="font-weight:700;font-size:13.5px;margin:0">${esc(n.node_name || n.node_code)}</p>
      <p style="font-size:11px;color:#64748b;margin:1px 0 8px">Desa ${esc(n.desa || '-')} · area ±${RADIUS_M} m di sekitar titik ini</p>
      <span style="display:inline-block;font-size:11px;font-weight:700;color:#fff;background:${warna};padding:3px 10px;border-radius:999px">${esc(info.label)}</span>
      <p style="font-size:12px;margin:8px 0 0;line-height:1.5"><b>Artinya:</b> ${esc(info.arti)}</p>
      ${list ? `<p style="font-size:12px;margin:8px 0 0"><b>Kondisi saat ini:</b></p><ul style="list-style:none;padding:0;margin:2px 0 0;font-size:11.5px;color:#334155">${list}</ul>` : ''}
      <p style="font-size:12px;margin:8px 0 0;line-height:1.5"><b>Prediksi 1 jam ke depan:</b> <span style="font-weight:600;color:${PRED_WARNA[prediksi.st] || '#64748b'}">${esc(prediksi.teks)}</span></p>
      <p style="font-size:12px;margin:8px 0 0;padding:6px 8px;border-radius:8px;background:#f5f8fb;border:1px solid #d6e4ef;line-height:1.5"><b>Yang perlu dilakukan:</b> ${esc(info.todo)}</p>
      <p style="font-size:10.5px;color:#94a3b8;margin:6px 0 0">Data terakhir: ${n.last_at ? esc(n.last_at) : 'belum ada'}</p>
    </div>`;
}

export function nodeIconHtml(node) {
  const color = statusColor(effStatus(node));
  const pulse = effStatus(node) === 'BAHAYA'
    ? `<span style="position:absolute;inset:-9px;border-radius:50%;background:${color};opacity:.35;animation:larasPulse 1.6s ease-out infinite"></span>` : '';
  return `<div style="position:relative;width:22px;height:22px">${pulse}
      <div style="position:relative;background:${color};width:22px;height:22px;border-radius:50%;border:3px solid #fff;box-shadow:0 1px 5px rgba(0,0,0,.45)"></div>
      <span style="position:absolute;left:26px;top:2px;white-space:nowrap;font:700 11px Inter,sans-serif;color:#0f172a;background:rgba(255,255,255,.9);padding:1px 6px;border-radius:6px;box-shadow:0 1px 2px rgba(0,0,0,.2)">${esc(node.node_name || node.node_code)}</span>
    </div>`;
}

// ===== Laporan hambatan jalan =====
export const JENIS_HAMBATAN = [
  ['Jalan Ditutup / Longsor', 'Jalan ditutup / tertimbun longsor'],
  ['Perbaikan Jalan', 'Perbaikan / perawatan jalan'],
  ['Genangan Air / Banjir', 'Genangan air / rawan licin'],
  ['Akses Alternatif Aman', 'Jalur alternatif aman'],
];
export function hazardImage(type) {
  type = type || '';
  if (type.includes('Perbaikan')) return '/images/icons/hazard-perbaikan.png';
  if (type.includes('Genangan')) return '/images/icons/hazard-genangan.png';
  if (type.includes('Alternatif')) return '/images/icons/hazard-alternatif.png';
  return '/images/icons/hazard-ditutup.png';
}
/** petugas = true: tombol Verifikasi (bila belum) & Hapus untuk laporan dari database. */
export function hazardPopup(h, petugas = false) {
  const ok = h.status === 'terverifikasi';
  const badge = ok
    ? '<span style="font-size:10px;font-weight:700;color:#047857;background:#d1fae5;padding:2px 8px;border-radius:999px">Terverifikasi</span>'
    : '<span style="font-size:10px;font-weight:700;color:#92400e;background:#fef3c7;padding:2px 8px;border-radius:999px">Belum diverifikasi</span>';
  return `
    <div style="font-family: Inter, sans-serif; min-width: 190px;">
      <p style="font-weight:700; font-size:13px; color:#b45309; margin:0 0 4px; display:flex; align-items:center; gap:6px;"><img src="${hazardImage(h.type)}" alt="" style="width:18px;height:18px"> ${esc(h.type)}</p>
      ${badge}
      ${h.foto ? `<a href="${esc(h.foto)}" target="_blank" rel="noopener"><img src="${esc(h.foto)}" alt="Foto hambatan" loading="lazy" style="display:block;width:210px;height:130px;object-fit:cover;border-radius:8px;margin-top:7px;border:1px solid #d6e4ef"></a>` : ''}
      <p style="font-size:11px; color:#475569; margin:6px 0 4px;">${esc(h.desc || 'Tanpa keterangan.')}</p>
      <span style="font-size:10px; color:#94a3b8;">Dilaporkan oleh ${esc(h.pelapor || 'Warga')}${h.waktu ? ' · ' + esc(h.waktu) : ''}</span>
      ${petugas && !h.tetap ? `<div style="display:flex;gap:6px;margin-top:9px">
        ${ok ? '' : `<button type="button" data-verif-laporan="${esc(h.id)}" style="flex:1;font-size:11.5px;font-weight:700;padding:7px 8px;border-radius:8px;border:0;background:#0f9d8f;color:#fff;cursor:pointer">Verifikasi</button>`}
        <button type="button" data-hapus-laporan="${esc(h.id)}" style="flex:1;font-size:11.5px;font-weight:700;padding:7px 8px;border-radius:8px;border:1px solid #fecdd3;background:#fff;color:#e11d48;cursor:pointer">Hapus</button>
      </div>` : ''}
    </div>`;
}

// ===== Posko =====
export function poskoPopup(p, j, urlCheckin, petugas = false) {
  const isi = (label, nilai) => `<div style="display:flex;justify-content:space-between;gap:10px;font-size:11.5px;padding:3px 0;border-bottom:1px solid #eef2f7"><span style="color:#64748b">${label}</span><b style="color:#1d2a62;text-align:right">${nilai}</b></div>`;
  const btn = 'display:flex;align-items:center;justify-content:center;flex:1;font-size:11.5px;font-weight:700;padding:7px 8px;border-radius:8px;text-decoration:none';
  return `
    <div style="font-family:Inter,sans-serif;width:250px;color:#133332">
      <div style="display:flex;align-items:center;gap:8px">
        <img src="${j.ikon}" alt="" style="width:30px;height:30px;border-radius:9999px;flex-shrink:0">
        <div style="min-width:0">
          <p style="font-weight:700;font-size:13.5px;margin:0;line-height:1.25">${esc(p.nama)}</p>
          <span style="display:inline-block;margin-top:2px;font-size:10.5px;font-weight:700;color:#fff;background:${j.warna};padding:2px 8px;border-radius:999px">${esc(j.label)}</span>
        </div>
      </div>
      <p style="font-size:11.5px;color:#334155;margin:8px 0 0;line-height:1.5">${esc(j.fungsi)}</p>
      <div style="margin-top:8px">
        ${p.lokasi && p.lokasi !== '-' ? isi('Lokasi', esc(p.lokasi)) : ''}
        ${p.kapasitas ? isi('Kapasitas', esc(p.kapasitas) + ' orang') : ''}
        ${isi('Warga terdata', esc(p.warga || 0) + ' orang')}
      </div>
      ${p.keterangan ? `<p style="font-size:11.5px;color:#475569;margin:7px 0 0;line-height:1.5"><b>Keterangan:</b> ${esc(p.keterangan)}</p>` : ''}
      <div style="display:flex;gap:6px;margin-top:9px">
        <a href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}" target="_blank" rel="noopener" style="${btn};background:#437118;color:#fff">Petunjuk arah</a>
        <a href="${urlCheckin}?posko=${encodeURIComponent(p.id)}" style="${btn};background:#eaf1f7;color:#1d2a62;border:1px solid #bcd2e5">Daftar warga</a>
      </div>
      ${petugas && p.dariDb ? `<button type="button" data-nonaktif-posko="${esc(p.id)}" style="display:block;width:100%;margin-top:6px;font-size:11.5px;font-weight:700;padding:7px 8px;border-radius:8px;background:#fff;color:#e11d48;border:1px solid #fecdd3;cursor:pointer">Nonaktifkan posko</button>` : ''}
    </div>`;
}

// ===== Posisi saya, titik perbaikan jalan, dan titik bantu rute (sama dengan halaman lama) =====
export const POSISI_SAYA = [-7.662301, 112.515438];
export const JALAN_PERBAIKAN = [
  { lat: -7.663360, lng: 112.514131 },
  { lat: -7.662528, lng: 112.514244 },
];
export const RUTE_VIA = [
  [-7.661847, 112.515123],
  [-7.661082, 112.515305],
  [-7.660486, 112.514801],
  [-7.660794, 112.514415],
  [-7.661539, 112.514061],
  [-7.662017, 112.513406],
  [-7.660826, 112.512473],
];
export const RUTE_URL = 'https://routing.openstreetmap.de/routed-foot/route/v1/foot/';
export const menitJalan = (m) => Math.max(1, Math.round(m / 60)); // ±3,6 km/jam di jalan lereng

export const PIN_SAYA_SVG = `<svg viewBox="0 0 34 44" width="34" height="44" style="position:absolute;left:0;top:0;filter:drop-shadow(0 2px 3px rgba(0,0,0,.4))"><path d="M17 1C8.7 1 2 7.6 2 15.8 2 27 17 43 17 43s15-16 15-27.2C32 7.6 25.3 1 17 1z" fill="#db2777" stroke="#fff" stroke-width="2.5"/><circle cx="17" cy="15.5" r="5.5" fill="#fff"/></svg>`;

export const LEGENDA_HTML = `
  <div class="legenda-head">
    <h4>Arti Simbol di Peta</h4>
    <button type="button" class="legenda-tutup" aria-label="Tutup legenda"><img src="/images/icons/tutup.svg" alt=""></button>
  </div>
  <p class="legenda-grup">Status node sensor</p>
  <div class="legenda-item"><div class="simbol"><span class="titik" style="background:#10b981"></span></div><div><b>Hijau - Aman</b><span>Kondisi lereng normal.</span></div></div>
  <div class="legenda-item"><div class="simbol"><span class="titik" style="background:#f59e0b"></span></div><div><b>Oranye - Waspada</b><span>Tanah mulai jenuh air atau bergerak. Bersiap mengungsi.</span></div></div>
  <div class="legenda-item"><div class="simbol"><span class="titik" style="background:#e11d48"></span></div><div><b>Merah - Bahaya</b><span>Risiko longsor tinggi. Segera mengungsi lewat rute evakuasi.</span></div></div>
  <div class="legenda-item"><div class="simbol"><span class="titik" style="background:#94a3b8"></span></div><div><b>Abu-abu - Belum ada data</b><span>Node belum mengirim data terbaru.</span></div></div>
  <div class="legenda-item"><div class="simbol"><img src="/images/icons/stasiun.svg" alt=""></div><div><b>Ungu - Stasiun utama</b><span>Raspberry Pi: menerima data semua node lewat LoRa dan menjalankan analisis AI.</span></div></div>
  <p class="legenda-grup">Evakuasi</p>
  <div class="legenda-item"><div class="simbol"><img src="/images/icons/posko.png" alt="" style="border-radius:9999px"></div><div><b>Posko evakuasi</b><span>Tempat warga berkumpul dan mengungsi. Ketuk ikon untuk detail posko.</span></div></div>
  <div class="legenda-item"><div class="simbol"><img src="/images/icons/posko-utama.svg" alt="" style="border-radius:9999px"></div><div><b>Posko utama</b><span>Pusat koordinasi petugas, logistik, dan data pengungsi.</span></div></div>
  <div class="legenda-item"><div class="simbol"><svg class="legenda-pin" viewBox="0 0 34 44"><path d="M17 1C8.7 1 2 7.6 2 15.8 2 27 17 43 17 43s15-16 15-27.2C32 7.6 25.3 1 17 1z" fill="#db2777" stroke="#fff" stroke-width="2.5"/><circle cx="17" cy="15.5" r="5.5" fill="#fff"/></svg></div><div><b>Posisi Anda</b><span>Lokasi Anda saat ini, titik awal rute evakuasi.</span></div></div>
  <div class="legenda-item"><div class="simbol"><span class="garis"></span></div><div><b>Rute evakuasi</b><span>Jalur jalan kaki dari posisi Anda ke posko, menghindari jalan yang sedang diperbaiki. Ketuk garis untuk jarak & waktu tempuh.</span></div></div>
  <p class="legenda-grup">Laporan hambatan jalan</p>
  <div class="legenda-item"><div class="simbol"><img src="/images/icons/hazard-ditutup.png" alt=""></div><div><b>Jalan ditutup / longsor</b><span>Jalan tertimbun atau ditutup. Jangan dilewati.</span></div></div>
  <div class="legenda-item"><div class="simbol"><img src="/images/icons/hazard-perbaikan.png" alt=""></div><div><b>Perbaikan jalan</b><span>Ada perbaikan atau perawatan. Lewati dengan hati-hati.</span></div></div>
  <div class="legenda-item"><div class="simbol"><img src="/images/icons/hazard-genangan.png" alt=""></div><div><b>Genangan air / licin</b><span>Jalan tergenang atau licin. Waspada saat melintas.</span></div></div>
  <div class="legenda-item"><div class="simbol"><img src="/images/icons/hazard-alternatif.png" alt=""></div><div><b>Jalur alternatif aman</b><span>Jalan pengganti yang aman dilalui.</span></div></div>
  <div class="legenda-item"><div class="simbol"><img src="/images/icons/hazard-ditutup.png" alt="" style="opacity:.75"></div><div><b>Ikon sedikit pudar</b><span>Laporan warga yang belum diverifikasi kader.</span></div></div>
  <div class="legenda-item"><div class="simbol"><span class="legenda-plus"><span class="material-symbols-outlined">add</span></span></div><div><b>Tombol tambah</b><span>Ketuk lalu pilih titik di peta untuk melaporkan hambatan atau penutupan jalan.</span></div></div>`;
