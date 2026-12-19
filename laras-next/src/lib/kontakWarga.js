/**
 * Nomor WhatsApp warga penerima peringatan, per desa (tabel warga_contacts, sama dengan Laravel).
 * desa NULL = menerima peringatan untuk semua desa (mis. grup BPBD).
 * Modul ini HANYA menyimpan / menghapus nomor. Tidak ada yang mengirim WhatsApp dari Next.js;
 * pengiriman tetap dilakukan alur peringatan Laravel/n8n setelah kader menyetujui lewat WA.
 */
import { query } from './db';

/** "0812-3456 7890" / "+62812..." / "62812...@s.whatsapp.net" -> "62812..." (sama dengan WhatsAppAlertService::normalizePhone) */
export function normalNomor(p) {
  let s = String(p ?? '');
  if (s.includes('@')) s = s.slice(0, s.indexOf('@'));
  s = s.replace(/\D/g, '');
  if (s.startsWith('0')) s = '62' + s.slice(1);
  if (s.startsWith('8')) s = '62' + s;
  return s;
}

/** Banyak nomor sekaligus, dipisah koma / titik koma / baris baru. Id grup "xxx@g.us" disimpan apa adanya. (= parseTargets) */
export function uraiNomor(raw) {
  const out = [];
  for (let t of String(raw ?? '').split(/[,;\n]+/)) {
    t = t.trim();
    if (!t) continue;
    if (!t.includes('@')) {
      t = normalNomor(t);
      if (t.length < 9) continue;
    }
    if (t.length <= 60 && !out.includes(t)) out.push(t);
  }
  return out;
}

export async function daftarKontak() {
  return query("select id, desa, name, phone from warga_contacts order by coalesce(desa, ''), name, phone");
}

export async function daftarDesa() {
  const rows = await query('select distinct desa from sensor_nodes where desa is not null');
  return [...new Set(rows.map((r) => String(r.desa).trim()).filter(Boolean))].sort();
}
