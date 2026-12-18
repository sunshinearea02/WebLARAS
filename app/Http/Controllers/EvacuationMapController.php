<?php

namespace App\Http\Controllers;

use App\Models\EvacuationCheckin;
use App\Models\SensorLog;
use App\Models\SensorNode;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use App\Models\Posko;

class EvacuationMapController extends Controller
{
    /** Posko evakuasi desa yang dipantau (config/laras.php). */
  
public function getDaftarPosko(): array
{
    $poskoDatabase = Posko::where('aktif', true)
        ->orderBy('nama')
        ->get()
        ->map(function ($p) {
            return [
                'id' => $p->id,
                'nama' => $p->nama,
                'lat' => (float) $p->latitude,
                'lng' => (float) $p->longitude,
                'lokasi' => $p->alamat ?? '-',
                'jenis' => $p->jenis,
                'keterangan' => $p->keterangan,
            ];
        })
        ->all();

    // Pertahankan posko bawaan dari konfigurasi jika masih diperlukan (jenis bawaan: evakuasi).
    $poskoConfig = collect(config('laras.posko', []))->map(fn ($p) => $p + ['jenis' => 'evakuasi'])->all();

    // Jumlah warga yang sudah check-in di tiap posko (untuk pop-up detail posko)
    try {
        $warga = EvacuationCheckin::query()->selectRaw('posko_id, COUNT(*) AS n')->groupBy('posko_id')->pluck('n', 'posko_id');
    } catch (\Throwable $e) {
        $warga = collect();
    }

    return collect($poskoConfig)
        ->keyBy(function ($p) {
            return ($p['nama'] ?? '') . '|'
                . ($p['lat'] ?? '') . '|'
                . ($p['lng'] ?? '');
        })
        ->merge(
            collect($poskoDatabase)->keyBy(function ($p) {
                return ($p['nama'] ?? '') . '|'
                    . ($p['lat'] ?? '') . '|'
                    . ($p['lng'] ?? '');
            })
        )
        ->values()
        ->map(function ($p) use ($warga) {
            $p['jenis'] = array_key_exists($p['jenis'] ?? '', config('laras.jenis_posko', [])) ? $p['jenis'] : 'evakuasi';
            $p['warga'] = (int) ($warga[(string) ($p['id'] ?? '')] ?? 0);
            return $p;
        })
        ->all();
}


    public function index(Request $request)
    {
        $desa  = (string) config('laras.desa');
        // Semua node di wilayah kecamatan (lintas desa) ditampilkan di peta
        $nodes = $this->nodesForMap();

        $daftarPosko = $this->getDaftarPosko();

        $ringkasan = ['BAHAYA' => 0, 'WASPADA' => 0, 'AMAN' => 0, 'LAINNYA' => 0];
        foreach ($nodes as $n) {
            $ringkasan[isset($ringkasan[$n->status]) ? $n->status : 'LAINNYA']++;
        }

        $wilayah = [
            'desa'      => $desa,
            'daftarDesa'=> collect($nodes)->where('status', '!=', 'UNKNOWN')->pluck('desa')->filter()->unique()->sort()->values()->all(),
            'kecamatan' => config('laras.kecamatan'),
            'kabupaten' => config('laras.kabupaten'),
            'center'    => config('laras.center'),
            'zoom'      => config('laras.zoom'),
            'stasiun'   => config('laras.stasiun'),
        ];

        // Menentukan hak akses kelola (ubah sesuai kebutuhan otorisasi aplikasi Anda)
        $canManage = auth()->check();

        // Laporan hambatan jalan (warga & petugas); kader/admin bisa memverifikasi & menghapus
        $laporanJalan = \App\Models\HazardReport::untukPeta();
        $canVerify    = \Illuminate\Support\Facades\Gate::allows('kelola-data');

        return view('peta-evakuasi', compact('nodes', 'daftarPosko', 'ringkasan', 'wilayah', 'canManage', 'laporanJalan', 'canVerify'));
    }

    /** Halaman Check-in Warga: rekap warga di tiap posko (publik); form & hapus hanya admin/kader. */
    public function checkinPage()
    {
        $daftarPosko = $this->getDaftarPosko();

        try {
            $checkins = EvacuationCheckin::latest()->get();
        } catch (\Exception $e) {
            $checkins = collect();   // tabel belum ada: halaman tetap tampil
        }

        return view('checkin', compact('daftarPosko', 'checkins'));
    }

