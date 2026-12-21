'use client';
/**
 * Pembungkus Chart.js. `config` dibuat dengan useMemo di induk; grafik dibuat ulang bila config berubah.
 * Chart.js dimuat saat dibutuhkan saja supaya halaman lain tidak ikut berat.
 */
import { useEffect, useRef } from 'react';

let siap = null;
function muatChart() {
  siap ??= import('chart.js/auto').then(({ default: Chart }) => {
    Chart.defaults.font.family = 'Inter, ui-sans-serif, sans-serif';
    Chart.defaults.color = '#64748b';
    Chart.defaults.font.size = 11;
    Chart.defaults.scale.ticks.maxRotation = 0;       // label waktu mendatar
    Chart.defaults.scale.ticks.autoSkipPadding = 18;
    Chart.defaults.plugins.legend.labels.boxWidth = 10;
    // Tanpa animasi: data realtime, dan animasi yang error saat grafik diganti cepat bisa menghentikan semua grafik.
    Chart.defaults.animation = false;
    return Chart;
  });
  return siap;
}

export default function Grafik({ config, tinggi = 190, label }) {
  const kanvas = useRef(null);
  const grafik = useRef(null);

  useEffect(() => {
    let batal = false;
    muatChart().then((Chart) => {
      if (batal || !kanvas.current) return;
      grafik.current?.destroy();
      grafik.current = new Chart(kanvas.current, config);
    });
    return () => { batal = true; grafik.current?.destroy(); grafik.current = null; };
  }, [config]);

  return (
    <div className="relative" style={{ height: tinggi }}>
      <canvas ref={kanvas} role="img" aria-label={label} />
    </div>
  );
}
