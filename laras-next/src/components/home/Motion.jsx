'use client';
/**
 * Efek gerak Beranda:
 *   <Reveal>     isi muncul perlahan saat section masuk layar
 *   <CountUp>    angka menghitung naik saat terlihat
 *   <SectionDots> titik navigasi di kanan layar, menandai section yang sedang dibaca
 * Semua efek dimatikan kalau pengguna memilih "kurangi animasi" di HP/laptopnya.
 */
import { useEffect, useRef, useState } from 'react';

function useTerlihat(threshold = 0.25) {
  const ref = useRef(null);
  const [lihat, setLihat] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setLihat(true); obs.disconnect(); } }, { threshold });
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return [ref, lihat];
}

export function Reveal({ as: Tag = 'div', delay = 0, className = '', children, ...rest }) {
  const [ref, lihat] = useTerlihat(0.15);
  return (
    <Tag ref={ref} className={`reveal ${lihat ? 'is-in' : ''} ${className}`} style={{ transitionDelay: `${delay}ms` }} {...rest}>
      {children}
    </Tag>
  );
}

export function CountUp({ to, durasi = 1400, className = '' }) {
  const [ref, lihat] = useTerlihat(0.4);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!lihat) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(to); return; }
    let raf;
    const mulai = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - mulai) / durasi);
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [lihat, to, durasi]);
  return <span ref={ref} className={className}>{n.toLocaleString('id-ID')}</span>;
}

export function SectionDots({ items }) {
  const [aktif, setAktif] = useState(items[0]?.[0]);
  useEffect(() => {
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setAktif(e.target.id); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    items.forEach(([id]) => { const s = document.getElementById(id); if (s) obs.observe(s); });
    return () => obs.disconnect();
  }, [items]);

  return (
    <nav className="hidden lg:flex fixed right-6 top-1/2 -translate-y-1/2 z-[900] flex-col gap-3" aria-label="Bagian halaman">
      {items.map(([id, label]) => (
        <a key={id} href={`#${id}`} className="group flex items-center justify-end gap-2" aria-label={label}>
          <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full bg-deep-900/80 text-white transition ${aktif === id ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>{label}</span>
          <span className={`block rounded-full transition-all ${aktif === id ? 'w-3 h-3 bg-teal-500 ring-4 ring-teal-300/40' : 'w-2 h-2 bg-deep-300'}`} />
        </a>
      ))}
    </nav>
  );
}
