/**
 * Prakiraan cuaca BMKG (api.bmkg.go.id/publik/prakiraan-cuaca), pindahan dari DashboardController::fetchBmkgPacet.
 * Kode wilayah (adm4): Desa Kemiri, Kec. Pacet, Kab. Mojokerto; cadangan Desa Pacet.
 */
const ADM4 = ['35.16.03.2001', '35.16.03.2005'];
export const LOKASI_DEFAULT = 'Kemiri, Pacet, Mojokerto';

/** Slot prakiraan 3 jam yang paling dekat dengan jam sekarang (WIB). */
function slotTerdekat(hari = []) {
  const slots = hari.flatMap((h) => (Array.isArray(h) ? h : []));
  const now = Date.now();
  let pilihan = null;
  let selisih = Infinity;
  for (const s of slots) {
    const t = new Date(String(s.local_datetime || '').replace(' ', 'T') + '+07:00').getTime();
    if (!Number.isNaN(t) && Math.abs(t - now) < selisih) [pilihan, selisih] = [s, Math.abs(t - now)];
  }
  return pilihan ?? slots[0] ?? null;
}

export async function cuacaBmkg() {
  for (const adm4 of ADM4) {
    try {
      const res = await fetch(`https://api.bmkg.go.id/publik/prakiraan-cuaca?adm4=${adm4}`, {
        signal: AbortSignal.timeout(8000),
        next: { revalidate: 600 }, // simpan 10 menit, tidak perlu minta ke BMKG tiap kunjungan
      });
      if (!res.ok) continue;
      const json = await res.json();
      const wilayah = json?.data?.[0];
      const c = slotTerdekat(wilayah?.cuaca ?? []);
      if (!c) continue;
      const l = wilayah?.lokasi ?? {};
      return {
        condition: c.weather_desc ?? 'N/A',
        rainfall: c.tp ?? 0, // mm per slot prakiraan 3 jam
        temp: c.t ?? null,
        humidity: c.hu ?? null,
        location: [l.desa, l.kecamatan, l.kotkab].filter(Boolean).join(', ') || LOKASI_DEFAULT,
        time: c.local_datetime ?? null,
      };
    } catch {
      // coba kode wilayah berikutnya
    }
  }
  return { condition: 'Tidak tersedia', rainfall: 0, temp: null, humidity: null, location: LOKASI_DEFAULT };
}
