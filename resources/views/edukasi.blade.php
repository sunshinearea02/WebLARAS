<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>Edukasi Longsor — LARAS</title>
    <script src="https://cdn.tailwindcss.com"></script>
    @include('partials.theme')
    <style>
        .edu-label { font-size: 12.5px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; color: #1d2a62; }
        .edu-toc a.is-active { background: #eaf1f7; color: #2e4e11; }
        .edu-toc a.is-active .material-symbols-outlined { color: #437118; }
    </style>
</head>
@php
    // Panduan umum kesiapsiagaan longsor (merujuk materi kesiapsiagaan BNPB),
    // disesuaikan dengan status dan fitur LARAS.
    $toc = [
        ['tanda',   'warning',        'Kenali tanda longsor',     'Gejala awal di sekitar rumah'],
        ['status',  'traffic',        'Arti status LARAS',        'Aman, Waspada, Bahaya'],
        ['sebelum', 'event_note',     'Sebelum terjadi',          'Rencana keluarga'],
        ['tas',     'backpack',       'Isi tas siaga',            'Barang yang dibawa'],
        ['saat',    'directions_run', 'Saat terjadi longsor',     'Langkah evakuasi'],
        ['setelah', 'healing',        'Setelah kejadian',         'Tetap waspada'],
    ];
    $tanda = [
        'Muncul retakan baru di tanah atau tembok, terutama yang sejajar lereng.',
        'Air rembesan atau mata air baru di lereng, atau air sumur tiba-tiba keruh.',
        'Pohon, tiang listrik, atau pagar mulai miring ke satu arah.',
        'Suara gemuruh dari arah lereng saat atau setelah hujan deras berkepanjangan.',
        'Pintu atau jendela rumah di lereng tiba-tiba sulit dibuka atau ditutup.',
    ];
    $status = [
        ['Aman', 'verified_user', 'bg-emerald-50 border-emerald-200', 'text-emerald-700', 'Lereng stabil.', [
            'Beraktivitas seperti biasa.',
            'Tetap perhatikan lereng saat hujan deras.',
        ]],
        ['Waspada', 'warning', 'bg-amber-50 border-amber-200', 'text-amber-700', 'Tanah mulai jenuh air.', [
            'Siapkan tas siaga di dekat pintu.',
            'Pantau pesan WhatsApp dan arahan kader.',
            'Hindari beraktivitas di bawah tebing.',
        ]],
        ['Bahaya', 'emergency', 'bg-rose-50 border-rose-200', 'text-rose-700', 'Risiko longsor tinggi.', [
            'Segera menuju posko evakuasi terdekat.',
            'Ikuti rute di Peta Evakuasi LARAS.',
            'Dahulukan lansia, anak, dan penyandang disabilitas.',
        ]],
    ];
    $sebelum = [
        'Kenali rute evakuasi dan posko terdekat lewat Peta Evakuasi LARAS.',
        'Sepakati titik kumpul keluarga bila anggota keluarga terpisah.',
        'Simpan nomor darurat: 117, Pusdalops BPBD Jatim (WhatsApp), BPBD Kabupaten Mojokerto, dan kader desa. Daftarnya ada di halaman Kontak & Alamat.',
        'Pastikan nomor WhatsApp keluarga terdaftar pada kader agar menerima peringatan.',
        'Pantau status LARAS dan prakiraan cuaca BMKG saat musim hujan.',
    ];
    $tas = [
        ['description', 'Dokumen penting', 'KTP, KK, akta, ijazah dalam plastik kedap air'],
        ['water_drop', 'Air minum & makanan', 'Makanan siap santap untuk beberapa hari'],
        ['medication', 'Obat-obatan', 'Obat pribadi dan kotak P3K'],
        ['flashlight_on', 'Senter & baterai', 'Termasuk baterai cadangan'],
        ['checkroom', 'Pakaian & selimut', 'Pakaian ganti secukupnya'],
        ['payments', 'Uang tunai', 'Secukupnya, untuk kebutuhan darurat'],
        ['battery_charging_full', 'Power bank', 'Beserta kabel pengisi daya HP'],
        ['campaign', 'Peluit', 'Untuk memberi tanda bila butuh pertolongan'],
    ];
    $saat = [
        'Saat status BAHAYA, segera menuju posko lewat rute yang sudah ditentukan. Jangan mengambil jalan pintas.',
        'Menjauh dari lereng, tebing, dan aliran sungai di bawah lereng.',
        'Dahulukan lansia, anak-anak, dan penyandang disabilitas.',
        'Jangan kembali ke rumah untuk mengambil barang.',
        'Bila jalan tertutup, cari jalan lain dan laporkan lewat Peta Evakuasi.',
    ];
    $setelah = [
        'Lakukan check-in di posko agar tim SAR tahu siapa saja yang sudah aman.',
        'Waspadai longsor susulan, terutama bila hujan masih turun.',
        'Jangan kembali ke lokasi terdampak sebelum ada pernyataan aman dari BPBD atau kader.',
        'Laporkan warga yang belum ditemukan atau terluka kepada petugas posko.',
    ];
@endphp
<body class="bg-cream-50 text-deep-900 min-h-screen flex flex-col">

    @include('partials.navbar', ['active' => 'edukasi'])

    <main class="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-6 md:py-8">
        <div class="mb-6">
            <h1 class="text-[1.5rem] sm:text-[1.75rem] font-bold text-deep-900">Siap Menghadapi Longsor</h1>
            <p class="text-[14px] text-deep-600 mt-1 max-w-2xl">Kenali tanda, siapkan diri, selamatkan keluarga. Panduan umum ini bisa berbeda di tiap wilayah, selalu ikuti arahan BPBD dan kader setempat.</p>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <!-- Daftar isi -->
            <aside class="lg:col-span-4 lg:sticky lg:top-[88px] card p-3">
                <nav class="edu-toc" aria-label="Daftar isi edukasi">
                    @foreach($toc as [$id, $ic, $judul, $ket])
                        <a href="#{{ $id }}" data-toc="{{ $id }}" class="flex items-center gap-3 px-2.5 py-2 rounded-lg hover:bg-air-100 transition">
                            <span class="material-symbols-outlined text-[22px] text-deep-400" aria-hidden="true">{{ $ic }}</span>
                            <span class="min-w-0">
                                <span class="block text-[13.5px] font-semibold text-deep-900">{{ $judul }}</span>
                                <span class="block text-[12px] text-deep-500">{{ $ket }}</span>
                            </span>
                        </a>
                    @endforeach
                </nav>
            </aside>

            <div class="lg:col-span-8 space-y-5">
                <section id="tanda" class="card p-4 sm:p-5">
                    <h2 class="edu-label">Kenali tanda-tanda awal</h2>
                    <ul class="mt-3 space-y-2 text-[13.5px] text-deep-700 leading-relaxed">
                        @foreach($tanda as $li)<li class="flex gap-2.5"><span class="mt-[7px] w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"></span>{{ $li }}</li>@endforeach
                    </ul>
                    <p class="mt-3 text-[12.5px] text-deep-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">Melihat tanda-tanda ini? Segera beri tahu kader desa, meskipun status LARAS masih Aman.</p>
                </section>

                <section id="status" class="card p-4 sm:p-5">
                    <h2 class="edu-label">Arti status LARAS</h2>
                    <div class="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        @foreach($status as [$nama, $ic, $kotak, $warna, $arti, $langkah])
                            <div class="rounded-xl border p-3 {{ $kotak }}">
                                <p class="flex items-center gap-1.5 font-bold text-[14px] {{ $warna }}"><span class="material-symbols-outlined text-[20px]" aria-hidden="true">{{ $ic }}</span>{{ $nama }}</p>
                                <p class="text-[12px] text-deep-600 mt-0.5">{{ $arti }}</p>
                                <ul class="mt-2 space-y-1 text-[12.5px] text-deep-800">
                                    @foreach($langkah as $l)<li class="flex gap-1.5"><span class="{{ $warna }}">›</span>{{ $l }}</li>@endforeach
                                </ul>
                            </div>
                        @endforeach
                    </div>
                </section>

                <section id="sebelum" class="card p-4 sm:p-5">
                    <h2 class="edu-label">Sebelum terjadi: siapkan rencana keluarga</h2>
                    <ol class="mt-3 space-y-2 text-[13.5px] text-deep-700 leading-relaxed">
                        @foreach($sebelum as $i => $li)<li class="flex gap-2.5"><span class="w-5 h-5 shrink-0 rounded-full bg-teal-500 text-white text-[11px] font-bold flex items-center justify-center mt-0.5">{{ $i + 1 }}</span>{{ $li }}</li>@endforeach
                    </ol>
                </section>

                <section id="tas" class="card p-4 sm:p-5">
                    <h2 class="edu-label">Isi tas siaga</h2>
                    <p class="text-[12.5px] text-deep-500 mt-0.5">Simpan di tempat yang mudah dijangkau, misalnya dekat pintu keluar.</p>
                    <div class="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                        @foreach($tas as [$ic, $judul, $ket])
                            <div class="flex items-center gap-3 rounded-lg bg-air-50 border border-air-200 px-3 py-2">
                                <span class="material-symbols-outlined text-[20px] text-teal-600" aria-hidden="true">{{ $ic }}</span>
                                <span><span class="block text-[13px] font-semibold text-deep-900">{{ $judul }}</span><span class="block text-[12px] text-deep-500">{{ $ket }}</span></span>
                            </div>
                        @endforeach
                    </div>
                </section>

                <section id="saat" class="card p-4 sm:p-5">
                    <h2 class="edu-label">Saat terjadi longsor</h2>
                    <ul class="mt-3 space-y-2 text-[13.5px] text-deep-700 leading-relaxed">
                        @foreach($saat as $li)<li class="flex gap-2.5"><span class="mt-[7px] w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0"></span>{{ $li }}</li>@endforeach
                    </ul>
                    <a href="{{ route('peta-evakuasi.index') }}" class="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-500 hover:bg-teal-600 text-white text-[13px] font-semibold transition">
                        <span class="material-symbols-outlined text-[18px]" aria-hidden="true">map</span>Buka peta &amp; rute evakuasi
                    </a>
                </section>

                <section id="setelah" class="card p-4 sm:p-5">
                    <h2 class="edu-label">Setelah kejadian</h2>
                    <ul class="mt-3 space-y-2 text-[13.5px] text-deep-700 leading-relaxed">
                        @foreach($setelah as $li)<li class="flex gap-2.5"><span class="mt-[7px] w-1.5 h-1.5 rounded-full bg-teal-500 shrink-0"></span>{{ $li }}</li>@endforeach
                    </ul>
                </section>

                <p class="text-[12px] text-deep-500">Rujukan: materi kesiapsiagaan bencana BNPB (Buku Saku Tanggap Tangkas Tangguh Menghadapi Bencana), disesuaikan dengan status dan fitur LARAS.</p>
            </div>
        </div>
    </main>

    <script>
        // Tandai item daftar isi sesuai bagian yang sedang dibaca
        (function () {
            const links = document.querySelectorAll('[data-toc]');
            const obs = new IntersectionObserver(entries => {
                entries.forEach(e => {
                    if (!e.isIntersecting) return;
                    links.forEach(a => a.classList.toggle('is-active', a.dataset.toc === e.target.id));
                });
            }, { rootMargin: '-100px 0px -60% 0px' });
            document.querySelectorAll('main section[id]').forEach(s => obs.observe(s));
        })();
    </script>
</body>
</html>
