{{--
    Header bersama untuk semua halaman.
      - Header      : logo, menu horizontal (laptop), Masuk Petugas / ikon profil
      - Menu HP     : baris menu yang bisa digeser di bawah logo
      - Menu petugas (Verifikasi, Data Lanskap, Data Sensor, Kelola Petugas, Keluar) ada di ikon profil.
    Pemakaian:  @include('partials.navbar', ['active' => 'lanskap'])
    active : 'home' | 'peta' | 'teknis' | 'chatbot' | 'edukasi' | 'kontak' | 'lanskap' | 'realtime' | 'verifikasi' | 'petugas'
--}}
@php
    $active = $active ?? null;
    $menu = [
        ['home',    'Beranda',         '/',                            'home'],
        ['peta',    'Pemantauan & Evakuasi', route('peta-evakuasi.index'), 'map'],
        ['checkin', 'Check-in Warga',  route('checkin.index'),         'how_to_reg'],
        ['chatbot', 'Tanya LARAS',     route('chatbot.index'),         'smart_toy'],
        ['edukasi', 'Edukasi',         route('edukasi.index'),         'menu_book'],
        ['kontak',  'Kontak',          route('kontak.index'),          'call'],
    ];

    // Menu khusus admin & kader: Edukasi & Kontak diganti Data Lanskap & Dashboard Sensor
    $petugas = auth()->check() && auth()->user()->can('kelola-data');
    if ($petugas) {
        $menu = array_values(array_filter($menu, fn ($m) => ! in_array($m[0], ['edukasi', 'kontak'], true)));
        $menu[] = ['lanskap', 'Data Lanskap',     route('lanskap.index'), 'landscape'];
        $menu[] = ['teknis',  'Dashboard Sensor', route('teknis.index'),  'monitoring'];
    }

    // Jumlah peringatan yang menunggu verifikasi kader (hanya untuk petugas)
    $pendingVerif = 0;
    if (auth()->check() && auth()->user()->isStaff()) {
        try { $pendingVerif = \App\Models\AlertVerification::where('state', 'pending')->count(); } catch (\Throwable $e) {}
    }
@endphp

