/**
 * LARAS – asisten siaga longsor (pindahan ChatbotController Laravel, isi & aturannya sama).
 *  1. Kumpulkan konteks nyata: sensor terbaru, tren ±1 jam, prediksi AI, status tiap node, cuaca BMKG, posko, panduan.
 *  2. Kirim ke Gemini (systemInstruction + riwayat percakapan).
 *  3. Kalau Gemini tidak tersedia (GEMINI_API_KEY kosong, kuota habis, timeout): jawaban berbasis aturan dari data yang sama.
 */
import { query, safe } from './db';
import { mapRow, wibMs, nodesForMap, daftarPosko } from './sensor';
import { cuacaBmkg } from './bmkg';

const MODEL = 'gemini-2.5-flash';
/** Ambang kelembapan yang sama dengan tampilan web (persen). */
const MOIST_BASAH = 55;
const MOIST_JENUH = 75;

const num = (v) => (v === null || v === undefined || v === '' ? null : Number(v));
const bulat = (v, d = 1) => (v === null ? null : Math.round(v * 10 ** d) / 10 ** d);
const fmtWaktu = (ms, opsi) => new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', ...opsi }).format(ms);

function teksPrediksi(p, kolom) {
  let v = p?.[kolom];
  if (v == null) return null;
  if (typeof v === 'string' && v.trim().startsWith('[')) { try { v = JSON.parse(v); } catch { /* biarkan teks */ } }
  if (Array.isArray(v)) v = v.filter(Boolean).join('; ');
  v = String(v).trim();
  return v ? v.slice(0, 400) : null;
}

const delta = (a, b) => (a == null || b == null ? null : bulat(a - b));

/** Perkiraan menit sampai kelembapan dangkal menyentuh ambang (regresi linear 12 data terakhir). */
function estimasiKelembapan(recent) {
  const rows = recent.slice(0, 12).reverse();
  const vals = rows.map((r) => r.moisture_percent).filter((v) => v != null);
  if (vals.length < 4) return null;
  const n = vals.length, mx = (n - 1) / 2, my = vals.reduce((s, v) => s + v, 0) / n;
  let a = 0, b = 0;
  vals.forEach((y, x) => { a += (x - mx) * (y - my); b += (x - mx) ** 2; });
  const slope = b ? a / b : 0;
  const t = rows.map((r) => wibMs(r.timestamp) / 1000);
  const gaps = [];
  for (let i = 1; i < t.length; i++) if (t[i] - t[i - 1] > 0) gaps.push(t[i] - t[i - 1]);
  const step = gaps.length ? gaps.reduce((s, v) => s + v, 0) / gaps.length : 60;
  const kini = vals[vals.length - 1];
  if (slope > 0.05 && kini < MOIST_JENUH) {
    const m = Math.round(((MOIST_JENUH - kini) / slope) * step / 60);
    if (m > 0 && m < 1440) return `Jika tren naik berlanjut, tanah permukaan bisa mencapai kondisi jenuh (${MOIST_JENUH}%) dalam sekitar ${m} menit.`;
  }
  if (slope < -0.05 && kini > MOIST_BASAH) {
    const m = Math.round(((kini - MOIST_BASAH) / Math.abs(slope)) * step / 60);
    if (m > 0 && m < 1440) return `Jika tren turun berlanjut, tanah permukaan bisa kembali di bawah ${MOIST_BASAH}% dalam sekitar ${m} menit.`;
  }
  return null;
}

