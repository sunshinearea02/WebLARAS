'use client';
/**
 * Header bersama untuk semua halaman (pindahan partials/navbar.blade.php).
 *   - Laptop : logo + menu horizontal + tombol Masuk Petugas
 *   - HP     : baris menu yang bisa digeser di bawah logo
 * Bila petugas sudah login, tombol "Masuk Petugas" diganti nama petugas + tombol Keluar.
 */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { keluar } from '@/app/login/actions';

const MENU = [
  ['home', 'Beranda', '/'],
  ['peta', 'Pemantauan & Evakuasi', '/peta-evakuasi'],
  ['checkin', 'Check-in Warga', '/check-in'],
  ['edukasi', 'Edukasi', '/edukasi'],
];
/** Menu tambahan untuk admin & kader yang sudah login. */
/** Menu admin & kader (sama dengan Laravel): Edukasi diganti Data Lanskap & Dashboard Sensor. */
const MENU_PETUGAS = [['lanskap', 'Data Lanskap', '/lanskap'], ['teknis', 'Dashboard Sensor', '/data-teknis'], ['kontakwa', 'Nomor WA Warga', '/kontak-warga']];
/** Khusus admin: setujui pendaftar kader & buat akun petugas. */
const MENU_ADMIN = [['petugas', 'Kelola Petugas', '/petugas']];

function activeKey(path) {
  if (path === '/') return 'home';
  if (path.startsWith('/peta-evakuasi')) return 'peta';
  if (path.startsWith('/edukasi')) return 'edukasi';
  if (path.startsWith('/kontak-darurat')) return 'kontak';
  if (path.startsWith('/check-in')) return 'checkin';
  if (path.startsWith('/login') || path.startsWith('/daftar')) return 'login';
  if (path.startsWith('/data-teknis')) return 'teknis';
  if (path.startsWith('/lanskap')) return 'lanskap';
  if (path.startsWith('/petugas')) return 'petugas';
  if (path.startsWith('/kontak-warga')) return 'kontakwa';
  return null;
}

function MenuLink({ href, className, children }) {
  return href.startsWith('/') ? (
    <Link href={href} className={className}>{children}</Link>
  ) : (
    <a href={href} className={className}>{children}</a>
  );
}

export default function Navbar() {
  const path = usePathname() || '/';
  const active = activeKey(path);
  const pillRow = useRef(null);
  const [petugas, setPetugas] = useState(null);
  const menu = petugas
    ? [...MENU.filter((m) => m[0] !== 'edukasi'), ...MENU_PETUGAS, ...(petugas.peran === 'admin' ? MENU_ADMIN : [])]
    : MENU;

  // status login dibaca dari server (cookie sesi httpOnly tidak bisa dibaca JavaScript)
  useEffect(() => {
    let batal = false;
    fetch('/api/sesi', { cache: 'no-store' }).then((r) => r.json()).then((d) => { if (!batal) setPetugas(d.petugas); }).catch(() => {});
    return () => { batal = true; };
  }, [path]);

  // Menu HP: geser baris menu supaya menu aktif terlihat
  useEffect(() => {
    const pill = pillRow.current?.querySelector('.nav-pill.is-active');
    if (pill) pill.parentElement.scrollLeft = pill.offsetLeft - 16;
  }, [active]);

  return (
    <header className="sticky top-0 z-[1050] bg-deep-900 shadow-[0_2px_10px_-4px_rgba(18,27,68,.5)]">
      <div className="border-b border-white/10">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-[64px] flex items-center gap-3 sm:gap-6 min-w-0">
          <Link href="/" className="flex items-center gap-3 shrink-0" aria-label="LARAS, ke beranda">
            <span className="w-10 h-10 rounded-xl bg-white flex items-center justify-center overflow-hidden">
              <img src="/images/logo_laras.png" alt="" className="w-8 h-8 object-contain" />
            </span>
            <span className="leading-tight">
              <span className="block text-[16px] font-bold tracking-tight text-white font-heading">LARAS</span>
              <span className="hidden xl:block text-[11px] text-air-300">Peringatan Dini &amp; Evakuasi Longsor</span>
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-4 xl:gap-6 self-stretch" aria-label="Menu utama">
            {menu.map(([key, label, href]) => (
              <MenuLink key={key} href={href} className={`nav-link ${active === key ? 'is-active' : ''}`}>{label}</MenuLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            {petugas ? (
              <>
                <span className="hidden sm:flex items-center gap-2 text-white text-[14px] font-semibold max-w-[220px]" title={petugas.nama}>
                  <span className="material-symbols-outlined text-[22px] text-teal-300" aria-hidden="true">account_circle</span>
                  <span className="truncate">{petugas.nama}</span>
                  <span className="shrink-0 px-2 py-0.5 rounded-full bg-white/10 text-[11px] uppercase tracking-wider text-teal-300">{petugas.peran}</span>
                </span>
                <form action={keluar}>
                  <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-white/25 hover:bg-white/10 text-white text-[14px] font-semibold font-heading transition whitespace-nowrap">
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">logout</span>Keluar
                  </button>
                </form>
              </>
            ) : active !== 'login' && (
              <Link href={path === '/' ? '/login' : `/login?kembali=${encodeURIComponent(path)}`} className="inline-flex items-center px-4 py-2 rounded-lg bg-teal-300 hover:bg-teal-200 text-deep-900 text-[14px] font-semibold font-heading transition whitespace-nowrap">
                Masuk<span className="hidden sm:inline">&nbsp;Petugas</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      <nav className="lg:hidden border-b border-white/10 bg-deep-900" aria-label="Menu utama">
        <div ref={pillRow} className="no-scrollbar overflow-x-auto px-4 py-2 flex gap-2">
          {menu.map(([key, label, href]) => (
            <MenuLink key={key} href={href} className={`nav-pill ${active === key ? 'is-active' : ''}`}>{label}</MenuLink>
          ))}
        </div>
      </nav>
    </header>
  );
}
