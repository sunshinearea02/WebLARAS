<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>Check-in Warga — LARAS</title>
    <script src="https://cdn.tailwindcss.com"></script>
    @include('partials.theme')
    <style>
        @keyframes ldPop { from { transform: translateY(6px) scale(.97); } to { transform: none; } }
        .ld-pop { animation: ldPop .16s ease-out; }
    </style>
</head>
@php
    $bisaKelola = auth()->check() && auth()->user()->can('kelola-data');
    // id posko -> nama & jenis (posko dari database tersimpan sebagai angka di data check-in)
    $jenisPosko = config('laras.jenis_posko');
    $infoPosko = collect($daftarPosko)->mapWithKeys(function ($p) use ($jenisPosko) {
        $j = $jenisPosko[$p['jenis'] ?? 'evakuasi'] ?? $jenisPosko['evakuasi'];
        return [(string) $p['id'] => ['nama' => $p['nama'], 'label' => $j['label'], 'warna' => $j['warna']]];
    });
    $poskoCell = function ($id) use ($infoPosko) {
        return $infoPosko[(string) $id] ?? ['nama' => (string) $id, 'label' => null, 'warna' => null];
    };
    $jumlah = [
        'Total'           => $checkins->count(),
        'Sehat'           => $checkins->where('kondisi', 'Sehat')->count(),
        'Luka'            => $checkins->whereIn('kondisi', ['Luka Ringan', 'Luka Berat'])->count(),
        'Lansia / Rentan' => $checkins->where('kondisi', 'Lansia / Rentan')->count(),
    ];
    $badge = fn ($k) => match ($k) {
        'Sehat'       => 'bg-emerald-50 text-emerald-700 border-emerald-200',
        'Luka Ringan' => 'bg-amber-50 text-amber-700 border-amber-200',
        'Luka Berat'  => 'bg-rose-50 text-rose-700 border-rose-200',
        default       => 'bg-air-100 text-deep-700 border-air-300',
    };
