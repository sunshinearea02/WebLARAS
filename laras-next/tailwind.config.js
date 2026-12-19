/**
 * Tema LARAS: SAMA PERSIS dengan resources/views/partials/theme.blade.php di versi Laravel,
 * supaya tampilan tidak berubah saat pindah ke Next.js.
 *
 * Palet (Fern green · Pistachio · Beige · Carolina blue · Delft blue):
 *   Fern green    #437118 -> aksi utama          (teal-500)
 *   Pistachio     #AFD06E -> aksen terang         (teal-300)
 *   Delft blue    #1D2A62 -> judul, teks, footer  (deep-900)
 *   Carolina blue #87AECE -> garis tepi, panel    (air-*)
 *   Beige         #F5F3D8 -> latar halaman        (cream-*)
 * Warna status: AMAN #10B981 · WASPADA #F59E0B · BAHAYA #E11D48 · BELUM ADA DATA #94A3B8
 */
const teal = { 50: '#f3f8ea', 100: '#e3efcc', 200: '#cfe2a6', 300: '#afd06e', 400: '#79a83d', 500: '#437118', 600: '#385f14', 700: '#2e4e11', 800: '#253f0e', 900: '#1c300b', 950: '#111d07' };
const deep = { 50: '#f2f4f9', 100: '#e2e6f1', 200: '#c5cce3', 300: '#9da8cd', 400: '#6f7db0', 500: '#4f5d96', 600: '#3d4a80', 700: '#313d70', 800: '#263268', 900: '#1d2a62', 950: '#121b44' };
const air = { 50: '#f5f8fb', 100: '#eaf1f7', 200: '#d6e4ef', 300: '#bcd2e5', 400: '#a2c0da', 500: '#87aece', 600: '#6992b6', 700: '#537697', 800: '#435f79', 900: '#384e63', 950: '#233241' };
const cream = { 50: '#fcfbf3', 100: '#f9f8e9', 200: '#f5f3d8', 300: '#ebe7b8', 400: '#ddd791', 500: '#c8bf66', 600: '#a99f45', 700: '#857c34', 800: '#66602b', 900: '#504b24', 950: '#2d2a12' };

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,mdx}'],
  theme: {
    extend: {
      colors: {
        teal, deep, air, cream,
        // nama dari tema-tema sebelumnya (sama seperti versi Laravel)
        ember: teal, navy: deep, gold: cream, beige: air,
        blue: teal, sage: teal, purple: teal, violet: teal, fuchsia: teal,
        sky: air, cyan: air,
        indigo: deep, payne: deep, noir: deep, olive: deep, ash: deep,
        sun: cream, yellow: cream,
        slate: { 900: '#1d2a62', 950: '#121b44' },
        status: { aman: '#10B981', waspada: '#F59E0B', bahaya: '#E11D48', none: '#94A3B8' },
      },
      fontFamily: {
        heading: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"Helvetica Neue"', 'Helvetica', 'Arial', 'sans-serif'], // dulu JetBrains Mono
      },
      borderRadius: { '2xl': '0.75rem', '3xl': '1rem' },
      boxShadow: {
        card: '0 2px 8px -2px rgba(29,42,98,.06)',
        lift: '0 8px 24px -4px rgba(67,113,24,.12)',
        float: '0 16px 36px -6px rgba(29,42,98,.16)',
      },
    },
  },
  plugins: [],
};