export async function bangunKonteks() {
  const mentah = await safe(() => query('SELECT * FROM sensor_data ORDER BY timestamp DESC, id DESC LIMIT 60'), []);
  const recent = mentah.map((r) => mapRow(r));
  const last = recent[0] || null;
  const pred = last ? (await safe(() => query('SELECT * FROM ai_predictions WHERE sensor_data_id = ?', [last.id]), []))[0] : null;
  const lastM = last ? mapRow(mentah[0], pred) : null;

  const now = Date.now();
  const ts = lastM?.timestamp ? wibMs(lastM.timestamp) : null;
  const cur = {
    waktu: ts ? fmtWaktu(ts, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) : null,
    umur_menit: ts ? Math.max(0, Math.round((now - ts) / 60000)) : null,
    status: String(lastM?.status ?? 'UNKNOWN').toUpperCase() || 'UNKNOWN',
    prediksi: String(lastM?.forecast_status ?? '').toUpperCase() || null,
    yakin_rf: bulat(lastM?.rf_confidence ?? null),
    yakin_lstm: bulat(lastM?.lstm_confidence ?? null),
    tanah_dangkal: bulat(lastM?.moisture_percent ?? null),
    tanah_dalam: bulat(lastM?.moisture_percent_deep ?? null),
    hujan: bulat(num(lastM?.rainfall_mm)),
    pitch: bulat(num(lastM?.pitch), 2),
    roll: bulat(num(lastM?.roll), 2),
    getaran: bulat(lastM?.vibration ?? null, 3),
    baterai: num(lastM?.battery_percent),
    alasan: teksPrediksi(pred, 'reasons'),
    kualitas_data: teksPrediksi(pred, 'data_quality'),
  };

  let trend = { ada: false };
  if (lastM && ts && recent.length >= 2) {
    let ref = recent[recent.length - 1];
    for (const r of recent) if (wibMs(r.timestamp) >= ts - 3600e3) ref = r;
    if (ref && ref.id !== lastM.id) {
      const refTs = wibMs(ref.timestamp);
      const p = num(lastM.pitch), rp = num(ref.pitch);
      trend = {
        ada: true,
        rentang_menit: Math.round((ts - refTs) / 60000),
        delta_dangkal: delta(lastM.moisture_percent, ref.moisture_percent),
        delta_dalam: delta(lastM.moisture_percent_deep, ref.moisture_percent_deep),
        delta_miring: p !== null && rp !== null ? bulat(Math.max(Math.abs(p - rp), Math.abs((num(lastM.roll) ?? 0) - (num(ref.roll) ?? 0))), 2) : null,
        hujan_tercatat: recent.some((r) => wibMs(r.timestamp) >= refTs && (num(r.rainfall_mm) ?? 0) > 0),
        status_berubah: String(ref.status ?? '').toUpperCase() !== cur.status ? (String(ref.status ?? '').toUpperCase() || 'UNKNOWN') : null,
      };
    }
  }

  const [nodes, posko, cuaca] = await Promise.all([nodesForMap(), daftarPosko(), safe(() => cuacaBmkg(), null)]);
  return {
    cur, trend,
    estimasi: estimasiKelembapan(recent),
    nodes: nodes.map((n) => ({ kode: n.node_code ?? '-', nama: n.node_name ?? n.node_code ?? '-', desa: n.desa || null, status: n.status_label ?? n.status, baterai: n.battery })),
    posko: posko.map((p) => ({ nama: p.nama, lokasi: p.lokasi })),
    cuaca,
    sekarang: fmtWaktu(now, { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
  };
}

const ARTI = { AMAN: 'kondisi normal', WASPADA: 'siaga, tanah jenuh air atau mulai bergerak', BAHAYA: 'risiko longsor tinggi, evakuasi', PENDING: 'data masuk tetapi belum dianalisis AI' };
const kataTanah = (v) => (v == null ? 'tidak terbaca' : v > MOIST_JENUH ? 'sangat basah / jenuh' : v > MOIST_BASAH ? 'basah' : v > 30 ? 'lembap normal' : 'kering');
const kataHujan = (r) => (r == null ? 'tidak terbaca' : r > 50 ? 'hujan sangat lebat' : r > 20 ? 'hujan lebat' : r > 5 ? 'hujan sedang' : r > 0 ? 'hujan ringan' : 'tidak hujan');
const fmt = (v, u = '') => (v == null ? 'tidak tersedia' : `${v}${u}`);
const fmtDelta = (v) => (v == null ? 'tidak tersedia' : `${v > 0 ? '+' : ''}${v} poin`);
const cuacaAda = (w) => w && !['Tidak tersedia', 'Gagal memuat cuaca', 'N/A', ''].includes(w.condition ?? '');

export function instruksiSistem(ctx, mode) {
  const c = ctx.cur, L = [];
  L.push('Kamu adalah LARAS (Landslide Alert and Rescue Adaptive System), asisten siaga longsor resmi di website LARAS Control Center buatan tim Institut Teknologi Sepuluh Nopember (ITS). Wilayah pilot: Kecamatan Pacet, Kabupaten Mojokerto, Jawa Timur.');
  L.push('Tugasmu: menjelaskan kondisi lereng dari data sensor, memberi saran keselamatan yang jelas, dan membantu warga menemukan posko evakuasi. Selalu sebut dirimu "LARAS". Jangan pernah menyebut nama lain.', '');
  L.push(mode === 'warga'
    ? 'GAYA BAHASA (WARGA): Pengguna adalah warga awam. Pakai bahasa Indonesia sehari-hari yang hangat dan menenangkan. Hindari istilah teknis (pitch, roll, LSTM, RF, confidence, mm/jam, akselerometer). Terjemahkan angka ke kata: kering, lembap, basah, sangat basah/jenuh, tidak hujan, hujan ringan/sedang/lebat. Kalimat pendek. Fokus pada: aman atau tidak, apa yang harus dilakukan, ke mana mengungsi.'
    : 'GAYA BAHASA (PETUGAS): Pengguna adalah kader/admin. Boleh memakai istilah teknis dan angka, sebutkan sumber angka (sensor, prediksi RF/LSTM, BMKG). Tetap ringkas dan terstruktur.', '');
  L.push(`WAKTU SEKARANG: ${ctx.sekarang}`, '', '== DATA SENSOR TERBARU ==');
  if (c.waktu) {
    L.push(`Waktu data: ${c.waktu} (${c.umur_menit !== null ? `${c.umur_menit} menit lalu` : 'waktu tidak diketahui'})`);
    if (c.umur_menit !== null && c.umur_menit > 15) L.push('PERHATIAN: data sudah lebih dari 15 menit tidak diperbarui, sensor mungkin offline. Sampaikan ini kepada pengguna dan jangan menyatakan kondisi pasti aman.');
    L.push(`Status lereng: ${c.status} (${ARTI[c.status] || 'belum diketahui'})`);
    L.push('Prediksi 1 jam ke depan: ' + (c.prediksi || 'belum tersedia') + (c.yakin_rf !== null ? ` (keyakinan Random Forest ${c.yakin_rf}%)` : '') + (c.yakin_lstm !== null ? `, keyakinan LSTM ${c.yakin_lstm}%` : ''));
    L.push(`Kelembapan tanah permukaan (±25 cm): ${fmt(c.tanah_dangkal, '%')} -> ${kataTanah(c.tanah_dangkal)}`);
    L.push(`Kelembapan tanah dalam (±75 cm): ${fmt(c.tanah_dalam, '%')} -> ${kataTanah(c.tanah_dalam)}`);
    L.push(`Curah hujan di lokasi sensor: ${fmt(c.hujan, ' mm/jam')} -> ${kataHujan(c.hujan)}`);
    L.push(`Kemiringan tiang sensor: pitch ${fmt(c.pitch, '°')}, roll ${fmt(c.roll, '°')}; getaran ${fmt(c.getaran, ' g')}`);
    if (c.baterai !== null) L.push(`Baterai node: ${c.baterai}%`);
    if (c.alasan) L.push(`Alasan status dari AI: ${c.alasan}`);
    if (c.kualitas_data) L.push(`Catatan kualitas data: ${c.kualitas_data}`);
  } else L.push('Belum ada data sensor di sistem. Katakan dengan jujur bahwa data belum tersedia.');

  const t = ctx.trend;
  L.push('', '== PERUBAHAN SEKITAR 1 JAM TERAKHIR ==');
  if (t.ada) {
    L.push(`Rentang perbandingan: ${t.rentang_menit} menit.`);
    L.push(`Perubahan kelembapan permukaan: ${fmtDelta(t.delta_dangkal)}; tanah dalam: ${fmtDelta(t.delta_dalam)}.`);
    L.push(`Perubahan kemiringan maksimum: ${fmt(t.delta_miring, '°')} (>=1° perlu dicek kader, >=3° tanda bergerak).`);
    L.push(`Hujan tercatat dalam periode ini: ${t.hujan_tercatat ? 'ya' : 'tidak'}.`);
    if (t.status_berubah) L.push(`Status berubah dari ${t.status_berubah} menjadi ${c.status}.`);
  } else L.push('Belum cukup data untuk membandingkan.');
  if (ctx.estimasi) L.push('Estimasi: ' + ctx.estimasi);

  L.push('', '== STATUS TIAP NODE SENSOR ==');
  for (const n of ctx.nodes) L.push(`- ${n.nama} (${n.kode}${n.desa ? `, desa ${n.desa}` : ''}): ${n.status}${n.baterai != null ? `, baterai ${n.baterai}%` : ''}`);
  if (!ctx.nodes.length) L.push('- belum ada node terdaftar');

  L.push('', '== CUACA BMKG ==');
  const w = ctx.cuaca;
  if (cuacaAda(w)) {
    L.push(`Lokasi: ${w.location ?? 'Pacet, Mojokerto'}. Kondisi: ${w.condition}${w.temp != null ? `, suhu ${w.temp}°C` : ''}${w.humidity != null ? `, kelembapan udara ${w.humidity}%` : ''}, perkiraan hujan ${w.rainfall ?? 0} mm.`);
  } else L.push('Data cuaca BMKG sedang tidak tersedia.');

  L.push('', '== POSKO EVAKUASI ==');
  for (const p of ctx.posko) L.push(`- ${p.nama}: ${p.lokasi}`);
  L.push('Rute dan posko terdekat bisa dilihat di menu "Peta Evakuasi" di website ini. Setiba di posko, warga melapor (check-in) ke kader.');

  L.push('', '== PENGETAHUAN LARAS ==',
    '- AMAN: lereng stabil, beraktivitas biasa, tetap kenali rute evakuasi dan siapkan tas siaga.',
    '- WASPADA: tanah jenuh air atau mulai bergerak. Siapkan tas siaga, jauhi tebing, siapkan lansia/anak, ikuti arahan kader.',
    '- BAHAYA: risiko longsor tinggi. Segera ke posko lewat rute evakuasi, jangan ambil jalan pintas, dahulukan lansia/anak/disabilitas, lalu check-in di posko. Status BAHAYA diverifikasi kader lebih dulu (human in the loop), tetapi warga yang merasa terancam boleh langsung menjauh dan menghubungi 112.',
    `- Ambang kelembapan di web: di atas ${MOIST_BASAH}% basah, di atas ${MOIST_JENUH}% jenuh.`,
    '- Tanda alam longsor: retakan baru di tanah/tembok sejajar lereng, rembesan atau mata air baru, air sumur tiba-tiba keruh, pohon/tiang/pagar miring, suara gemuruh dari lereng, pintu/jendela sulit dibuka.',
    '- Isi tas siaga: dokumen penting (KTP, KK, surat tanah) dalam plastik, obat-obatan pribadi, senter dan baterai, air minum dan makanan ringan, uang tunai, pakaian ganti, jas hujan, peluit, power bank, nomor penting.',
    '- Setelah longsor: jangan kembali ke lokasi sebelum dinyatakan aman oleh BPBD/kader, waspadai longsor susulan, laporkan korban/kerusakan.',
    '- Cara kerja: sensor kelembapan tanah 2 kedalaman, penakar hujan, dan sensor gerak (IMU) di lereng mengirim data lewat radio LoRa 920 MHz ke gateway Raspberry Pi di posko; AI (Random Forest + LSTM + aturan fisik) menilai status dan memperkirakan 60 menit ke depan; peringatan dikirim ke kader.',
    '- Kontak darurat (mengikuti BPBD Provinsi Jawa Timur): 117; Pusdalops PB BPBD Jatim via WhatsApp +62 812 317 80000 atau +62 813 3200 9050; BPBD Kabupaten Mojokerto: Pusdalops 0811-3639-887, kantor (0321) 325470; darurat umum 112 (gratis). Daftar lengkap di halaman Kontak & Alamat web LARAS (/kontak-darurat).');

  L.push('', '== ATURAN MENJAWAB ==',
    '1. Jawab langsung inti pertanyaan, lalu beri saran tindakan bila relevan. Panjang ideal 2-6 kalimat atau maksimal 5 poin bernomor.',
    '2. Hanya gunakan angka dan fakta dari data di atas. Jangan mengarang lokasi, angka, atau kejadian. Jika data tidak ada, katakan jujur dan sarankan bertanya ke kader desa.',
    '3. Jika status WASPADA/BAHAYA atau pengguna menyebut tanda bahaya (retakan, gemuruh, tanah bergerak, ada korban), utamakan keselamatan: suruh menjauh dari lereng, menuju posko, dan hubungi 112.',
    '4. Jangan pernah menyatakan "pasti aman 100%". LARAS adalah alat bantu, keputusan evakuasi mengikuti arahan kader/BPBD.',
    '5. Untuk pertanyaan di luar topik longsor, cuaca, evakuasi, atau sistem LARAS, jawab singkat dengan sopan lalu arahkan kembali ke topik keselamatan.',
    '6. Tulis teks biasa tanpa markdown (tanpa **, *, #, tabel). Untuk daftar, tulis setiap nomor di baris baru seperti "1. ...".');
  return L.join('\n');
}

function bersihkan(t) {
  return t.replace(/\*\*(.*?)\*\*/gs, '$1')
    .replace(/(?<!\w)\*(?!\s)(.*?)(?<!\s)\*(?!\w)/gs, '$1')
    .replace(/^\s*[*\-•]\s+/gm, '- ')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/→|=>/g, ':')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function tanyaGemini(apiKey, system, history, pesan) {
  const contents = history.slice(-8).map((h) => ({ role: h.role === 'ai' ? 'model' : 'user', parts: [{ text: h.text }] }));
  while (contents.length && contents[0].role !== 'user') contents.shift(); // giliran pertama harus dari user
  contents.push({ role: 'user', parts: [{ text: pesan }] });
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      signal: AbortSignal.timeout(25000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents,
        generationConfig: { temperature: 0.3, maxOutputTokens: 900, thinkingConfig: { thinkingBudget: 0 } },
        safetySettings: [{ category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' }],
      }),
    });
    if (!res.ok) { console.warn('LARAS chatbot: Gemini error', res.status); return null; }
    const cand = (await res.json())?.candidates?.[0];
    let text = (cand?.content?.parts ?? []).map((p) => p.text ?? '').join('').trim();
    if (!text) return null;
    if (cand.finishReason === 'MAX_TOKENS') {
      const cut = Math.max(text.lastIndexOf('.'), text.lastIndexOf('\n'));
      if (cut > 40) text = text.slice(0, cut + 1);
    }
    return bersihkan(text);
  } catch (e) {
    console.warn('LARAS chatbot: Gemini tidak bisa dihubungi', e?.name);
    return null;
  }
}

