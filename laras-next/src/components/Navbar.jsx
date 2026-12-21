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
const MENU_PETUGAS = [['lanskap', 'Data Lanskap', '/lanskap'], ['teknis', 'Dashboard Sensor', '/data-teknis'], ['datasensor', 'Data Sensor', '/data-sensor']];
/** Menu di dropdown profil (klik nama petugas). Kelola Petugas khusus admin. */
const MENU_PROFIL = [
  ['kontakwa', 'Kelola Warga', '/kontak-warga', 'contacts', 'Nomor WA penerima peringatan'],
  ['petugas', 'Kelola Petugas', '/petugas', 'manage_accounts', 'Setujui kader & buat akun', 'admin'],
];

function activeKey(path) {
  if (path === '/') return 'home';
  if (path.startsWith('/peta-evakuasi')) return 'peta';
  if (path.startsWith('/edukasi')) return 'edukasi';
  if (path.startsWith('/kontak-darurat')) return 'kontak';
  if (path.startsWith('/check-in')) return 'checkin';
  if (path.startsWith('/login') || path.startsWith('/daftar')) return 'login';
  if (path.startsWith('/data-teknis')) return 'teknis';
  if (path.startsWith('/data-sensor')) return 'datasensor';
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
  const [profilBuka, setProfilBuka] = useState(false);
  const profilRef = useRef(null);
  const menu = petugas ? [...MENU.filter((m) => m[0] !== 'edukasi'), ...MENU_PETUGAS] : MENU;
  const menuProfil = petugas ? MENU_PROFIL.filter((m) => !m[5] || m[5] === petugas.peran) : [];
  const profilAktif = menuProfil.some((m) => m[0] === active);

  // dropdown profil: tutup saat pindah halaman, klik di luar, atau tekan Esc
  useEffect(() => { setProfilBuka(false); }, [path]);
  useEffect(() => {
    if (!profilBuka) return;
    const luar = (e) => { if (!profilRef.current?.contains(e.target)) setProfilBuka(false); };
    const esc = (e) => { if (e.key === 'Escape') setProfilBuka(false); };
    document.addEventListener('mousedown', luar);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', luar); document.removeEventListener('keydown', esc); };
  }, [profilBuka]);

  // status login dibaca dari server (cookie sesi httpOnly tidak bisa dibaca JavaScript)
  useEffect(() => {
    let batal = false;
    fetch('/api/sesi', { cache: 'no-store' }).then((r) => r.json()).then((d) => { if (!batal) setPetugas(d.petugas); }).catch(() => {});
    return () => { batal = true; };
  }, [path]);

  // Menu petugas lebih banyak: menu atas baru muat mulai 1280 px (lihat --tinggi-header di globals.css)
  useEffect(() => {
    if (petugas) document.documentElement.dataset.petugas = '1';
    else delete document.documentElement.dataset.petugas;
  }, [petugas]);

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

          <nav className={`hidden ${petugas ? 'xl:flex gap-5' : 'lg:flex gap-4 xl:gap-6'} items-center self-stretch`} aria-label="Menu utama">
            {menu.map(([key, label, href]) => (
              <MenuLink key={key} href={href} className={`nav-link ${active === key ? 'is-active' : ''}`}>{label}</MenuLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            {petugas ? (
              <div ref={profilRef} className="relative">
                <button type="button" onClick={() => setProfilBuka((v) => !v)} aria-haspopup="menu" aria-expanded={profilBuka}
                  className={`flex items-center gap-2 px-2 sm:px-3 py-1.5 rounded-lg text-white text-[14px] font-semibold max-w-[240px] transition hover:bg-white/10 ${profilBuka || profilAktif ? 'bg-white/10' : ''}`} title={petugas.nama}>
                  <span className="material-symbols-outlined text-[24px] text-teal-300" aria-hidden="true">account_circle</span>
                  <span className="hidden sm:inline truncate">{petugas.nama}</span>
                  <span className={`material-symbols-outlined text-[20px] transition-transform ${profilBuka ? 'rotate-180' : ''}`} aria-hidden="true">expand_more</span>
                </button>
                {profilBuka && (
                  <div role="menu" className="absolute right-0 top-full mt-2 w-[270px] rounded-xl bg-white shadow-[0_12px_32px_-8px_rgba(18,27,68,.35)] ring-1 ring-black/5 overflow-hidden z-[1100]">
                    <div className="px-4 py-3 bg-deep-900/[.04] border-b border-black/5">
                      <div className="text-[14px] font-semibold text-deep-900 truncate">{petugas.nama}</div>
                    </div>
                    <div className="py-1.5">
                      {menuProfil.map(([key, label, href, ikon, ket]) => (
                        <Link key={key} href={href} role="menuitem"
                          className={`flex items-start gap-3 px-4 py-2.5 hover:bg-deep-900/[.05] ${active === key ? 'bg-deep-900/[.06]' : ''}`}>
                          <span className="material-symbols-outlined text-[20px] text-deep-900/70 mt-0.5" aria-hidden="true">{ikon}</span>
                          <span className="leading-tight">
                            <span className={`block text-[14px] font-semibold ${active === key ? 'text-teal-700' : 'text-deep-900'}`}>{label}</span>
                            <span className="block text-[12px] text-deep-900/55">{ket}</span>
                          </span>
                        </Link>
                      ))}
                    </div>
                    <form action={keluar} className="border-t border-black/5 py-1.5">
                      <button type="submit" role="menuitem" className="w-full flex items-center gap-3 px-4 py-2.5 text-left text-[14px] font-semibold text-red-600 hover:bg-red-50">
                        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">logout</span>Keluar
                      </button>
                    </form>
                  </div>
                )}
              </div>
            ) : active !== 'login' && (
              <Link href={path === '/' ? '/login' : `/login?kembali=${encodeURIComponent(path)}`} className="inline-flex items-center px-4 py-2 rounded-lg bg-teal-300 hover:bg-teal-200 text-deep-900 text-[14px] font-semibold font-heading transition whitespace-nowrap">
                Masuk<span className="hidden sm:inline">&nbsp;Petugas</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      <nav className={`${petugas ? 'xl:hidden' : 'lg:hidden'} border-b border-white/10 bg-deep-900`} aria-label="Menu utama">
        <div ref={pillRow} className="no-scrollbar overflow-x-auto px-4 py-2 flex gap-2">
          {menu.map(([key, label, href]) => (
            <MenuLink key={key} href={href} className={`nav-pill ${active === key ? 'is-active' : ''}`}>{label}</MenuLink>
          ))}
        </div>
      </nav>
    </header>
  );
}
