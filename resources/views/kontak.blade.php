<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>Kontak Darurat &amp; Alamat — LARAS</title>
    <script src="https://cdn.tailwindcss.com"></script>
    @include('partials.theme')
    <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
    <style>
        .k-label { font-size: 12.5px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; color: #1d2a62; }
        .k-row { display: grid; grid-template-columns: 92px 1fr; gap: 2px 12px; font-size: 13.5px; }
        .k-row dt { color: #6f7db0; font-size: 12.5px; }
        .k-row dd { color: #1d2a62; }
        #kontakMap { height: 260px; z-index: 0; }
    </style>
</head>
@php
    $K    = config('laras.kontak');
    $jat  = $K['bpbd_jatim'];
    $kab  = $K['bpbd_kab'];
    $maps = fn ($lat, $lng) => 'https://www.google.com/maps?q=' . $lat . ',' . $lng;
@endphp
<body class="bg-cream-50 text-deep-900 min-h-screen flex flex-col">

    @include('partials.navbar', ['active' => 'kontak'])

    <main class="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-6 md:py-8">
        <div class="mb-6">
            <h1 class="text-[1.5rem] sm:text-[1.75rem] font-bold text-deep-900">Kontak &amp; Alamat</h1>
            <p class="text-[14px] text-deep-600 mt-1 max-w-2xl">Nomor darurat dan alamat lembaga penanggulangan bencana untuk wilayah pantau LARAS di Kecamatan Pacet, Kabupaten Mojokerto.</p>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <!-- Kartu darurat -->
            <aside class="lg:col-span-4 space-y-4">
                <section class="rounded-2xl bg-rose-600 text-white p-5">
                    <p class="text-[12.5px] font-bold uppercase tracking-wide leading-snug">Keadaan darurat?<br>Hubungi layanan setempat</p>
                    <a href="{{ $K['darurat']['tel'] }}" class="mt-2 flex items-center gap-3 hover:opacity-90">
                        <span class="material-symbols-outlined text-[40px]" aria-hidden="true">call</span>
                        <span class="font-heading font-extrabold text-[3.2rem] leading-none">{{ $K['darurat']['nomor'] }}</span>
                    </a>
                    <p class="mt-2 text-[12px] text-rose-100">Ketersediaan layanan mengikuti kabupaten / kota.</p>
                    <div class="mt-4 rounded-xl bg-white text-deep-900 p-3.5">
                        <p class="text-[12.5px] font-bold">Pusdalops PB · WhatsApp</p>
                        @foreach($K['pusdalops_wa'] as $i => $wa)
                            @if($i > 0)<p class="text-[11px] text-deep-400 my-1">atau</p>@endif
                            <a href="{{ $wa['wa'] }}" target="_blank" rel="noopener" class="mt-1.5 flex items-center gap-2 text-[15px] font-bold hover:text-teal-700">
                                <span class="material-symbols-outlined text-[20px] text-rose-600" aria-hidden="true">chat</span>{{ $wa['nomor'] }}
                            </a>
                        @endforeach
                    </div>
                </section>

                <section class="card p-4">
                    <p class="k-label">Nomor lain</p>
                    <ul class="mt-2 divide-y divide-air-200 text-[13.5px]">
                        <li class="py-2 flex justify-between gap-3"><span class="text-deep-600">Darurat umum (gratis)</span><a href="{{ $K['darurat_umum']['tel'] }}" class="font-bold hover:text-teal-700">{{ $K['darurat_umum']['nomor'] }}</a></li>
                        <li class="py-2 flex justify-between gap-3"><span class="text-deep-600">Kader / posko desa</span><a href="{{ $K['kader']['tel'] }}" class="font-bold hover:text-teal-700">{{ $K['kader']['nomor'] }}</a></li>
                    </ul>
                </section>
            </aside>

            <div class="lg:col-span-8 space-y-4">
                <!-- BPBD Kabupaten Mojokerto -->
                <section class="card p-4 sm:p-5">
                    <div class="flex flex-wrap items-baseline justify-between gap-2">
                        <h2 class="k-label">{{ $kab['nama'] }}</h2>
                        <span class="text-[11.5px] px-2 py-0.5 rounded-full bg-air-200 text-deep-800 font-semibold">Wilayah pantau LARAS</span>
                    </div>
                    <dl class="k-row mt-3">
                        <dt>Alamat</dt><dd>{{ $kab['alamat'] }}</dd>
                        <dt>Telepon</dt><dd><a href="{{ $kab['tel'] }}" class="font-semibold hover:text-teal-700">{{ $kab['telp'] }}</a></dd>
                        <dt>Pusdalops</dt><dd><a href="{{ $kab['pusdalops_tel'] }}" class="font-semibold hover:text-teal-700">{{ $kab['pusdalops'] }}</a></dd>
                    </dl>
                </section>

                <!-- BPBD Provinsi Jawa Timur -->
                <section class="card p-4 sm:p-5">
                    <h2 class="k-label">{{ $jat['nama'] }}</h2>
                    <p class="mt-2 text-[13.5px] text-deep-700 leading-relaxed">Pelaksana penanggulangan bencana di tingkat provinsi. Bekerja mengikuti kebijakan BNPB dan bertanggung jawab kepada Gubernur Jawa Timur.</p>
                    <dl class="k-row mt-3">
                        <dt>Alamat</dt><dd>{{ $jat['alamat'] }}</dd>
                        <dt>Telepon</dt><dd><a href="{{ $jat['tel'] }}" class="font-semibold hover:text-teal-700">{{ $jat['telp'] }}</a></dd>
                        <dt>Email</dt><dd><a href="mailto:{{ $jat['email'] }}" class="hover:text-teal-700">{{ $jat['email'] }}</a></dd>
                        <dt>Website</dt><dd><a href="{{ $jat['website'] }}" target="_blank" rel="noopener" class="hover:text-teal-700">{{ \Illuminate\Support\Str::after($jat['website'], '://') }}</a></dd>
                        <dt>Koordinat</dt><dd class="font-mono text-[12.5px]">{{ $jat['lat'] }}, {{ $jat['lng'] }}</dd>
                    </dl>
                    <div id="kontakMap" class="mt-4 rounded-xl border border-air-300 overflow-hidden" role="img" aria-label="Peta lokasi kantor {{ $jat['nama'] }}"></div>
                    <a href="{{ $maps($jat['lat'], $jat['lng']) }}" target="_blank" rel="noopener" class="mt-2 inline-flex items-center gap-1 text-[12.5px] font-semibold text-teal-700 hover:underline">
                        Buka di Google Maps <span class="material-symbols-outlined text-[16px]" aria-hidden="true">open_in_new</span>
                    </a>
                </section>

                <!-- BPBD kabupaten / kota lain -->
                <a href="{{ $K['sumber_kabkota'] }}" target="_blank" rel="noopener" class="group card p-4 sm:p-5 flex items-center gap-4 hover:border-teal-500 transition">
                    <span class="w-11 h-11 shrink-0 rounded-xl bg-air-200 text-deep-800 group-hover:bg-teal-500 group-hover:text-white flex items-center justify-center transition">
                        <span class="material-symbols-outlined text-[22px]" aria-hidden="true">location_city</span>
                    </span>
                    <span class="flex-1 min-w-0">
                        <span class="block text-[14px] font-semibold text-deep-900">BPBD kabupaten / kota lain di Jawa Timur</span>
                        <span class="block text-[12.5px] text-deep-500">Alamat, telepon, dan nomor Pusdalops 38 kabupaten / kota di situs BPBD Jatim</span>
                    </span>
                    <span class="material-symbols-outlined text-[18px] text-deep-400 group-hover:text-teal-600" aria-hidden="true">open_in_new</span>
                </a>

                <p class="text-[12px] text-deep-500">Sumber: situs resmi BPBD Provinsi Jawa Timur (<a href="{{ $K['sumber_alamat'] }}" target="_blank" rel="noopener" class="underline hover:text-teal-700">Kedudukan &amp; Alamat</a> dan <a href="{{ $K['sumber_kabkota'] }}" target="_blank" rel="noopener" class="underline hover:text-teal-700">BPBD Kab. / Kota</a>).</p>
            </div>
        </div>
    </main>

    <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
    <script>
        (function () {
            const pos = [{{ $jat['lat'] }}, {{ $jat['lng'] }}];
            const map = L.map('kontakMap', { scrollWheelZoom: false }).setView(pos, 16);
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                maxZoom: 19, attribution: '&copy; OpenStreetMap',
            }).addTo(map);
            L.marker(pos).addTo(map).bindPopup(@json($jat['nama']));
        })();
    </script>
</body>
</html>