/** Cadangan tanpa AI (berbasis aturan, dari data yang sama). */
export function jawabanLokal(pesan, ctx, mode) {
  const q = pesan.toLowerCase(), c = ctx.cur;
  const ada = (kata) => kata.some((w) => q.includes(w));
  let status = {
    AMAN: 'Saat ini status lereng AMAN. Silakan beraktivitas seperti biasa, tetap waspada bila hujan deras dan lama.',
    WASPADA: 'Saat ini status lereng WASPADA. Siapkan tas siaga, jauhi tebing, dan ikuti arahan kader desa.',
    BAHAYA: 'Saat ini status lereng BAHAYA. Segera menuju posko evakuasi terdekat dan hubungi 112 bila perlu bantuan.',
  }[c.status] || 'Status lereng belum bisa dipastikan karena data sensor belum tersedia. Tetap perhatikan tanda alam dan arahan kader.';
  if (c.umur_menit !== null && c.umur_menit > 15) status += ` Catatan: data terakhir masuk ${c.umur_menit} menit lalu, sensor mungkin sedang tidak mengirim.`;
  const posko = ctx.posko.map((p, i) => `${i + 1}. ${p.nama} (${p.lokasi})`).join('\n');

  if (ada(['mengungsi', 'evakuasi', 'posko', 'ke mana', 'kemana', 'rute', 'titik kumpul'])) {
    return `Posko evakuasi LARAS di wilayah Pacet:\n${posko}\nLihat rute tercepat di menu Peta Evakuasi. Setiba di posko, laporkan diri (check-in) ke kader.`;
  }
  if (ada(['tanda', 'ciri', 'gejala'])) {
    return 'Tanda-tanda akan terjadi longsor:\n1. Retakan baru di tanah atau tembok, terutama sejajar lereng.\n2. Muncul rembesan atau mata air baru, atau air sumur tiba-tiba keruh.\n3. Pohon, tiang listrik, atau pagar mulai miring.\n4. Suara gemuruh dari arah lereng saat atau setelah hujan deras.\n5. Pintu atau jendela tiba-tiba sulit dibuka.\nJika melihat tanda ini, segera menjauh dari lereng dan beri tahu kader atau hubungi 112.';
  }
  if (ada(['tas siaga', 'siapkan', 'persiapan', 'bawa apa', 'perlengkapan'])) {
    return 'Isi tas siaga bencana:\n1. Dokumen penting (KTP, KK, surat tanah) dalam plastik.\n2. Obat-obatan pribadi dan P3K.\n3. Senter, baterai cadangan, dan power bank.\n4. Air minum, makanan ringan, dan uang tunai.\n5. Pakaian ganti, jas hujan, dan peluit.\nLetakkan tas di dekat pintu agar mudah dibawa saat harus mengungsi.';
  }
  if (ada(['nomor', 'telepon', 'kontak', 'hubungi', 'darurat'])) {
    return 'Nomor darurat:\n1. 117, layanan darurat bencana.\n2. Pusdalops PB BPBD Jatim (WhatsApp): +62 812 317 80000 atau +62 813 3200 9050.\n3. BPBD Kabupaten Mojokerto: Pusdalops 0811-3639-887, kantor (0321) 325470.\n4. 112, panggilan darurat umum gratis.\nAlamat lengkap ada di halaman Kontak & Alamat (/kontak-darurat).';
  }
  if (ada(['cuaca', 'bmkg', 'suhu'])) {
    const w = ctx.cuaca;
    const cw = cuacaAda(w) ? `Menurut BMKG, cuaca di ${w.location ?? 'Pacet'} saat ini ${w.condition}${w.temp != null ? ` dengan suhu ${w.temp}°C` : ''}.` : 'Data cuaca BMKG sedang tidak tersedia.';
    return `${cw} Di lokasi sensor: ${kataHujan(c.hujan)}. ${status}`;
  }
  if (ada(['hujan'])) return `Di lokasi sensor saat ini ${kataHujan(c.hujan)}. Tanah permukaan ${kataTanah(c.tanah_dangkal)}. ${status}`;
  if (ada(['prediksi', 'perkiraan', 'nanti', 'jam ke depan', 'akan'])) {
    return `${c.prediksi ? `Perkiraan 1 jam ke depan: ${c.prediksi}.` : 'Perkiraan 1 jam ke depan belum tersedia.'}${ctx.estimasi ? ' ' + ctx.estimasi : ''} Perkiraan bisa berubah, tetap ikuti arahan kader.`;
  }
  if (ada(['laras', 'cara kerja', 'sistem', 'kamu siapa', 'siapa kamu'])) {
    return 'Saya LARAS, asisten siaga longsor dari tim ITS. Sensor di lereng mengukur kebasahan tanah, hujan, dan gerakan tanah, lalu mengirim datanya lewat radio LoRa ke posko. Komputer di posko menilai status Aman, Waspada, atau Bahaya dan memperkirakan kondisi 1 jam ke depan, lalu kader menerima peringatan.';
  }
  const detail = mode === 'teknis'
    ? ` Kelembapan dangkal ${fmt(c.tanah_dangkal, '%')}, dalam ${fmt(c.tanah_dalam, '%')}, hujan ${fmt(c.hujan, ' mm/jam')}, prediksi ${c.prediksi || 'belum ada'}.`
    : ` Tanah permukaan ${kataTanah(c.tanah_dangkal)}, ${kataHujan(c.hujan)}.`;
  return status + detail;
}
