<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>Tanya LARAS — LARAS Control Center</title>
    <script src="https://cdn.tailwindcss.com"></script>
    @include('partials.theme')
    <style>
        #chatLog { scroll-behavior: smooth; }
        .bubble { white-space: pre-line; overflow-wrap: anywhere; }
        @keyframes dot { 0%, 80%, 100% { opacity: .25 } 40% { opacity: 1 } }
        .typing span { animation: dot 1.2s infinite; }
        .typing span:nth-child(2) { animation-delay: .2s; }
        .typing span:nth-child(3) { animation-delay: .4s; }
    </style>
</head>
@php
    $isStaff = auth()->check() && auth()->user()->isStaff();
    $pertanyaan = [
        ['shield', 'Apakah lereng aman saat ini?'],
        ['directions_run', 'Ke mana saya harus mengungsi jika terjadi bahaya?'],
        ['warning', 'Apa saja tanda-tanda akan terjadi longsor?'],
        ['backpack', 'Apa yang harus disiapkan di tas siaga bencana?'],
        ['rainy', 'Bagaimana cuaca di Pacet hari ini?'],
    ];
@endphp
<body class="bg-air-50 text-deep-900 min-h-screen flex flex-col">

    @include('partials.navbar', ['active' => 'chatbot'])

    <main class="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-6">
        <div class="mb-4">
            <h1 class="text-[1.35rem] font-bold text-deep-900">Tanya LARAS</h1>
            <p class="text-[13.5px] text-deep-600 mt-0.5 max-w-2xl">
                Tanyakan kondisi lereng, cuaca, posko evakuasi, atau persiapan menghadapi longsor.
                Jawaban disusun dari data sensor dan cuaca BMKG terkini.
            </p>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-4 items-start">

            <!-- PERCAKAPAN -->
            <section class="bg-white rounded-2xl border border-air-300 shadow-card flex flex-col h-[70vh] min-h-[480px]" aria-label="Percakapan dengan LARAS">
                <div class="px-4 py-3 border-b border-air-200 flex items-center gap-3">
                    <span class="w-9 h-9 rounded-xl bg-white border border-air-300 flex items-center justify-center shrink-0 overflow-hidden">
                        <img src="/images/logo_laras.png" alt="" class="w-7 h-7 object-contain">
                    </span>
                    <div class="min-w-0">
                        <p class="text-[14px] font-semibold text-deep-900 leading-tight">LARAS</p>
                        <p class="text-[11.5px] text-deep-500">{{ $isStaff ? 'Mode petugas: jawaban memuat data teknis' : 'Menjawab dengan bahasa sederhana' }}</p>
                    </div>
                    <button type="button" onclick="resetChat()" class="ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[12px] font-semibold text-deep-600 hover:bg-air-100">
                        <span class="material-symbols-outlined text-[17px]" aria-hidden="true">restart_alt</span><span class="hidden sm:inline">Percakapan baru</span>
                    </button>
                </div>

                <div id="chatLog" class="flex-1 overflow-y-auto px-4 py-4 space-y-3" aria-live="polite"></div>

                <div id="quickWrap" class="px-4 pb-3 flex flex-wrap gap-1.5">
                    @foreach($pertanyaan as [$ikon, $teks])
                        <button type="button" data-q="{{ $teks }}" onclick="askQuick(this.dataset.q)"
                                class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-air-100 border border-air-300 text-left text-[12px] font-semibold text-teal-700 hover:bg-air-200 transition">
                            <span class="material-symbols-outlined text-[15px]" aria-hidden="true">{{ $ikon }}</span>{{ $teks }}
                        </button>
                    @endforeach
                </div>

                <form id="chatForm" class="border-t border-air-200 p-3 flex gap-2" onsubmit="event.preventDefault(); sendChat();">
                    <label for="chatInput" class="sr-only">Tulis pertanyaan</label>
                    <input id="chatInput" type="text" maxlength="500" autocomplete="off" placeholder="Tulis pertanyaan Anda…"
                           class="flex-1 min-w-0 text-[13.5px] bg-air-50 border border-air-300 rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-teal-500 text-deep-900">
                    <button id="chatSend" type="submit" aria-label="Kirim pertanyaan"
                            class="shrink-0 inline-flex items-center gap-1.5 px-4 rounded-xl bg-teal-500 hover:bg-teal-600 text-white text-[13px] font-semibold disabled:opacity-60 transition">
                        <span class="material-symbols-outlined text-[18px]" aria-hidden="true">send</span><span class="hidden sm:inline">Kirim</span>
                    </button>
                </form>
            </section>

            <!-- SAMPING -->
            <aside class="space-y-4">
                <div class="bg-white rounded-2xl border border-air-300 shadow-card p-4">
                    <p class="text-[13.5px] font-semibold text-deep-900">Yang bisa ditanyakan</p>
                    <ul class="mt-2 space-y-2 text-[12.5px] text-deep-600">
                        <li class="flex gap-2"><span class="material-symbols-outlined text-[18px] text-teal-600" aria-hidden="true">landscape</span>Kondisi lereng dan status tiap node</li>
                        <li class="flex gap-2"><span class="material-symbols-outlined text-[18px] text-teal-600" aria-hidden="true">rainy</span>Cuaca dan hujan di sekitar Pacet</li>
                        <li class="flex gap-2"><span class="material-symbols-outlined text-[18px] text-teal-600" aria-hidden="true">home_pin</span>Posko evakuasi terdekat</li>
                        <li class="flex gap-2"><span class="material-symbols-outlined text-[18px] text-teal-600" aria-hidden="true">checklist</span>Persiapan dan tanda-tanda longsor</li>
                    </ul>
                </div>

                <div class="bg-white rounded-2xl border border-air-300 shadow-card p-4">
                    <p class="text-[13.5px] font-semibold text-deep-900 flex items-center gap-1.5"><span class="material-symbols-outlined text-[18px] text-rose-600" aria-hidden="true">emergency</span>Keadaan darurat?</p>
                    <p class="text-[12px] text-deep-500 mt-0.5">Jangan menunggu jawaban chatbot. Hubungi langsung:</p>
                    <a href="tel:117" class="mt-2.5 flex items-center justify-between gap-3 p-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white transition">
                        <span><span class="block font-heading text-[20px] font-extrabold leading-none">117</span><span class="block text-[11px] text-white/85 mt-0.5">Darurat bencana</span></span>
                        <span class="material-symbols-outlined text-[22px]" aria-hidden="true">call</span>
                    </a>
                    <div class="mt-2.5 flex flex-col gap-1.5 text-[12.5px] font-semibold">
                        <a href="{{ route('kontak.index') }}" class="inline-flex items-center gap-1 text-teal-700 hover:underline">Kontak BPBD &amp; Pusdalops <span class="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span></a>
                        <a href="{{ route('peta-evakuasi.index') }}" class="inline-flex items-center gap-1 text-teal-700 hover:underline">Lihat posko &amp; rute evakuasi <span class="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span></a>
                    </div>
                </div>

                <p class="text-[11.5px] text-deep-500 leading-relaxed px-1">
                    LARAS adalah alat bantu. Keputusan mengungsi tetap mengikuti arahan kader desa dan BPBD.
                </p>
            </aside>
        </div>
    </main>

