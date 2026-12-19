/**
 * Koneksi database LARAS (hanya dipakai di server, tidak pernah dikirim ke browser).
 *
 *   Produksi (Vercel)  : DATABASE_URL=postgresql://...   -> Supabase (Postgres), sama dengan Laravel
 *   Uji lokal          : DATABASE_URL=sqlite:C:/path/laras.sqlite  -> SQLite bawaan Node (node:sqlite)
 *
 * Tulis SQL dengan tanda tanya (?) sebagai tempat nilai. Untuk Postgres otomatis diubah jadi $1, $2, ...
 * Gunakan SQL yang jalan di dua-duanya (hindari fungsi khusus Postgres).
 */
let pool = null;
let sqlite = null;

function url() {
  const u = process.env.DATABASE_URL;
  if (!u) throw new Error('DATABASE_URL belum diisi di .env.local');
  return u;
}

export function isSqlite() {
  return url().startsWith('sqlite:');
}

async function getPool() {
  if (pool) return pool;
  const pg = (await import('pg')).default;
  // timestamp tanpa zona (WIB) dikembalikan apa adanya sebagai teks, seperti di Laravel
  pg.types.setTypeParser(1114, (v) => v);
  pg.types.setTypeParser(1184, (v) => v);
  pg.types.setTypeParser(1082, (v) => v);
  pg.types.setTypeParser(1700, (v) => (v === null ? null : parseFloat(v))); // numeric -> angka
  pg.types.setTypeParser(20, (v) => (v === null ? null : parseInt(v, 10))); // bigint -> angka
  pool = new pg.Pool({
    connectionString: url(),
    max: 3,
    ssl: url().includes('localhost') ? false : { rejectUnauthorized: false },
  });
  return pool;
}

async function getSqlite() {
  if (sqlite) return sqlite;
  const { DatabaseSync } = await import('node:sqlite');
  sqlite = new DatabaseSync(url().slice('sqlite:'.length));
  return sqlite;
}

/** Jalankan query, kembalikan array baris (objek biasa). */
export async function query(sql, params = []) {
  if (isSqlite()) {
    const db = await getSqlite();
    const vals = params.map((v) => (typeof v === 'boolean' ? (v ? 1 : 0) : v));
    const stmt = db.prepare(sql);
    if (/^\s*(select|with|pragma)/i.test(sql) || /returning/i.test(sql)) {
      return stmt.all(...vals).map((r) => ({ ...r }));
    }
    stmt.run(...vals);
    return [];
  }
  let i = 0;
  const text = sql.replace(/\?/g, () => '$' + ++i);
  const res = await (await getPool()).query(text, params);
  return res.rows;
}

export async function first(sql, params = []) {
  const rows = await query(sql, params);
  return rows[0] ?? null;
}

/** Apakah tabel ada (supaya halaman tetap tampil walau tabel belum dibuat, seperti try/catch di Laravel). */
export async function safe(fn, fallback) {
  try {
    return await fn();
  } catch (e) {
    console.error('[db]', e.message);
    return fallback;
  }
}
