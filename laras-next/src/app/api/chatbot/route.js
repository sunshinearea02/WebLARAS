/**
 * POST /api/chatbot  { message, mode?, history? }  -> { reply, source: 'ai' | 'lokal' }
 * Sama dengan ChatbotController@chat Laravel. Maksimal 20 pertanyaan per menit per IP (Laravel: throttle:20,1).
 * Kunci Gemini dibaca dari env GEMINI_API_KEY di server, tidak pernah dikirim ke browser.
 */
import { sesiSaatIni } from '@/lib/sesi';
import { bangunKonteks, instruksiSistem, tanyaGemini, jawabanLokal } from '@/lib/chatbot';

const BATAS = 20, JENDELA_MS = 60_000;
const percobaan = new Map();

export async function POST(req) {
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'lokal';
  const kini = Date.now();
  const list = (percobaan.get(ip) || []).filter((t) => kini - t < JENDELA_MS);
  list.push(kini);
  percobaan.set(ip, list);
  if (list.length > BATAS) return Response.json({ message: 'Terlalu banyak pertanyaan.' }, { status: 429 });

  const body = await req.json().catch(() => null);
  const message = typeof body?.message === 'string' ? body.message.trim() : '';
  const history = Array.isArray(body?.history) ? body.history : [];
  const historyOk = history.length <= 10 && history.every((h) => ['user', 'ai'].includes(h?.role) && typeof h?.text === 'string' && h.text.length <= 2000);
  if (!message || message.length > 500 || !historyOk || (body?.mode && !['warga', 'teknis'].includes(body.mode))) {
    return Response.json({ message: 'Pertanyaan tidak valid.' }, { status: 422 });
  }
  const mode = body.mode || ((await sesiSaatIni()) ? 'teknis' : 'warga');

  const ctx = await bangunKonteks();
  const kunci = process.env.GEMINI_API_KEY;
  if (kunci) {
    const reply = await tanyaGemini(kunci, instruksiSistem(ctx, mode), history, message);
    if (reply) return Response.json({ reply, source: 'ai' });
  }
  return Response.json({ reply: jawabanLokal(message, ctx, mode), source: 'lokal' });
}
