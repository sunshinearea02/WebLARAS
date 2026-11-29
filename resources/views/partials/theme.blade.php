{{--
    Tema LARAS (desain "Modern Precision Civic-Tech" dari Stitch).
    Dipasang TEPAT SETELAH <script src="https://cdn.tailwindcss.com"></script>
    di setiap halaman:  @include('partials.theme')

    Palet (Fern green · Pistachio · Beige · Carolina blue · Delft blue):
      Fern green    #437118 -> aksi utama: tombol, link, menu aktif, garis grafik utama   (teal-500)
      Pistachio     #AFD06E -> aksen terang, sorotan di blok gelap                      (teal-300)
      Delft blue    #1D2A62 -> judul, teks, footer, blok gelap                          (deep-900)
      Carolina blue #87AECE -> garis tepi kartu, kotak ikon, panel muda                  (air-*)
      Beige         #F5F3D8 -> latar halaman & sorotan kecil                             (cream-*)
      Nama kelas lama (teal/deep/air/cream) dipertahankan supaya semua halaman ikut berubah.
    Warna status (JANGAN dipakai untuk hiasan):
      AMAN #10B981 · WASPADA #F59E0B · BAHAYA #E11D48 · BELUM ADA DATA #94A3B8
--}}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&display=swap" rel="stylesheet">
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,300..600,0..1,0&display=swap" rel="stylesheet">
<script>
    (function () {
        const teal = { 50:'#f3f8ea', 100:'#e3efcc', 200:'#cfe2a6', 300:'#afd06e', 400:'#79a83d', 500:'#437118', 600:'#385f14', 700:'#2e4e11', 800:'#253f0e', 900:'#1c300b', 950:'#111d07' };
        const deep = { 50:'#f2f4f9', 100:'#e2e6f1', 200:'#c5cce3', 300:'#9da8cd', 400:'#6f7db0', 500:'#4f5d96', 600:'#3d4a80', 700:'#313d70', 800:'#263268', 900:'#1d2a62', 950:'#121b44' };
        const air  = { 50:'#f5f8fb', 100:'#eaf1f7', 200:'#d6e4ef', 300:'#bcd2e5', 400:'#a2c0da', 500:'#87aece', 600:'#6992b6', 700:'#537697', 800:'#435f79', 900:'#384e63', 950:'#233241' };
        const cream= { 50:'#fcfbf3', 100:'#f9f8e9', 200:'#f5f3d8', 300:'#ebe7b8', 400:'#ddd791', 500:'#c8bf66', 600:'#a99f45', 700:'#857c34', 800:'#66602b', 900:'#504b24', 950:'#2d2a12' };

        tailwind.config = {
            theme: {
                extend: {
                    colors: {
                        teal, deep, air, cream,
                        // nama dari tema-tema sebelumnya, supaya tidak ada kelas yang "hilang"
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
                        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
                    },
                    borderRadius: { '2xl': '0.75rem', '3xl': '1rem' },
                    boxShadow: {
                        card: '0 2px 8px -2px rgba(29,42,98,.06)',
                        lift: '0 8px 24px -4px rgba(67,113,24,.12)',
                        float: '0 16px 36px -6px rgba(29,42,98,.16)',
                    },
                },
            },
        };
    })();
</script>
<style>
    body { background-color: #fcfbf3; color: #1d2a62; font-family: 'Inter', ui-sans-serif, system-ui, sans-serif; }
    h1, h2, h3, h4, .font-heading { font-family: 'Plus Jakarta Sans', 'Inter', sans-serif !important; letter-spacing: -0.015em; }
    .font-mono, code { font-family: 'JetBrains Mono', ui-monospace, monospace !important; font-variant-numeric: tabular-nums; }
    ::selection { background: #bcd2e5; color: #1d2a62; }
    :focus-visible { outline: 3px solid #bcd2e5; outline-offset: 2px; }
    ::-webkit-scrollbar { width: 8px; height: 8px; }
    ::-webkit-scrollbar-track { background: #f5f8fb; }
    ::-webkit-scrollbar-thumb { background: #bcd2e5; border-radius: 8px; }
    ::-webkit-scrollbar-thumb:hover { background: #437118; }

    .material-symbols-outlined { font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24; line-height: 1; vertical-align: middle; }

    /* Label kecil di atas judul bagian, contoh: "TELEMETRI REAL-TIME" */
    .section-tag {
        display: inline-flex; align-items: center; gap: .45rem;
        font-family: 'JetBrains Mono', monospace !important; font-size: .7rem; font-weight: 600;
        letter-spacing: .12em; text-transform: uppercase; color: #437118;
    }
    .section-tag::before { content: ''; width: 16px; height: 2px; background: #437118; border-radius: 2px; }
    .section-tag.on-dark { color: #f5f3d8; }
    .section-tag.on-dark::before { background: #f5f3d8; }
    .heading-accent::after { display: none; }

    /* Pil kecil berbingkai (kicker di hero) */
    .chip-outline { display: inline-flex; align-items: center; gap: .4rem; padding: .3rem .8rem; border-radius: 9999px;
        background: #eaf1f7; border: 1px solid #bcd2e5; color: #385f14;
        font-family: 'JetBrains Mono', monospace !important; font-size: .68rem; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; }

    /* Kartu standar */
    .card { background: #fff; border: 1px solid #bcd2e5; border-radius: .75rem; box-shadow: 0 2px 8px -2px rgba(29,42,98,.06); }
    .card-accent { position: relative; transition: transform .2s ease, box-shadow .2s ease, border-color .2s ease; }
    .card-accent:hover { transform: translateY(-2px); border-color: #437118; box-shadow: 0 8px 24px -4px rgba(67,113,24,.12); }

    /* Catatan info: kotak biru muda + garis kiri teal */
    .info-note { background: #eaf1f7; border-left: 4px solid #437118; border-radius: .5rem; }

    /* Badge status */
    .badge { display: inline-flex; align-items: center; gap: .35rem; padding: .2rem .6rem; border-radius: 9999px;
        font-family: 'JetBrains Mono', monospace !important; font-size: .65rem; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; white-space: nowrap; }
    .badge::before { content: ''; width: 6px; height: 6px; border-radius: 9999px; background: currentColor; }
    .badge-aman    { background: #D1FAE5; color: #065F46; }
    .badge-waspada { background: #FEF3C7; color: #92400E; }
    .badge-bahaya  { background: #FFE4E6; color: #9F1239; }
    .badge-none    { background: #F1F5F9; color: #475569; }
    .badge-cream   { background: #f5f3d8; color: #78350F; }
    .badge-cream::before, .badge-plain::before { display: none; }

    /* Bagian lebar penuh */
    .full-bleed { width: 100vw; margin-left: calc(50% - 50vw); }
    .deep-grid, .navy-grid { background-color: #1d2a62; }
    .air-gradient { background: linear-gradient(180deg, #f5f8fb 0%, #eaf1f7 55%, #ffffff 100%); }
</style>