@endphp
<body class="bg-cream-50 text-deep-900 min-h-screen flex flex-col">

    @include('partials.navbar', ['active' => 'checkin'])

    <main class="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-6 space-y-5">
        <div>
            <h1 class="text-[1.5rem] sm:text-[1.7rem] font-bold text-deep-900">Check-in Warga di Posko</h1>
            <p class="text-[13.5px] text-deep-600 mt-1 max-w-3xl">Daftar warga yang sudah tiba dan melapor di posko evakuasi, supaya keluarga dan tim SAR tahu siapa saja yang sudah aman. Pendataan dilakukan oleh kader dan admin di posko.</p>
        </div>

        <!-- Ringkasan -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            @foreach($jumlah as $label => $n)
                <div class="card px-4 py-3">
                    <p class="text-[11.5px] text-deep-500">{{ $label === 'Total' ? 'Total warga' : $label }}</p>
                    <p data-ringkas="{{ $label }}" class="text-[1.4rem] font-extrabold font-heading text-deep-900 leading-tight">{{ $n }}</p>
                </div>
            @endforeach
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
            @if($bisaKelola)
            <!-- Form check-in (admin & kader) -->
            <section class="card p-5">
                <h2 class="font-bold text-deep-900 text-[15px] flex items-center gap-2"><span class="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>Form check-in warga</h2>
                <form id="formCheckin" class="mt-4 space-y-3.5">
                    <div>
                        <label for="selectPosko" class="block text-[11.5px] font-semibold text-deep-600 mb-1">Posko evakuasi</label>
                        <select id="selectPosko" required class="w-full px-3 py-2 border border-air-300 rounded-lg text-[13px] text-deep-800 bg-white focus:ring-2 focus:ring-teal-500 focus:outline-none">
                            @foreach($daftarPosko as $p)
                                <option value="{{ $p['id'] }}" data-lokasi="{{ $p['lokasi'] }}">{{ $p['nama'] }} · {{ $infoPosko[(string) $p['id']]['label'] }}</option>
                            @endforeach
                        </select>
                    </div>
                    <p id="teksLokasiPosko" class="rounded-lg bg-air-100 border border-air-200 px-3 py-2 text-[12px] text-deep-700">{{ $daftarPosko[0]['lokasi'] ?? '-' }}</p>
                    <div>
                        <label for="nama_lengkap" class="block text-[11.5px] font-semibold text-deep-600 mb-1">Nama lengkap</label>
                        <input type="text" id="nama_lengkap" required maxlength="255" placeholder="Contoh: Budi Santoso" class="w-full px-3 py-2 border border-air-300 rounded-lg text-[13px] focus:ring-2 focus:ring-teal-500 focus:outline-none">
                    </div>
                    <div>
                        <label for="asal" class="block text-[11.5px] font-semibold text-deep-600 mb-1">Asal / RT / RW</label>
                        <input type="text" id="asal" required maxlength="255" placeholder="Contoh: Dusun Padusan RT 02 RW 01" class="w-full px-3 py-2 border border-air-300 rounded-lg text-[13px] focus:ring-2 focus:ring-teal-500 focus:outline-none">
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label for="usia" class="block text-[11.5px] font-semibold text-deep-600 mb-1">Usia (tahun)</label>
                            <input type="number" id="usia" min="0" max="120" required placeholder="38" class="w-full px-3 py-2 border border-air-300 rounded-lg text-[13px] focus:ring-2 focus:ring-teal-500 focus:outline-none">
                        </div>
                        <div>
                            <label for="kondisi" class="block text-[11.5px] font-semibold text-deep-600 mb-1">Kondisi</label>
                            <select id="kondisi" required class="w-full px-3 py-2 border border-air-300 rounded-lg text-[13px] bg-white focus:ring-2 focus:ring-teal-500 focus:outline-none">
                                <option value="Sehat">Sehat</option>
                                <option value="Luka Ringan">Luka Ringan</option>
                                <option value="Luka Berat">Luka Berat</option>
                                <option value="Lansia / Rentan">Lansia / Rentan</option>
                            </select>
                        </div>
                    </div>
                    <button type="submit" id="btnCheckin" class="w-full inline-flex items-center justify-center gap-1.5 bg-teal-500 hover:bg-teal-600 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg text-[13px] transition">
                        <span class="material-symbols-outlined text-[18px]" aria-hidden="true">how_to_reg</span>Simpan check-in
                    </button>
                </form>
            </section>
            @else
            <!-- Info untuk warga -->
            <section class="card p-5 text-[13px] text-deep-700 space-y-2.5">
                <h2 class="font-bold text-deep-900 text-[15px] flex items-center gap-2"><span class="w-2.5 h-2.5 rounded-full bg-amber-500"></span>Cara check-in</h2>
                <p>Saat tiba di posko evakuasi, laporkan diri dan anggota keluarga Anda kepada <b>kader atau petugas posko</b>. Mereka yang akan mencatat di daftar ini.</p>
                <p>Mencari anggota keluarga? Cari namanya di daftar di samping, atau tanyakan langsung ke petugas posko.</p>
                <a href="{{ route('peta-evakuasi.index') }}" class="inline-flex items-center gap-1 text-[12.5px] font-semibold text-teal-700 hover:underline">Lihat posko &amp; rute evakuasi <span class="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span></a>
            </section>
            @endif

            <!-- Rekap -->
            <section class="card p-5 lg:col-span-2">
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <h2 class="font-bold text-deep-900 text-[15px]">Rekap warga check-in <span id="labelTotal" class="ml-1 whitespace-nowrap px-2 py-0.5 rounded-full bg-air-100 text-deep-700 text-[11.5px] font-semibold">{{ $checkins->count() }} warga</span></h2>
                        <p class="text-[12px] text-deep-500">Urut dari yang terbaru</p>
                    </div>
                    <div class="flex flex-wrap items-center gap-2">
                        <label for="cariNama" class="sr-only">Cari nama</label>
                        <input id="cariNama" type="search" placeholder="Cari nama / asal…" class="px-3 py-1.5 border border-air-300 rounded-lg text-[12.5px] w-44 focus:ring-2 focus:ring-teal-500 focus:outline-none">
                        <label for="filterPosko" class="sr-only">Filter posko</label>
                        <select id="filterPosko" class="px-3 py-1.5 border border-air-300 rounded-lg text-[12.5px] font-semibold text-deep-700 bg-white focus:outline-none">
                            <option value="SEMUA">Semua posko</option>
                            @foreach($daftarPosko as $p)
                                <option value="{{ $p['id'] }}">{{ $p['nama'] }} ({{ $infoPosko[(string) $p['id']]['label'] }})</option>
                            @endforeach
                        </select>
                    </div>
                </div>

                <div class="mt-4 overflow-x-auto">
                    <table class="w-full text-[12.5px] text-left text-deep-700">
                        <thead class="text-[11px] text-white uppercase bg-deep-900">
                            <tr>
                                <th class="px-2 py-2.5 w-8">No</th>
                                <th class="px-3 py-2.5">Nama warga</th>
                                <th class="px-3 py-2.5">Posko</th>
                                <th class="px-3 py-2.5 min-w-[120px]">Asal</th>
                                <th class="px-2 py-2.5 w-14">Usia</th>
                                <th class="px-3 py-2.5 whitespace-nowrap">Kondisi</th>
                                <th class="px-3 py-2.5 whitespace-nowrap">Waktu</th>
                                @if($bisaKelola)<th class="px-3 py-2.5">Aksi</th>@endif
                            </tr>
                        </thead>
                        <tbody id="bodyTabel">
                            @forelse($checkins as $i => $w)
                            <tr class="border-b border-air-200 hover:bg-air-50">
                                <td class="px-2 py-2.5 font-mono text-center align-top">{{ $i + 1 }}</td>
                                <td class="px-3 py-2.5 font-semibold text-deep-900 align-top">{{ $w->nama_lengkap }}</td>
                                @php $pc = $poskoCell($w->posko_id); @endphp
                                <td class="px-3 py-2.5 align-top min-w-[170px]"><span class="font-semibold text-teal-700 block">{{ $pc['nama'] }}</span>@if($pc['label'])<span class="inline-block mt-0.5 px-1.5 py-px rounded text-[10px] font-semibold text-white" style="background: {{ $pc['warna'] }}">{{ $pc['label'] }}</span>@endif<span class="text-[11px] text-deep-400 leading-tight line-clamp-2" title="{{ $w->lokasi_posko }}">{{ $w->lokasi_posko }}</span></td>
                                <td class="px-3 py-2.5 align-top leading-relaxed min-w-[120px]">{{ $w->asal }}</td>
                                <td class="px-2 py-2.5 font-mono whitespace-nowrap align-top">{{ $w->usia }} th</td>
                                <td class="px-3 py-2.5 whitespace-nowrap align-top"><span class="inline-block border px-2 py-0.5 rounded-full text-[11px] font-semibold {{ $badge($w->kondisi) }}">{{ $w->kondisi }}</span></td>
                                <td class="px-3 py-2.5 text-deep-400 font-mono text-[11px] whitespace-nowrap align-top">{{ optional($w->created_at)->format('d M H:i') }}</td>
                                @if($bisaKelola)<td class="px-3 py-2.5 align-top"><button type="button" data-hapus="{{ $w->id }}" class="text-rose-600 hover:text-rose-700 text-[11.5px] font-semibold hover:underline">Hapus</button></td>@endif
                            </tr>
                            @empty
                            <tr><td colspan="{{ $bisaKelola ? 8 : 7 }}" class="text-center py-6 text-deep-400">Belum ada warga yang check-in di posko.</td></tr>
                            @endforelse
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    </main>

    <!-- Pop-up pemberitahuan / konfirmasi -->
    <div id="larasDialog" class="fixed inset-0 z-[1400] hidden items-center justify-center bg-deep-900/45 px-4" role="alertdialog" aria-modal="true" aria-labelledby="ldTitle" aria-describedby="ldMsg">
        <div class="ld-pop w-full max-w-sm bg-white rounded-2xl shadow-float p-5 text-center">
            <span id="ldIcon" class="mx-auto w-12 h-12 rounded-full flex items-center justify-center bg-air-100 text-teal-600"><span class="material-symbols-outlined text-[26px]" aria-hidden="true">info</span></span>
            <h3 id="ldTitle" class="mt-3 text-[16px] font-bold text-deep-900"></h3>
            <p id="ldMsg" class="mt-1 text-[13px] text-deep-600 leading-relaxed whitespace-pre-line"></p>
            <div class="mt-4 flex justify-center gap-2">
                <button type="button" id="ldCancel" class="hidden px-4 py-2 rounded-lg border border-air-300 hover:bg-air-100 text-[13px] font-semibold text-deep-700"></button>
                <button type="button" id="ldOk" class="px-4 py-2 rounded-lg bg-teal-500 hover:bg-teal-600 text-white text-[13px] font-semibold">Mengerti</button>
            </div>
        </div>
    </div>

