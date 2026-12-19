/**
 * Laporan hambatan jalan dari warga (tanpa login), pindahan HazardReportController.
 *   GET  : daftar laporan aktif untuk peta
 *   POST : simpan laporan baru (wajib foto), berlabel "belum diverifikasi" sampai dicek kader.
 *          Bila admin/kader yang melapor: langsung terverifikasi atas nama petugas (sama dengan Laravel).
 * Batas: 5 laporan per 10 menit per alamat IP (sama seperti throttle:5,10 di Laravel).
 */
import { connection } from 'next/server';
import { cekLaporan, simpanLaporan, untukPeta } from '@/lib/laporan';
import { sesiSaatIni } from '@/lib/sesi';

const BATAS = 5;
const JENDELA_MS = 10 * 60 * 1000;
const riwayat = new Map(); // ip -> [waktu kirim]

function kenaBatas(ip) {
  const now = Date.now();
  const list = (riwayat.get(ip) || []).filter((t) => now - t < JENDELA_MS);
  if (list.length >= BATAS) { riwayat.set(ip, list); return true; }
  list.push(now);
  riwayat.set(ip, list);
  if (riwayat.size > 5000) riwayat.clear(); // jaga memori
  return false;
}

export async function GET() {
  await connection();
  return Response.json({ reports: await untukPeta() }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request) {
  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'lokal';
  if (kenaBatas(ip)) {
    return Response.json({ message: 'Terlalu banyak laporan. Coba lagi beberapa menit lagi.' }, { status: 429 });
  }

  let body;
  try { body = await request.json(); } catch { body = null; }
  const { data, error } = cekLaporan(body);
  if (error) return Response.json({ message: error }, { status: 422 });

  try {
    const petugas = await sesiSaatIni();
    const { report, tanpaFoto } = await simpanLaporan(data, petugas);
    const pesan = petugas
      ? 'Laporan tersimpan dan langsung tampil di peta.'
      : 'Terima kasih. Laporan tampil di peta dengan label "belum diverifikasi" sampai dicek kader.';
    return Response.json({
      message: pesan + (tanpaFoto ? ' (Foto belum bisa disimpan karena database belum disiapkan.)' : ''),
      report,
    }, { status: 201 });
  } catch (e) {
    console.error('[laporan-jalan]', e.message);
    return Response.json({ message: 'Laporan belum tersimpan. Coba lagi sebentar lagi.' }, { status: 500 });
  }
}
