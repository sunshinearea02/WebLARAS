{{--
    Tombol mengambang di pojok kanan bawah, ada di setiap halaman (disertakan lewat partials.navbar):
      - Telepon darurat : menu pilihan nomor yang bisa langsung ditelepon
      - Tanya LARAS     : jendela chat kecil ke /api/chatbot
    $hideChat = true menyembunyikan tombol chat (dipakai di halaman /tanya-laras).
--}}
@php
    $hideChat = $hideChat ?? false;
    $chatMode = auth()->check() && auth()->user()->isStaff() ? 'teknis' : 'warga';
    $K = config('laras.kontak');
    $chatCepat = ['Apakah lereng aman saat ini?', 'Ke mana saya harus mengungsi?', 'Apa isi tas siaga bencana?'];
@endphp

<style>
    .fab { width: 56px; height: 56px; border-radius: 9999px; display: inline-flex; align-items: center; justify-content: center;
           color: #fff; box-shadow: 0 8px 24px -4px rgba(29,42,98, .35); transition: transform .15s ease, background-color .15s ease; }
    .fab:hover { transform: translateY(-2px); }
    .fab:focus-visible { outline: 3px solid #bcd2e5; outline-offset: 2px; }
    /* tombol bergambar: gambar bulat memenuhi tombol; saat panel terbuka berganti tanda silang */
    .fab-img { position: relative; overflow: hidden; background: #0b6e72; }
    #fabCallBtn.fab-img { background: #dc1d4a; }
    .fab-img .fab-ikon { width: 100%; height: 100%; display: block; }
    .fab-img .fab-tutup { position: absolute; inset: 0; display: none; align-items: center; justify-content: center; color: #fff; }
    .fab-img[aria-expanded="true"] .fab-ikon { display: none; }
    .fab-img[aria-expanded="true"] .fab-tutup { display: flex; }
    .fab-panel { transform-origin: bottom right; transition: opacity .15s ease, transform .15s ease; }
    .fab-panel[data-open="false"] { opacity: 0; transform: translateY(8px) scale(.98); pointer-events: none; visibility: hidden; }
    .fab-panel[data-open="true"]  { opacity: 1; transform: none; visibility: visible; }
    #fabChatLog .bubble { white-space: pre-line; overflow-wrap: anywhere; }
    @keyframes fabDot { 0%, 80%, 100% { opacity: .25 } 40% { opacity: 1 } }
    #fabChatLog .typing span { animation: fabDot 1.2s infinite; }
    #fabChatLog .typing span:nth-child(2) { animation-delay: .2s; }
    #fabChatLog .typing span:nth-child(3) { animation-delay: .4s; }
</style>

<div id="larasFab" class="fixed z-[1100] right-4 bottom-4 sm:right-6 sm:bottom-6 flex flex-col items-end gap-3">

    <!-- PANEL TELEPON DARURAT (mengikuti kontak resmi BPBD Provinsi Jawa Timur) -->
    <div id="fabCallPanel" data-open="false" role="dialog" aria-label="Kontak darurat"
         class="fab-panel absolute bottom-0 right-[68px] sm:right-[72px] w-[min(320px,calc(100vw-96px))] bg-white border border-air-300 rounded-2xl shadow-float overflow-hidden">
        <div class="px-4 pt-3 pb-3.5 bg-rose-600 text-white">
            <div class="flex items-start justify-between gap-2">
                <p class="text-[12px] font-bold uppercase tracking-wide leading-snug">Keadaan darurat?<br>Hubungi layanan setempat</p>
                <button type="button" data-fab-close class="w-7 h-7 -mr-1 rounded-lg hover:bg-white/15 inline-flex items-center justify-center" aria-label="Tutup kontak darurat">
                    <span class="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
                </button>
            </div>
            <a href="{{ $K['darurat']['tel'] }}" class="mt-1 flex items-center gap-2.5 hover:opacity-90">
                <span class="material-symbols-outlined text-[30px]" aria-hidden="true">call</span>
                <span class="font-heading font-extrabold text-[2.4rem] leading-none">{{ $K['darurat']['nomor'] }}</span>
            </a>
            <p class="mt-1 text-[11px] text-rose-100">Ketersediaan layanan mengikuti kabupaten / kota.</p>
        </div>
        <div class="p-2.5 space-y-2 max-h-[55vh] overflow-y-auto">
            <div class="rounded-xl border border-air-300 p-2.5">
                <p class="text-[11.5px] font-bold text-deep-800">Pusdalops PB BPBD Jatim · WhatsApp</p>
                @foreach($K['pusdalops_wa'] as $i => $wa)
                    @if($i > 0)<p class="text-[10.5px] text-deep-400 my-0.5">atau</p>@endif
                    <a href="{{ $wa['wa'] }}" target="_blank" rel="noopener" class="mt-1 flex items-center gap-2 text-[13.5px] font-bold text-deep-900 hover:text-teal-700">
                        <span class="material-symbols-outlined text-[18px] text-rose-600" aria-hidden="true">chat</span>{{ $wa['nomor'] }}
                    </a>
                @endforeach
            </div>
            <div class="rounded-xl border border-air-300 p-2.5">
                <p class="text-[11.5px] font-bold text-deep-800">{{ $K['bpbd_kab']['nama'] }}</p>
                <a href="{{ $K['bpbd_kab']['pusdalops_tel'] }}" class="mt-1 flex items-center justify-between gap-2 text-[13px] hover:text-teal-700">
                    <span class="text-deep-500 text-[11.5px]">Pusdalops</span><span class="font-bold text-deep-900">{{ $K['bpbd_kab']['pusdalops'] }}</span>
                </a>
                <a href="{{ $K['bpbd_kab']['tel'] }}" class="mt-0.5 flex items-center justify-between gap-2 text-[13px] hover:text-teal-700">
                    <span class="text-deep-500 text-[11.5px]">Kantor</span><span class="font-bold text-deep-900">{{ $K['bpbd_kab']['telp'] }}</span>
                </a>
            </div>
            <div class="grid grid-cols-2 gap-2">
                <a href="{{ $K['darurat_umum']['tel'] }}" class="rounded-xl border border-air-300 hover:bg-air-100 p-2.5">
                    <span class="block text-[11px] text-deep-500">Darurat umum</span>
                    <span class="block text-[14px] font-bold text-deep-900">{{ $K['darurat_umum']['nomor'] }}</span>
                </a>
                <a href="{{ $K['kader']['tel'] }}" class="rounded-xl border border-air-300 hover:bg-air-100 p-2.5">
                    <span class="block text-[11px] text-deep-500">Kader / posko desa</span>
                    <span class="block text-[12.5px] font-bold text-deep-900 whitespace-nowrap">{{ $K['kader']['nomor'] }}</span>
                </a>
            </div>
        </div>
        <a href="{{ route('kontak.index') }}" class="flex items-center justify-between px-4 py-2.5 border-t border-air-200 bg-air-50 hover:bg-air-100 text-[12.5px] font-semibold text-teal-700">
            Alamat &amp; informasi kontak<span aria-hidden="true">→</span>
        </a>
    </div>

    @unless($hideChat)
    <!-- PANEL CHAT -->
    <div id="fabChatPanel" data-open="false" role="dialog" aria-label="Tanya LARAS"
         class="fab-panel fixed sm:absolute inset-x-3 bottom-[152px] sm:inset-x-auto sm:bottom-[136px] sm:right-0 sm:w-[380px] h-[min(540px,calc(100vh-180px))] bg-white border border-air-300 rounded-2xl shadow-float flex flex-col overflow-hidden">
        <div class="px-4 py-3 border-b border-air-200 flex items-center gap-3">
            <span class="w-9 h-9 rounded-xl bg-white border border-air-300 inline-flex items-center justify-center shrink-0 overflow-hidden">
                <img src="/images/logo_laras.png" alt="" class="w-7 h-7 object-contain">
            </span>
            <div class="min-w-0">
                <p class="font-semibold text-deep-900 leading-tight">Tanya LARAS</p>
                <p class="text-[11px] text-deep-500 truncate">Asisten siaga longsor dari data sensor &amp; BMKG</p>
            </div>
            <a href="{{ route('chatbot.index') }}" class="ml-auto w-8 h-8 rounded-lg hover:bg-air-100 text-deep-600 inline-flex items-center justify-center" title="Buka layar penuh" aria-label="Buka layar penuh">
                <span class="material-symbols-outlined text-[20px]" aria-hidden="true">open_in_full</span>
            </a>
            <button type="button" data-fab-close class="w-8 h-8 rounded-lg hover:bg-air-100 text-deep-600 inline-flex items-center justify-center" aria-label="Tutup chat">
                <span class="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
            </button>
        </div>
        <div id="fabChatLog" class="flex-1 overflow-y-auto px-3 py-4 space-y-3" aria-live="polite"></div>
        <div id="fabChatQuick" class="px-3 pb-2 flex flex-wrap gap-1.5">
            @foreach($chatCepat as $q)
                <button type="button" data-fab-q="{{ $q }}" class="px-2.5 py-1 rounded-full bg-air-100 border border-air-300 text-left text-[12px] font-semibold text-teal-700 hover:bg-air-200">{{ $q }}</button>
            @endforeach
        </div>
        <form id="fabChatForm" class="border-t border-air-200 p-2.5 flex gap-2">
            <label for="fabChatInput" class="sr-only">Tulis pertanyaan</label>
            <input id="fabChatInput" type="text" maxlength="500" autocomplete="off" placeholder="Tulis pertanyaan…"
                   class="flex-1 min-w-0 text-[14px] bg-air-50 border border-air-300 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-teal-500">
            <button id="fabChatSend" type="submit" class="shrink-0 w-11 rounded-xl bg-teal-500 hover:bg-teal-600 text-white inline-flex items-center justify-center disabled:opacity-60" aria-label="Kirim">
                <span class="material-symbols-outlined text-[20px]" aria-hidden="true">send</span>
            </button>
        </form>
    </div>
    @endunless

    <!-- TOMBOL -->
    <button type="button" id="fabCallBtn" class="fab fab-img" aria-controls="fabCallPanel" aria-expanded="false" aria-label="Kontak darurat" title="Kontak darurat">
        <img src="/images/icons/telepon.png" alt="" class="fab-ikon">
        <span class="fab-tutup material-symbols-outlined text-[26px]" aria-hidden="true">close</span>
    </button>
    @unless($hideChat)
    <button type="button" id="fabChatBtn" class="fab fab-img" aria-controls="fabChatPanel" aria-expanded="false" aria-label="Tanya LARAS" title="Tanya LARAS">
        <img src="/images/icons/chat.png" alt="" class="fab-ikon">
        <span class="fab-tutup material-symbols-outlined text-[26px]" aria-hidden="true">close</span>
    </button>
    @endunless
</div>

<script>
(function () {
    const panels = {
        call: [document.getElementById('fabCallPanel'), document.getElementById('fabCallBtn')],
        chat: [document.getElementById('fabChatPanel'), document.getElementById('fabChatBtn')],
    };
    function setOpen(key, open) {
        const [panel, btn] = panels[key];
        if (!panel || !btn) return;
        panel.dataset.open = open ? 'true' : 'false';
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open && key === 'chat') setTimeout(() => document.getElementById('fabChatInput')?.focus(), 50);
    }
    function toggle(key) {
        const panel = panels[key][0];
        if (!panel) return;
        const open = panel.dataset.open !== 'true';
        Object.keys(panels).forEach(k => setOpen(k, k === key && open));
    }
    panels.call[1]?.addEventListener('click', () => toggle('call'));
    panels.chat[1]?.addEventListener('click', () => toggle('chat'));
    document.querySelectorAll('#larasFab [data-fab-close]').forEach(b => b.addEventListener('click', () => { setOpen('call', false); setOpen('chat', false); }));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { setOpen('call', false); setOpen('chat', false); } });
    document.addEventListener('click', e => {
        if (!document.getElementById('larasFab').contains(e.target)) setOpen('call', false);
    });

    // ---------------- chat ----------------
    const log = document.getElementById('fabChatLog');
    if (!log) return;
    const input = document.getElementById('fabChatInput');
    const sendBtn = document.getElementById('fabChatSend');
    const quick = document.getElementById('fabChatQuick');
    const MODE = @json($chatMode);
    const TOKEN = @json(csrf_token());
    const SAPA = 'Halo, saya LARAS. Tanyakan kondisi lereng, cuaca, posko evakuasi, atau persiapan menghadapi longsor.';
    const KEY = 'larasFabChat';
    let msgs = [];
    let busy = false;
    try { msgs = JSON.parse(sessionStorage.getItem(KEY) || '[]'); } catch (e) { msgs = []; }

    function save() { try { sessionStorage.setItem(KEY, JSON.stringify(msgs.slice(-20))); } catch (e) {} }
    function bubble(role, text, id) {
        const row = document.createElement('div');
        row.className = 'flex ' + (role === 'user' ? 'justify-end' : '');
        if (id) row.id = id;
        const b = document.createElement('div');
        b.className = 'bubble max-w-[85%] rounded-2xl px-3.5 py-2 text-[13px] leading-relaxed ' +
            (role === 'user' ? 'bg-teal-500 text-white rounded-br-md' : 'bg-air-100 text-deep-900 rounded-tl-md');
        if (text === null) b.innerHTML = '<span class="typing inline-flex gap-1"><span>●</span><span>●</span><span>●</span></span><span class="sr-only">LARAS sedang menyiapkan jawaban</span>';
        else b.innerText = text;
        row.appendChild(b);
        log.appendChild(row);
        log.scrollTop = log.scrollHeight;
    }
    function render() {
        log.innerHTML = '';
        bubble('ai', SAPA);
        msgs.forEach(m => bubble(m.role, m.text));
        quick.classList.toggle('hidden', msgs.length > 0);
    }
    async function send(text) {
        const msg = (text ?? input.value).trim();
        if (!msg || busy) return;
        input.value = '';
        busy = true; sendBtn.disabled = true;
        quick.classList.add('hidden');
        bubble('user', msg);
        bubble('ai', null, 'fabTyping');
        let reply, ok = false;
        try {
            const r = await fetch('/api/chatbot', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'X-CSRF-TOKEN': TOKEN },
                body: JSON.stringify({ message: msg, mode: MODE, history: msgs.slice(-8) }),
            });
            const d = await r.json().catch(() => ({}));
            if (r.status === 429) throw new Error('Terlalu banyak pertanyaan dalam waktu singkat. Tunggu sebentar lalu coba lagi.');
            if (r.status === 422) throw new Error('Pertanyaan terlalu panjang. Coba persingkat (maksimal 500 karakter).');
            if (!r.ok) throw new Error();
            reply = d.reply || 'Maaf, LARAS belum bisa menjawab saat ini.';
            ok = true;
        } catch (e) {
            reply = e.message || 'LARAS sedang tidak bisa dihubungi. Untuk keadaan darurat, tekan tombol telepon merah.';
        }
        document.getElementById('fabTyping')?.remove();
        bubble('ai', reply);
        if (ok) { msgs.push({ role: 'user', text: msg }, { role: 'ai', text: reply }); save(); }
        busy = false; sendBtn.disabled = false;
        input.focus();
    }
    document.getElementById('fabChatForm').addEventListener('submit', e => { e.preventDefault(); send(); });
    quick.querySelectorAll('[data-fab-q]').forEach(b => b.addEventListener('click', () => send(b.dataset.fabQ)));
    render();
})();
</script>