<script>
const MODE = @json($isStaff ? 'teknis' : 'warga');
const SAPA = 'Halo, saya LARAS. Saya bisa menjelaskan kondisi lereng saat ini, cuaca, posko evakuasi terdekat, dan apa yang perlu disiapkan. Silakan bertanya.';
const log = document.getElementById('chatLog');
const input = document.getElementById('chatInput');
const sendBtn = document.getElementById('chatSend');
let chatHistory = [];
let busy = false;

function bubble(role, text, extraId) {
    const row = document.createElement('div');
    row.className = 'flex gap-2.5 ' + (role === 'user' ? 'justify-end' : '');
    if (extraId) row.id = extraId;
    if (role !== 'user') {
        const av = document.createElement('span');
        av.className = 'w-7 h-7 rounded-lg bg-white border border-air-300 flex items-center justify-center shrink-0 overflow-hidden';
        av.innerHTML = '<img src="/images/logo_laras.png" alt="" class="w-5 h-5 object-contain">';
        row.appendChild(av);
    }
    const b = document.createElement('div');
    b.className = 'bubble max-w-[85%] sm:max-w-[75%] rounded-2xl px-3.5 py-2 text-[13.5px] leading-relaxed ' +
        (role === 'user' ? 'bg-teal-500 text-white rounded-br-md' : 'bg-air-100 text-deep-900 rounded-tl-md');
    if (text === null) {
        b.innerHTML = '<span class="typing inline-flex gap-1"><span>●</span><span>●</span><span>●</span></span><span class="sr-only">LARAS sedang menyiapkan jawaban</span>';
    } else {
        b.innerText = text;
    }
    row.appendChild(b);
    log.appendChild(row);
    log.scrollTop = log.scrollHeight;
}

function resetChat() {
    log.innerHTML = '';
    chatHistory = [];
    bubble('ai', SAPA);
    document.getElementById('quickWrap').classList.remove('hidden');
    input.focus();
}

function askQuick(q) {
    input.value = q;
    sendChat();
}

async function sendChat() {
    const msg = input.value.trim();
    if (!msg || busy) return;
    input.value = '';
    busy = true; sendBtn.disabled = true;
    document.getElementById('quickWrap').classList.add('hidden');
    bubble('user', msg);
    bubble('ai', null, 'typing');

    let reply;
    try {
        const r = await fetch('/api/chatbot', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json', 'Accept': 'application/json',
                'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').content,
            },
            body: JSON.stringify({ message: msg, mode: MODE, history: chatHistory.slice(-8) }),
        });
        const d = await r.json().catch(() => ({}));
        if (r.status === 429) throw new Error('Terlalu banyak pertanyaan dalam waktu singkat. Tunggu sebentar lalu coba lagi.');
        if (r.status === 422) throw new Error('Pertanyaan terlalu panjang. Coba persingkat (maksimal 500 karakter).');
        if (!r.ok) throw new Error();
        reply = d.reply || 'Maaf, LARAS belum bisa menjawab saat ini.';
        chatHistory.push({ role: 'user', text: msg }, { role: 'ai', text: reply });
        while (chatHistory.length > 10) chatHistory.shift();
    } catch (e) {
        reply = e.message || 'LARAS sedang tidak bisa dihubungi. Untuk keadaan darurat, hubungi 117.';
    }
    document.getElementById('typing')?.remove();
    bubble('ai', reply);
    busy = false; sendBtn.disabled = false;
    input.focus();
}

resetChat();
const awal = new URLSearchParams(location.search).get('q');
if (awal) askQuick(awal.slice(0, 500));
</script>
</body>
</html>
