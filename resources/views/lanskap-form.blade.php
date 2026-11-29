<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Isi Data Lanskap — LARAS</title>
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

    <div class="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        <div>
            <a href="{{ route('lanskap.index') }}" class="inline-flex items-center gap-1 text-[12.5px] font-semibold text-teal-700 hover:underline">
                <span class="material-symbols-outlined text-[17px]" aria-hidden="true">arrow_back</span>Kembali ke Data Lanskap
            </a>
            <h1 class="mt-2 text-[1.5rem] sm:text-[1.7rem] font-bold text-deep-900">{{ $editing ? 'Edit Data Lanskap' : 'Isi Data Lanskap' }}</h1>
            <p class="text-[13.5px] text-deep-600 mt-1 max-w-2xl">Isi kondisi lereng dalam radius 50 m dari node sensor. Data ini melengkapi telemetri sensor untuk konteks penilaian risiko.</p>
            <a href="{{ route('lanskap.panduan') }}" target="_blank" class="mt-3 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-air-200 border border-air-300 text-deep-800 text-[12px] font-semibold hover:bg-air-300 transition">
                <span class="material-symbols-outlined text-[17px]" aria-hidden="true">menu_book</span>Panduan pengisian untuk kader
            </a>
        </div>

        @if($errors->any())
        <div class="bg-rose-50 border border-rose-200 text-rose-700 text-xs px-4 py-3 rounded-xl shadow-sm">
            <p class="font-bold mb-1">Periksa kembali isian form:</p>
            <ul class="list-disc list-inside space-y-0.5">
                @foreach($errors->all() as $error)
                <li>{{ $error }}</li>
                @endforeach
            </ul>
        </div>
        @endif

            @php
                // Nilai awal form: old() setelah validasi gagal, lalu data yang sedang diedit
                $val = fn ($field) => old($field, $editing?->{$field});
                $slopeCut = old('artificial_slope_cutting',
                    $editing === null || $editing->artificial_slope_cutting === null
                        ? null
                        : ($editing->artificial_slope_cutting ? 'ada' : 'tidak_ada'));
            @endphp
            <form method="POST"
                  action="{{ $editing ? route('lanskap.update', $editing->id) : route('lanskap.store') }}"
                  class="bg-white rounded-2xl border {{ $editing ? 'border-amber-300 ring-2 ring-amber-100' : 'border-slate-200' }} shadow-sm p-6 md:p-8 space-y-8">
                @csrf
                @if($editing)
                    @method('PUT')
                    <div class="flex items-center justify-between bg-amber-50 border border-amber-200 text-amber-800 text-xs px-4 py-3 rounded-xl">
                        <span>✏️ Mengedit data: <strong>{{ $editing->location_name }}</strong></span>
                        <a href="{{ route('lanskap.index', ['node' => $editing->node_id]) }}" class="font-bold hover:underline">Batal edit</a>
                    </div>
                @endif

                <!-- SECTION 1: IDENTITAS LOKASI -->
                <div>
                    <h3 class="text-xs font-bold uppercase tracking-widest text-slate-400 mb-4 font-mono">Identitas Lokasi</h3>
                    @if($nodes->isEmpty())
                    <div class="mb-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs px-4 py-3 rounded-xl">
                        Belum ada data di tabel <strong>sensor_nodes</strong>. Tambahkan node sensor terlebih dahulu di database sebelum mengisi data lanskap.
                    </div>
                    @endif
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div>
                            <label class="block text-xs font-bold uppercase text-slate-700 mb-1.5">Node Sensor <span class="text-rose-500">*</span></label>
                            <select name="node_id" required
                                    class="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none">
                                <option value="">— Pilih Node Sensor —</option>
                                @foreach($nodes as $node)
                                <option value="{{ $node->id }}" @selected((string) old('node_id', $nodeAwal) === (string) $node->id)>{{ $node->label }}</option>
                                @endforeach
                            </select>
                        </div>
                        <div>
                            <label class="block text-xs font-bold uppercase text-slate-700 mb-1.5">Nama / ID Lokasi <span class="text-rose-500">*</span></label>
                            <input type="text" name="location_name" value="{{ $val('location_name') }}" required
                                   placeholder="Contoh: Titik Sensor A - Lereng Utara"
                                   class="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none">
                        </div>
                        <div class="md:col-span-2">
                            <label class="block text-xs font-bold uppercase text-slate-700 mb-1.5">Catatan Kondisi Lapangan</label>
                            <textarea name="field_notes" rows="3" placeholder="Catatan bebas, observasi tambahan dari lapangan..."
                                      class="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none">{{ $val('field_notes') }}</textarea>
                        </div>
                    </div>
                </div>

                <!-- SECTION 2: KONDISI FISIK LERENG -->
                <div>
                    <h3 class="text-xs font-bold uppercase tracking-widest text-slate-400 mb-4 font-mono">Kondisi Fisik Lereng</h3>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-5">

                        @php
                        $selectFields = [
                            'dominant_vegetation'  => 'Jenis Vegetasi Dominan',
                            'slope_classification' => 'Klasifikasi Kemiringan Lereng',
                            'drainage_condition'   => 'Kondisi Drainase',
                            'soil_cracking'        => 'Keretakan Tanah',
                            'soil_type'            => 'Jenis Tanah',
                            'landslide_history'    => 'Riwayat Kejadian Longsor',
                        ];
                        @endphp

                        @foreach($selectFields as $field => $label)
                        <div>
                            <div class="flex items-center justify-between mb-1.5">
                                <label class="block text-xs font-bold uppercase text-slate-700">{{ $label }}</label>
                                <a href="{{ route('lanskap.panduan') }}#{{ $field }}" target="_blank" class="text-[11px] font-semibold text-teal-600 hover:underline">Cara menilai?</a>
                            </div>
                            <select name="{{ $field }}"
                                    class="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none">
                                <option value="">— Pilih {{ $label }} —</option>
                                @if(isset($options[$field]))
                                    @foreach($options[$field] as $opt)
                                    <option value="{{ $opt }}" @selected($val($field) === $opt)>{{ $opt }}</option>
                                    @endforeach
                                @endif
                            </select>
                        </div>
                        @endforeach

                    </div>
                </div>

                <!-- SECTION 3: INTERVENSI MANUSIA -->
                <div>
                    <h3 class="text-xs font-bold uppercase tracking-widest text-slate-400 mb-4 font-mono">Konteks Area &amp; Intervensi Manusia</h3>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-5">

                        <div>
                            <div class="flex items-center justify-between mb-1.5">
                                <label class="block text-xs font-bold uppercase text-slate-700">Pemotongan Lereng Buatan Manusia</label>
                                <a href="{{ route('lanskap.panduan') }}#artificial_slope_cutting" target="_blank" class="text-[11px] font-semibold text-teal-600 hover:underline">Cara menilai?</a>
                            </div>
                            <div class="flex gap-3 mt-1.5">
                                <label class="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-sm cursor-pointer flex-1 justify-center hover:bg-slate-50">
                                    <input type="radio" name="artificial_slope_cutting" value="ada" @checked($slopeCut === 'ada') class="accent-blue-600">
                                    Ada
                                </label>
                                <label class="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-sm cursor-pointer flex-1 justify-center hover:bg-slate-50">
                                    <input type="radio" name="artificial_slope_cutting" value="tidak_ada" @checked($slopeCut === 'tidak_ada') class="accent-blue-600">
                                    Tidak Ada
                                </label>
                            </div>
                        </div>

                        <div class="md:col-span-2">
                            <div class="flex items-center justify-between mb-1.5">
                                <label class="block text-xs font-bold uppercase text-slate-700">Terdapat Perkuatan Geosintetik</label>
                                <a href="{{ route('lanskap.panduan') }}#geosynthetic_reinforcement" target="_blank" class="text-[11px] font-semibold text-teal-600 hover:underline">Cara menilai?</a>
                            </div>
                            <select name="geosynthetic_reinforcement"
                                    class="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none">
                                <option value="">— Pilih Jenis Perkuatan —</option>
                                @if(isset($options['geosynthetic_reinforcement']))
                                    @foreach($options['geosynthetic_reinforcement'] as $opt)
                                    <option value="{{ $opt }}" @selected($val('geosynthetic_reinforcement') === $opt)>{{ $opt }}</option>
                                    @endforeach
                                @endif
                            </select>
                        </div>

                    </div>
                </div>

                <div class="pt-2 flex justify-end">
                    <button type="submit" class="px-7 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all">
                        {{ $editing ? 'Simpan Perubahan' : 'Simpan Data Lanskap' }}
                    </button>
                </div>
            </form>
    </div>

</body>
</html>