    /**
     * Node sensor dari database + data terakhir tiap node (status risiko, waktu & nilai sensor).
     */
    public function nodesForMap(): array
    {
        try {
            $nodes = SensorNode::orderBy('node_code')->get();

            // Baris sensor_data terbaru per node (satu query)
            // relasi prediction ikut dimuat: forecast_status bisa tersimpan di ai_predictions
            $latest = SensorLog::query()
                ->whereIn('id', SensorLog::without('prediction')->selectRaw('MAX(id)')->groupBy('node_id')->toBase())
                ->get()
                ->keyBy('node_id');
            $hujan = SensorLog::hujanSatuJam($latest);   // mm/jam, bukan hujan per paket
        } catch (\Throwable $e) {
            return [];
        }

        return $nodes->map(function (SensorNode $n) use ($latest, $hujan) {
            $last = $latest->get($n->id);
            $tilt = ($last && ($last->pitch !== null || $last->roll !== null))
                ? round(max(abs((float) $last->pitch), abs((float) $last->roll)), 1) : null;

            return (object) [
                'id'            => $n->id,
                'node_code'     => $n->node_code,
                'node_name'     => $n->node_name,
                'desa'          => $n->desa,
                'notes'         => $n->notes,
                'lat'           => $n->latitude,
                'lng'           => $n->longitude,
                // UNKNOWN = node belum pernah kirim data; PENDING = data ada tapi belum dianalisis AI
                'status'      => $status = ! $last ? 'UNKNOWN'
                    : (in_array(strtoupper((string) $last->status), ['', 'UNKNOWN'], true) ? 'PENDING' : strtoupper($last->status)),
                'status_label'=> match ($status) {
                    'UNKNOWN' => 'BELUM ADA DATA',
                    'PENDING' => 'MENUNGGU ANALISIS',
                    default   => $status,
                },
                'last_at'     => $last?->timestamp ? \Illuminate\Support\Carbon::parse($last->timestamp)->locale('id')->diffForHumans() : null,
                // umur data terakhir (menit): node > 15 menit tanpa data dianggap tidak mengirim
                'age_min'     => $last?->timestamp ? (int) round(\Illuminate\Support\Carbon::parse($last->timestamp)->diffInSeconds(now(), false) / 60) : null,
                // accessor SensorLog: membaca kelembapan_dangkal/_dalam (nama kolom baru) maupun nama lama
                'moisture'      => $last?->moisture_percent !== null ? round($last->moisture_percent, 1) : null,
                'moisture_deep' => $last?->moisture_percent_deep !== null ? round($last->moisture_percent_deep, 1) : null,
                // curah hujan 1 jam terakhir (mm/jam); rainfall_mm saja hanya hujan sejak paket sebelumnya (~12 dtk)
                'rain'          => $hujan[$n->id] ?? null,
                'tilt'          => $tilt,
                // prediksi status 1 jam ke depan dari data terakhir (null bila belum ada)
                'forecast'      => in_array($fc = strtoupper((string) $last?->forecast_status), ['AMAN', 'WASPADA', 'BAHAYA'], true) ? $fc : null,
            ];
        })->all();
    }

    public function storeCheckin(Request $request)
    {
        // Hanya Admin / Kader (dijaga middleware role:admin,kader di routes/web.php)
        $daftarPosko = collect($this->getDaftarPosko())->keyBy('id');

        $validated = $request->validate([
            'posko_id'     => ['required', 'string', Rule::in($daftarPosko->keys()->all())],
            'nama_lengkap' => 'required|string|max:255',
            'asal'         => 'required|string|max:255',
            'usia'         => 'required|integer|min:0|max:120',
            'kondisi'      => 'required|in:Sehat,Luka Ringan,Luka Berat,Lansia / Rentan',
        ]);

        // Lokasi posko diambil dari server, bukan dari input browser
        $validated['lokasi_posko'] = $daftarPosko[$validated['posko_id']]['lokasi'];

        $checkin = EvacuationCheckin::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Data warga berhasil di-checkin di ' . $checkin->posko_id,
            'data'    => $checkin
        ]);
    }

    public function destroyCheckin($id)
    {
        // Hanya Admin / Kader (dijaga middleware role:admin,kader di routes/web.php)
        EvacuationCheckin::findOrFail($id)->delete();

        return response()->json([
            'success' => true,
            'message' => 'Data check-in berhasil dihapus.',
        ]);
    }

    public function getCheckins(Request $request)
    {
        try {
            $query = EvacuationCheckin::query();

            if ($request->has('posko_id') && $request->posko_id != 'SEMUA') {
                $query->where('posko_id', $request->posko_id);
            }

            return response()->json($query->latest()->get());
        } catch (\Exception $e) {
            return response()->json([]);
        }
    }
}