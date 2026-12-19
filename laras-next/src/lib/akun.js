/**
 * Aturan akun petugas, dipakai /daftar (pendaftaran mandiri) dan /petugas (dibuat admin).
 * Sama dengan validasi AuthController Laravel: nama ≤100, email unik ≤100, telepon ≤20, password ≥6 & diketik ulang sama.
 * Password di-hash bcrypt (cost 12) dengan awalan "$2y$" supaya tetap bisa login di web Laravel.
 */
import bcrypt from 'bcryptjs';
import { first, query } from '@/lib/db';
import { sekarangWib } from '@/lib/waktu';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Mengembalikan { isian, galat[] }. */
export async function cekAkun(fd) {
  const isian = {
    name: String(fd.get('name') || '').trim(),
    email: String(fd.get('email') || '').trim(),
    phone: String(fd.get('phone') || '').trim(),
  };
  const pw = String(fd.get('password') || ''), pw2 = String(fd.get('password_confirmation') || '');
  const galat = [];
  if (!isian.name) galat.push('Nama lengkap wajib diisi.'); else if (isian.name.length > 100) galat.push('Nama maksimal 100 karakter.');
  if (!EMAIL.test(isian.email) || isian.email.length > 100) galat.push('Email tidak valid.');
  if (isian.phone.length > 20) galat.push('Nomor telepon maksimal 20 karakter.');
  if (pw.length < 6) galat.push('Password minimal 6 karakter.');
  else if (pw !== pw2) galat.push('Ulangi password belum sama.');
  if (!galat.length && (await first('select id from users where lower(email) = lower(?)', [isian.email]))) galat.push('Email sudah dipakai akun lain.');
  return { isian, galat, password: pw };
}

export async function simpanAkun({ name, email, phone }, password, role, status) {
  const hash = (await bcrypt.hash(password, 12)).replace(/^\$2[ab]\$/, '$2y$');
  const kini = sekarangWib();
  await query('insert into users (name, email, password, phone, role, status, created_at, updated_at) values (?, ?, ?, ?, ?, ?, ?, ?)',
    [name, email, hash, phone || null, role, status, kini, kini]);
}