<script>
(function () {
    const BISA_KELOLA = @json($bisaKelola);
    const CSRF = document.querySelector('meta[name="csrf-token"]').content;
    const URL_LIST = @json(route('peta-evakuasi.checkins-list'));
    const URL_SIMPAN = @json(route('peta-evakuasi.checkin'));
    const URL_HAPUS = @json(url('/peta-evakuasi/checkin'));
    const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    let data = @json($checkins->values());
    const INFO_POSKO = @json($infoPosko);
    const poskoInfo = id => INFO_POSKO[String(id)] || { nama: String(id ?? '-'), label: null, warna: null };

    async function handleJson(res) {
        const body = await res.json().catch(() => ({}));
        if (res.status === 401 || res.status === 403) throw new Error(body.message || 'Hanya kader / admin yang boleh melakukan aksi ini.');
        if (res.status === 419) throw new Error('Sesi kedaluwarsa. Muat ulang halaman lalu coba lagi.');
        if (res.status === 422) throw new Error(Object.values(body.errors || {}).flat().join('\n') || body.message);
        if (!res.ok) throw new Error(body.message || 'Terjadi kesalahan server.');
        return body;
    }

    // ---- pop-up ----
    const LD = {
        success: ['check_circle', 'bg-emerald-100 text-emerald-600', 'bg-teal-500 hover:bg-teal-600'],
        error:   ['error', 'bg-rose-100 text-rose-600', 'bg-teal-500 hover:bg-teal-600'],
        danger:  ['delete', 'bg-rose-100 text-rose-600', 'bg-rose-600 hover:bg-rose-700'],
    };
    let ldResolve = null;
    function dialog(type, title, message, okText = 'Mengerti', cancelText = null) {
        const el = document.getElementById('larasDialog'), t = LD[type] || LD.success, icon = document.getElementById('ldIcon');
        icon.className = 'mx-auto w-12 h-12 rounded-full flex items-center justify-center ' + t[1];
        icon.firstElementChild.textContent = t[0];
        document.getElementById('ldTitle').textContent = title;
        document.getElementById('ldMsg').textContent = message || '';
        const ok = document.getElementById('ldOk'), cancel = document.getElementById('ldCancel');
        ok.textContent = okText; ok.className = 'px-4 py-2 rounded-lg text-white text-[13px] font-semibold transition ' + t[2];
        cancel.textContent = cancelText || ''; cancel.classList.toggle('hidden', !cancelText);
        el.classList.remove('hidden'); el.classList.add('flex');
        setTimeout(() => ok.focus(), 30);
        return new Promise(r => { ldResolve = r; });
    }
    function tutup(val) {
        const el = document.getElementById('larasDialog'); el.classList.add('hidden'); el.classList.remove('flex');
        if (ldResolve) { const r = ldResolve; ldResolve = null; r(val); }
    }
    document.getElementById('ldOk').addEventListener('click', () => tutup(true));
    document.getElementById('ldCancel').addEventListener('click', () => tutup(false));
    document.getElementById('larasDialog').addEventListener('click', e => { if (e.target.id === 'larasDialog') tutup(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && ldResolve) tutup(false); });

    // ---- tabel ----
    const BADGE = { 'Sehat': 'bg-emerald-50 text-emerald-700 border-emerald-200', 'Luka Ringan': 'bg-amber-50 text-amber-700 border-amber-200', 'Luka Berat': 'bg-rose-50 text-rose-700 border-rose-200' };
    function waktu(ts) {
        const d = new Date(ts); if (isNaN(d)) return '';
        return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }) + ' ' + d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    }
    function render() {
        const posko = document.getElementById('filterPosko').value;
        const q = document.getElementById('cariNama').value.trim().toLowerCase();
        const rows = data.filter(w => (posko === 'SEMUA' || String(w.posko_id) === posko)
            && (!q || String(w.nama_lengkap).toLowerCase().includes(q) || String(w.asal).toLowerCase().includes(q)));
        document.getElementById('labelTotal').textContent = rows.length + ' warga';
        const set = (k, n) => { const el = document.querySelector('[data-ringkas="' + k + '"]'); if (el) el.textContent = n; };
        set('Total', data.length);
        set('Sehat', data.filter(w => w.kondisi === 'Sehat').length);
        set('Luka', data.filter(w => w.kondisi === 'Luka Ringan' || w.kondisi === 'Luka Berat').length);
        set('Lansia / Rentan', data.filter(w => w.kondisi === 'Lansia / Rentan').length);
        const tb = document.getElementById('bodyTabel');
        if (!rows.length) { tb.innerHTML = '<tr><td colspan="' + (BISA_KELOLA ? 8 : 7) + '" class="text-center py-6 text-deep-400">' + (data.length ? 'Tidak ada warga yang cocok.' : 'Belum ada warga yang check-in di posko.') + '</td></tr>'; return; }
        tb.innerHTML = rows.map((w, i) => '<tr class="border-b border-air-200 hover:bg-air-50">'
            + '<td class="px-2 py-2.5 font-mono text-center align-top">' + (i + 1) + '</td>'
            + '<td class="px-3 py-2.5 font-semibold text-deep-900 align-top">' + esc(w.nama_lengkap) + '</td>'
            + '<td class="px-3 py-2.5 align-top min-w-[170px]"><span class="font-semibold text-teal-700 block">' + esc(poskoInfo(w.posko_id).nama) + '</span>'
            + (poskoInfo(w.posko_id).label ? '<span class="inline-block mt-0.5 px-1.5 py-px rounded text-[10px] font-semibold text-white" style="background:' + poskoInfo(w.posko_id).warna + '">' + esc(poskoInfo(w.posko_id).label) + '</span>' : '')
            + '<span class="text-[11px] text-deep-400 leading-tight line-clamp-2" title="' + esc(w.lokasi_posko) + '">' + esc(w.lokasi_posko) + '</span></td>'
            + '<td class="px-3 py-2.5 align-top leading-relaxed min-w-[120px]">' + esc(w.asal) + '</td>'
            + '<td class="px-2 py-2.5 font-mono whitespace-nowrap align-top">' + esc(w.usia) + ' th</td>'
            + '<td class="px-3 py-2.5 whitespace-nowrap align-top"><span class="inline-block border px-2 py-0.5 rounded-full text-[11px] font-semibold ' + (BADGE[w.kondisi] || 'bg-air-100 text-deep-700 border-air-300') + '">' + esc(w.kondisi) + '</span></td>'
            + '<td class="px-3 py-2.5 text-deep-400 font-mono text-[11px] whitespace-nowrap align-top">' + esc(waktu(w.created_at)) + '</td>'
            + (BISA_KELOLA ? '<td class="px-3 py-2.5 align-top"><button type="button" data-hapus="' + Number(w.id) + '" class="text-rose-600 hover:text-rose-700 text-[11.5px] font-semibold hover:underline">Hapus</button></td>' : '')
            + '</tr>').join('');
    }
    function muat() {
        return fetch(URL_LIST, { headers: { 'Accept': 'application/json' } }).then(handleJson).then(d => { data = Array.isArray(d) ? d : []; render(); }).catch(() => {});
    }
    document.getElementById('filterPosko').addEventListener('change', render);
    // dibuka dari pop-up posko di peta: /check-in?posko=ID langsung tersaring
    (function () {
        const awal = new URLSearchParams(location.search).get('posko');
        const sel = document.getElementById('filterPosko');
        if (awal && [...sel.options].some(o => o.value === awal)) { sel.value = awal; render(); }
    })();
    document.getElementById('cariNama').addEventListener('input', render);
    setInterval(muat, 30000);   // rekap ikut diperbarui otomatis

    // ---- form & hapus (admin/kader) ----
    const form = document.getElementById('formCheckin');
    if (BISA_KELOLA && form) {
        const sel = document.getElementById('selectPosko'), lok = document.getElementById('teksLokasiPosko'), btn = document.getElementById('btnCheckin');
        sel.addEventListener('change', () => { lok.textContent = sel.options[sel.selectedIndex].dataset.lokasi || '-'; });
        form.addEventListener('submit', e => {
            e.preventDefault();
            btn.disabled = true;
            fetch(URL_SIMPAN, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'X-CSRF-TOKEN': CSRF },
                body: JSON.stringify({ posko_id: sel.value, nama_lengkap: form.nama_lengkap.value, asal: form.asal.value, usia: form.usia.value, kondisi: form.kondisi.value }),
            })
            .then(handleJson)
            .then(res => { form.reset(); lok.textContent = sel.options[0]?.dataset.lokasi || '-'; dialog('success', 'Check-in berhasil', res.message); return muat(); })
            .catch(err => dialog('error', 'Check-in gagal', err.message))
            .finally(() => { btn.disabled = false; });
        });
        document.addEventListener('click', async e => {
            const b = e.target.closest('[data-hapus]');
            if (!b) return;
            if (!await dialog('danger', 'Hapus data check-in?', 'Data warga ini akan dihapus dari daftar posko.', 'Ya, hapus', 'Batal')) return;
            fetch(URL_HAPUS + '/' + b.dataset.hapus, { method: 'DELETE', headers: { 'Accept': 'application/json', 'X-CSRF-TOKEN': CSRF } })
                .then(handleJson).then(muat)
                .catch(err => dialog('error', 'Gagal menghapus', err.message));
        });
    }
})();
</script>
</body>
</html>
