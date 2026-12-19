'use client';
import { useEffect } from 'react';

/** Tautan lama /#live dialihkan ke halaman Pemantauan & Evakuasi. */
export default function LegacyHashRedirect() {
  useEffect(() => {
    if (location.hash === '#live') location.replace('/peta-evakuasi');
  }, []);
  return null;
}