<style>
    section[id] { scroll-margin-top: 88px; }
    .nav-link { position: relative; padding: 22px 2px; font-size: 13.5px; font-weight: 500; color: rgba(255,255,255,.78); white-space: nowrap; transition: color .15s; }
    .nav-link:hover { color: #fff; }
    .nav-link.is-active { color: #afd06e; font-weight: 600; }
    .nav-link.is-active::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 3px; border-radius: 3px 3px 0 0; background: #afd06e; }
    .nav-pill { padding: 6px 12px; border-radius: 9999px; font-size: 13px; font-weight: 600; color: #e2e6f1; background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.16); white-space: nowrap; }
    .nav-pill.is-active { color: #1d2a62; background: #afd06e; border-color: #afd06e; }
    .no-scrollbar { scrollbar-width: none; }
    .no-scrollbar::-webkit-scrollbar { display: none; }
</style>

<header class="sticky top-0 z-[1050] bg-deep-900 shadow-[0_2px_10px_-4px_rgba(18,27,68,.5)]">
    <!-- Baris utama -->
    <div class="border-b border-white/10">
        <div class="max-w-[1200px] mx-auto px-4 sm:px-6 h-[64px] flex items-center gap-3 sm:gap-6 min-w-0">
            <a href="/" class="flex items-center gap-3 shrink-0" aria-label="LARAS, ke beranda">
                <span class="w-10 h-10 rounded-xl bg-white flex items-center justify-center overflow-hidden">
                    <img src="/images/logo_laras.png" alt="" class="w-8 h-8 object-contain">
                </span>
                <span class="leading-tight">
                    <span class="block text-[16px] font-bold tracking-tight text-white font-heading">LARAS</span>
                    <span class="hidden xl:block text-[11px] text-air-300">Peringatan Dini &amp; Evakuasi Longsor</span>
                </span>
            </a>

            <nav class="hidden lg:flex items-center gap-4 xl:gap-6 self-stretch" aria-label="Menu utama">
                @foreach($menu as [$key, $label, $href])
                    <a href="{{ $href }}" data-nav="{{ $key }}" class="nav-link {{ $active === $key ? 'is-active' : '' }}">{{ $label }}</a>
                @endforeach
            </nav>

            <div class="ml-auto flex items-center gap-2">
                @if($pendingVerif > 0)
                    <a href="{{ route('verifikasi.index') }}" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[13px] font-bold whitespace-nowrap">
                        <span class="material-symbols-outlined text-[18px]" aria-hidden="true">notification_important</span>{{ $pendingVerif }}<span class="hidden sm:inline">&nbsp;perlu verifikasi</span>
                    </a>
                @endif
                @auth
                    <div class="relative" id="profilWrap">
                        <button type="button" id="profilBtn" aria-haspopup="true" aria-expanded="false" aria-label="Menu petugas {{ Auth::user()->name }}"
                                class="inline-flex items-center gap-2 pl-1 pr-2 py-1 rounded-full border border-white/25 hover:bg-white/10 transition">
                            <span class="w-8 h-8 rounded-full bg-teal-300 text-deep-900 flex items-center justify-center font-bold font-heading text-[14px]">{{ strtoupper(mb_substr(Auth::user()->name, 0, 1)) }}</span>
                            <span class="hidden xl:block text-[13px] font-semibold text-white max-w-[120px] truncate">{{ Auth::user()->name }}</span>
                            <span class="material-symbols-outlined text-[18px] text-air-300" aria-hidden="true">expand_more</span>
                        </button>
                        <div id="profilMenu" class="hidden absolute right-0 mt-2 w-64 bg-white border border-air-300 rounded-xl shadow-float p-2 z-50">
                            <div class="px-2 py-2 border-b border-air-200 mb-1">
                                <p class="text-sm font-semibold text-deep-900 truncate">{{ Auth::user()->name }}</p>
                                <p class="text-[11px] font-semibold uppercase tracking-wide text-teal-600">{{ Auth::user()->role }}</p>
                            </div>
                            @can('kelola-data')
                                <a href="{{ route('teknis.index') }}" class="flex items-center gap-2 px-2 py-2 rounded-lg text-sm text-deep-800 hover:bg-air-100 {{ $active === 'teknis' ? 'bg-air-100 font-semibold' : '' }}">
                                    <span class="material-symbols-outlined text-[18px] text-teal-600" aria-hidden="true">monitoring</span>Dashboard Sensor
                                </a>
                                <a href="{{ route('verifikasi.index') }}" class="flex items-center gap-2 px-2 py-2 rounded-lg text-sm text-deep-800 hover:bg-air-100">
                                    <span class="material-symbols-outlined text-[18px] text-teal-600" aria-hidden="true">verified_user</span>Verifikasi Peringatan
                                    @if($pendingVerif > 0)<span class="ml-auto px-2 py-0.5 rounded-full bg-rose-600 text-white text-[11px]">{{ $pendingVerif }}</span>@endif
                                </a>
                                <a href="{{ route('lanskap.index') }}" class="flex items-center gap-2 px-2 py-2 rounded-lg text-sm text-deep-800 hover:bg-air-100">
                                    <span class="material-symbols-outlined text-[18px] text-teal-600" aria-hidden="true">landscape</span>Data Lanskap
                                </a>
                                <a href="{{ route('data-realtime') }}" class="flex items-center gap-2 px-2 py-2 rounded-lg text-sm text-deep-800 hover:bg-air-100">
                                    <span class="material-symbols-outlined text-[18px] text-teal-600" aria-hidden="true">sensors</span>Data Sensor Realtime
                                </a>
                            @endcan
                            @can('kelola-akun')
                                <a href="{{ route('register') }}" class="flex items-center gap-2 px-2 py-2 rounded-lg text-sm text-deep-800 hover:bg-air-100">
                                    <span class="material-symbols-outlined text-[18px] text-teal-600" aria-hidden="true">person_add</span>Kelola Petugas
                                </a>
                            @endcan
                            <form action="{{ route('logout') }}" method="POST" class="border-t border-air-200 mt-1 pt-1">
                                @csrf
                                <button type="submit" class="w-full flex items-center gap-2 px-2 py-2 rounded-lg text-sm font-semibold text-rose-600 hover:bg-rose-50">
                                    <span class="material-symbols-outlined text-[18px]" aria-hidden="true">logout</span>Keluar
                                </button>
                            </form>
                        </div>
                    </div>
                @else
                    <a href="{{ route('login') }}" class="inline-flex items-center px-4 py-2 rounded-lg bg-teal-300 hover:bg-teal-200 text-deep-900 text-[14px] font-semibold font-heading transition whitespace-nowrap">Masuk<span class="hidden sm:inline">&nbsp;Petugas</span></a>
                @endauth
            </div>
        </div>
    </div>

    <!-- Menu HP: bisa digeser -->
    <nav class="lg:hidden border-b border-white/10 bg-deep-900" aria-label="Menu utama">
        <div class="no-scrollbar overflow-x-auto px-4 py-2 flex gap-2">
            @foreach($menu as [$key, $label, $href, $icon])
                <a href="{{ $href }}" data-nav="{{ $key }}" class="nav-pill {{ $active === $key ? 'is-active' : '' }}">{{ $label }}</a>
            @endforeach
        </div>
    </nav>
</header>

@include('partials.floating', ['hideChat' => $active === 'chatbot'])

<script>
    (function () {
        // Menu petugas di ikon profil
        const profilBtn = document.getElementById('profilBtn');
        const profilMenu = document.getElementById('profilMenu');
        if (profilBtn && profilMenu) {
            const tutup = () => { profilMenu.classList.add('hidden'); profilBtn.setAttribute('aria-expanded', 'false'); };
            profilBtn.addEventListener('click', e => {
                e.stopPropagation();
                const buka = profilMenu.classList.toggle('hidden') === false;
                profilBtn.setAttribute('aria-expanded', buka ? 'true' : 'false');
            });
            document.addEventListener('click', e => { if (!document.getElementById('profilWrap').contains(e.target)) tutup(); });
            document.addEventListener('keydown', e => { if (e.key === 'Escape') tutup(); });
        }

        // Menu HP: geser baris menu supaya menu aktif terlihat
        const pill = document.querySelector('.nav-pill.is-active');
        if (pill) pill.parentElement.scrollLeft = pill.offsetLeft - 16;
    })();
</script>
