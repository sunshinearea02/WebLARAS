'use client';
/** Halaman yang dibuka dengan #bagian (mis. /lanskap/panduan#soil_cracking, /check-in#catat): gulir ke bagian itu setelah isi tampil. */
import { useEffect } from 'react';

export default function GulirKeHash() {
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    const t = setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }), 50);
    return () => clearTimeout(t);
  }, []);
  return null;
}
