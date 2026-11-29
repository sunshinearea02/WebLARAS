<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Data Lanskap — LARAS Control Center</title>
    <script src="https://cdn.tailwindcss.com"></script>
    @include('partials.theme')
    
    <style>
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: #f1f5f9; }
        ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 3px; }
    </style>
</head>
<body class="bg-cream-50 text-deep-900 min-h-screen">

    @include('partials.navbar', ['active' => 'lanskap'])

@php
    $bisaKelola = auth()->check() && auth()->user()->can('kelola-data');
    $kolom = [
        'dominant_vegetation'        => 'Vegetasi',
        'slope_classification'       => 'Kemiringan',
        'drainage_condition'         => 'Drainase',
        'soil_cracking'              => 'Keretakan',
        'soil_type'                  => 'Jenis tanah',
        'landslide_history'          => 'Riwayat longsor',
        'artificial_slope_cutting'   => 'Potongan lereng',
        'geosynthetic_reinforcement' => 'Geosintetik',
    ];
    $nilai = fn ($e, $f) => $f === 'artificial_slope_cutting'
        ? ($e->artificial_slope_cutting === null ? '-' : ($e->artificial_slope_cutting ? 'Ada' : 'Tidak ada'))
        : ($e->{$f} ?: '-');
@endphp

    <div class="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 space-y-5">
        <div class="flex flex-wrap items-end justify-between gap-3">
            <div>
                <h1 class="text-[1.5rem] sm:text-[1.7rem] font-bold text-deep-900">Data Lanskap &amp; Kondisi Lapangan</h1>
                <p class="text-[13.5px] text-deep-600 mt-1 max-w-2xl">Kondisi lereng dalam radius 50 m dari setiap node sensor. Data ini melengkapi telemetri sensor untuk konteks penilaian risiko.</p>
            </div>
            <div class="flex flex-wrap gap-2">
                <a href="{{ route('lanskap.panduan') }}" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-air-200 border border-air-300 text-deep-800 text-[12.5px] font-semibold hover:bg-air-300 transition">
                    <span class="material-symbols-outlined text-[17px]" aria-hidden="true">menu_book</span>Panduan pengisian
                </a>
                @if($bisaKelola)
                <a href="{{ route('lanskap.create', $pilihan ? ['node' => $pilihan->id] : []) }}" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-500 hover:bg-teal-600 text-white text-[12.5px] font-semibold transition">
                    <span class="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>Isi data lanskap
                </a>
                @endif
            </div>
        </div>

        @if(session('success'))
        <div class="bg-emerald-50 border border-emerald-200 text-emerald-700 text-[13px] font-semibold px-4 py-3 rounded-xl">{{ session('success') }}</div>
        @endif

        <!-- Pilih desa -->
        <div class="card px-3 py-2 flex items-center gap-3">
            <span class="hidden sm:inline-flex items-center gap-1 text-[12px] font-semibold text-deep-500 shrink-0">
                <span class="material-symbols-outlined text-[17px]" aria-hidden="true">location_on</span>Pilih desa
            </span>
            <nav class="no-scrollbar flex-1 min-w-0 overflow-x-auto flex gap-2" aria-label="Pilih desa">
                @foreach(collect([null])->merge($desaList) as $d)
                    @php $aktif = ($desa ?? null) === $d; @endphp
                    <a href="{{ route('lanskap.index', $d ? ['desa' => $d] : []) }}" @if($aktif) aria-current="true" @endif
                       class="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[12.5px] font-semibold transition {{ $aktif ? 'bg-teal-500 border-teal-500 text-white' : 'bg-white border-air-300 text-deep-700 hover:border-teal-500' }}">
                        @if($d === null)<span class="material-symbols-outlined text-[16px]" aria-hidden="true">select_all</span>Semua desa @else {{ $d }} @endif
                    </a>
                @endforeach
            </nav>
        </div>

        <section class="card p-4 sm:p-5">
            <div class="flex flex-wrap items-center justify-between gap-3">
                <h2 class="font-bold text-deep-900 text-[15px]">
                    {{ $pilihan ? 'Data lanskap ' . $pilihan->label : ($desa ? 'Data lanskap Desa ' . $desa : 'Semua data lanskap') }}
                    <span class="ml-1 whitespace-nowrap px-2 py-0.5 rounded-full bg-air-100 text-deep-700 text-[11.5px] font-semibold">{{ $entries->count() }} data</span>
                </h2>
                <form method="GET" action="{{ route('lanskap.index') }}" class="flex items-center gap-2">
                    @if($desa)<input type="hidden" name="desa" value="{{ $desa }}">@endif
                    <label for="filterNode" class="text-[12px] font-semibold text-deep-600">Node</label>
                    <select id="filterNode" name="node" onchange="this.form.submit()" class="px-3 py-1.5 border border-air-300 rounded-lg text-[12.5px] font-semibold text-deep-700 bg-white focus:outline-none">
                        <option value="">{{ $desa ? 'Semua node di ' . $desa : 'Semua node' }}</option>
                        @foreach($nodes as $n)
                            <option value="{{ $n->id }}" @selected($pilihan && $pilihan->id === $n->id)>{{ $n->label }}</option>
                        @endforeach
                    </select>
                </form>
            </div>

            @if($entries->isEmpty())
                <div class="mt-4 rounded-xl border border-dashed border-air-300 p-8 text-center text-[13px] text-deep-500">
                    {{ $pilihan ? 'Belum ada data lanskap untuk node ini.' : ($desa ? 'Belum ada data lanskap di Desa ' . $desa . '.' : 'Belum ada data lanskap yang tersimpan.') }}
                    @if($bisaKelola)
                        <a href="{{ route('lanskap.create', $pilihan ? ['node' => $pilihan->id] : []) }}" class="block mt-2 font-semibold text-teal-700 hover:underline">Isi data lanskap sekarang</a>
                    @endif
                </div>
            @else
                <div class="mt-4 overflow-x-auto">
                    <table class="w-full text-[12.5px] text-left text-deep-700">
                        <thead class="text-[11px] text-white uppercase bg-deep-900">
                            <tr>
                                <th class="px-3 py-2.5 whitespace-nowrap">Node</th>
                                <th class="px-3 py-2.5 min-w-[150px]">Lokasi</th>
                                @foreach($kolom as $label)<th class="px-3 py-2.5 whitespace-nowrap">{{ $label }}</th>@endforeach
                                <th class="px-3 py-2.5 min-w-[180px]">Catatan</th>
                                <th class="px-3 py-2.5 whitespace-nowrap">Diperbarui</th>
                                @if($bisaKelola)<th class="px-3 py-2.5">Aksi</th>@endif
                            </tr>
                        </thead>
                        <tbody>
                            @foreach($entries as $e)
                            <tr class="border-b border-air-200 hover:bg-air-50 align-top">
                                <td class="px-3 py-2.5 whitespace-nowrap font-semibold text-deep-900">{{ $e->node?->node_code ?? '-' }}<span class="block text-[11px] font-normal text-deep-500">{{ $e->node?->desa ? 'Desa ' . $e->node->desa : '' }}</span></td>
                                <td class="px-3 py-2.5">{{ $e->location_name ?: '-' }}</td>
                                @foreach($kolom as $f => $label)<td class="px-3 py-2.5 whitespace-nowrap">{{ $nilai($e, $f) }}</td>@endforeach
                                <td class="px-3 py-2.5 text-deep-600"><span class="line-clamp-3" title="{{ $e->field_notes }}">{{ $e->field_notes ?: '-' }}</span></td>
                                <td class="px-3 py-2.5 whitespace-nowrap text-[11.5px] text-deep-500">{{ optional($e->updated_at ?? $e->created_at)->format('d/m/Y H:i') }}@if($e->user)<span class="block">oleh {{ $e->user->name }}</span>@endif</td>
                                @if($bisaKelola)
                                <td class="px-3 py-2.5 whitespace-nowrap">
                                    <a href="{{ route('lanskap.create', ['edit' => $e->id]) }}" class="text-teal-700 hover:underline text-[12px] font-semibold">Edit</a>
                                    <form method="POST" action="{{ route('lanskap.destroy', $e->id) }}" class="inline" onsubmit="return confirm('Hapus data lanskap ini?')">
                                        @csrf
                                        @method('DELETE')
                                        <button type="submit" class="ml-2 text-rose-600 hover:underline text-[12px] font-semibold">Hapus</button>
                                    </form>
                                </td>
                                @endif
                            </tr>
                            @endforeach
                        </tbody>
                    </table>
                </div>
            @endif
        </section>
    </div>

</body>
</html>
