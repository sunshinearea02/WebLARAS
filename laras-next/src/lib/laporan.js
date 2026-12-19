/**
 * Laporan hambatan jalan di peta evakuasi (tabel hazard_reports), pindahan dari
 * app/Models/HazardReport.php dan HazardReportController@store.
 * Foto laporan disimpan di kolom hazard_reports.photo (data URL JPEG). Bila kolom itu belum dibuat di
 * database (lihat Downloads/tambah-kolom-foto-laporan.sql), laporan tetap tersimpan tanpa foto.
 */
import { query, first, safe } from './db';
import { LARAS } from './laras';
import { wibMs, sejak } from './sensor';

export const JENIS = [
  'Jalan Ditutup / Longsor',
  'Perbaikan Jalan',
  'Genangan Air / Banjir',
  'Akses Alternatif Aman',
];

/** Laporan yang lebih lama dari ini tidak ditampilkan lagi di peta. */
export const TAMPIL_HARI = 14;

/** Waktu sekarang dalam WIB sebagai teks 'YYYY-MM-DD HH:MM:SS' (Laravel menyimpan created_at dalam WIB). */
function sekarangWib(offsetMs = 0) {
  const d = new Date(Date.now() + 7 * 3600 * 1000 + offsetMs);
  return d.toISOString().slice(0, 19).replace('T', ' ');
}

/** Data untuk peta: tanpa user_id / verified_by. */
function toMap(r, now = Date.now()) {
  const t = r.created_at ? wibMs(r.created_at) : null;
  return {
    id: r.id,
    type: r.type,
    lat: Number(r.latitude),
    lng: Number(r.longitude),
    desc: r.description,
    pelapor: r.source === 'petugas' ? 'Petugas' : (r.reporter_name || 'Warga'),
    source: r.source,
    status: r.status,
    waktu: t ? sejak(t, now) : null,
    foto: r.ada_foto ? `/api/laporan-jalan/foto/${r.id}` : null,
  };
}

/** Foto maksimal ±700 KB setelah diperkecil di HP. */
export const MAKS_FOTO = 700 * 1024;

let kolomFoto = { nilai: null, waktu: 0 };
/** Apakah kolom hazard_reports.photo sudah ada (dicek ulang tiap 5 menit). */
export async function adaKolomFoto() {
  if (kolomFoto.nilai !== null && Date.now() - kolomFoto.waktu < 300000) return kolomFoto.nilai;
  let ada = true;
  try { await query('select photo from hazard_reports where 1 = 0'); } catch { ada = false; }
  kolomFoto = { nilai: ada, waktu: Date.now() };
  return ada;
}

export async function untukPeta() {
  return safe(async () => {
    const foto = (await adaKolomFoto()) ? ', (photo is not null) as ada_foto' : '';
    const rows = await query(
      `select id, type, latitude, longitude, description, reporter_name, source, status, created_at${foto}
         from hazard_reports
        where status in ('menunggu', 'terverifikasi') and created_at >= ?
        order by created_at desc limit 200`,
      [sekarangWib(-TAMPIL_HARI * 86400 * 1000)],
    );
    return rows.map((r) => toMap(r));
  }, []); // tabel belum ada: peta tetap tampil
}

/**
 * Cek isi form laporan warga. Mengembalikan { data } kalau valid, atau { error } kalau tidak.
 * Titik harus di sekitar wilayah pantau (±0,2°), sama seperti di Laravel.
 */
export function cekLaporan(body) {
  const [clat, clng] = LARAS.center;
  const type = String(body?.type ?? '');
  const lat = Number(body?.lat);
  const lng = Number(body?.lng);
  const desc = body?.desc == null ? null : String(body.desc).trim();
  const nama = body?.reporter_name == null ? null : String(body.reporter_name).trim();

  if (!JENIS.includes(type)) return { error: 'Jenis hambatan tidak dikenal.' };
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return { error: 'Pilih titik hambatan di peta dulu.' };
  if (Math.abs(lat - clat) > 0.2 || Math.abs(lng - clng) > 0.2) return { error: 'Titik laporan berada di luar wilayah pantau LARAS.' };
  if (desc && desc.length > 300) return { error: 'Keterangan maksimal 300 huruf.' };
  if (nama && nama.length > 60) return { error: 'Nama pelapor maksimal 60 huruf.' };

  const foto = body?.foto == null || body.foto === '' ? null : String(body.foto);
  if (!foto) return { error: 'Tambahkan foto hambatan dulu.' };
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(foto)) return { error: 'Format foto tidak dikenali. Ambil ulang fotonya.' };
  if (foto.length > MAKS_FOTO * 1.37) return { error: 'Foto terlalu besar. Ambil ulang fotonya.' };

  return { data: { type, lat, lng, desc: desc || null, nama: nama || null, foto } };
}

/**
 * Simpan laporan. Warga: status "menunggu" sampai dicek kader.
 * Petugas (admin/kader login): langsung "terverifikasi" atas nama petugas, sama dengan Laravel.
 * Mengembalikan { report, tanpaFoto } (tanpaFoto = kolom foto belum ada di database).
 */
export async function simpanLaporan({ type, lat, lng, desc, nama, foto }, petugas = null) {
  const now = sekarangWib();
  const pakaiFoto = !!foto && (await adaKolomFoto());
  const kolom = ['type', 'latitude', 'longitude', 'description', 'reporter_name', 'source', 'status', 'user_id', 'verified_by', 'verified_at', 'created_at', 'updated_at'];
  const nilai = [type, lat, lng, desc, petugas ? petugas.nama : nama, petugas ? 'petugas' : 'warga', petugas ? 'terverifikasi' : 'menunggu',
    petugas?.id ?? null, petugas?.id ?? null, petugas ? now : null, now, now];
  if (pakaiFoto) { kolom.push('photo'); nilai.push(foto); }
  const rows = await query(
    `insert into hazard_reports (${kolom.join(', ')}) values (${kolom.map(() => '?').join(', ')})
     returning id, type, latitude, longitude, description, reporter_name, source, status, created_at${pakaiFoto ? ', (photo is not null) as ada_foto' : ''}`,
    nilai,
  );
  return { report: toMap(rows[0]), tanpaFoto: !!foto && !pakaiFoto };
}

/** Foto satu laporan: { tipe, data(Buffer) } atau null. */
export async function fotoLaporan(id) {
  if (!(await adaKolomFoto())) return null;
  const r = await safe(() => first('select photo from hazard_reports where id = ?', [id]), null);
  const m = String(r?.photo || '').match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
  return m ? { tipe: m[1], data: Buffer.from(m[2], 'base64') } : null;
}
