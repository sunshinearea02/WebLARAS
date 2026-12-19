/**
 * Data check-in warga di posko (tabel evacuation_checkins), pindahan EvacuationMapController
 * @checkinPage dan @getCheckins. Pencatatan & hapus ada di src/app/check-in/actions.js (khusus petugas).
 */
import { query, safe } from './db';
import { wibMs } from './sensor';

export const KONDISI = ['Sehat', 'Luka Ringan', 'Luka Berat', 'Lansia / Rentan'];

/** "19 Des 23:40" dalam WIB. */
function waktuWib(ts) {
  if (!ts) return '';
  const d = new Date(wibMs(ts));
  if (isNaN(d)) return '';
  const f = (o) => d.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', ...o });
  return `${f({ day: '2-digit', month: 'short' })} ${f({ hour: '2-digit', minute: '2-digit', hour12: false })}`;
}

export async function semuaCheckin() {
  return safe(async () => {
    const rows = await query(
      `select id, posko_id, lokasi_posko, nama_lengkap, asal, usia, kondisi, created_at
         from evacuation_checkins order by created_at desc, id desc`,
    );
    return rows.map((r) => ({
      id: r.id,
      posko_id: r.posko_id == null ? null : String(r.posko_id),
      lokasi_posko: r.lokasi_posko,
      nama_lengkap: r.nama_lengkap,
      asal: r.asal,
      usia: r.usia,
      kondisi: r.kondisi,
      waktu: waktuWib(r.created_at),
    }));
  }, []); // tabel belum ada: halaman tetap tampil
}
