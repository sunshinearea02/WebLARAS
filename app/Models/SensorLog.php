<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

/**
 * Tabel sensor_data (telemetri ESP32).
 *
 * Kolom hasil AI (vibration, rf_confidence, lstm_confidence, forecast_confidence)
 * TIDAK ada di sensor_data, tetapi di tabel ai_predictions. Supaya kode
 * dashboard/chatbot yang lama tetap jalan, nilai itu diambil dari
 * relasi `prediction` lewat accessor di bawah dan ikut tampil di JSON.
 * AI baru tidak mengisi ai_predictions: vibration lalu dihitung dari akselerometer,
 * dan curah hujan per jam dari hujanSatuJam() (diisi controller sebagai rain_1h_mm).
 */
class SensorLog extends Model
{
    protected $table = 'sensor_data';

    public $timestamps = false;

    protected $fillable = [
        'node_id',
        'timestamp',
        'moisture',
        'moisture_percent',
        'moisture_percent_deep',
        'moisture_raw_dangkal',
        'moisture_raw_dalam',
        'kelembapan_dangkal',
        'kelembapan_dalam',
        'rainfall_mm',
        'ax', 'ay', 'az',
        'gx', 'gy', 'gz',
        'pitch',
        'roll',
        'sensor_log_id',
        'rain_tips_total',
        'status',
        'forecast_status',
        'battery_percent',
        'battery_voltage',
    ];

    /** Selalu ambil prediksi AI sekaligus (1 query tambahan, bukan N+1). */
    protected $with = ['prediction'];

    protected $hidden = ['prediction'];

    protected $appends = ['vibration', 'rf_confidence', 'lstm_confidence', 'forecast_confidence', 'moisture_percent', 'moisture_percent_deep'];

    public function prediction(): HasOne
    {
        return $this->hasOne(AiPrediction::class, 'sensor_data_id');
    }

    public function node(): BelongsTo
    {
        return $this->belongsTo(SensorNode::class, 'node_id');
    }

    /** mm hujan per jungkitan rain gauge (sama dengan MM_PER_TIP di firmware dan AI). */
    public const MM_PER_TIP = 0.4;

    /** 1 g dalam satuan mentah MPU6050 pada rentang +-2 g. */
    private const LSB_PER_G = 16384;

    /**
     * Getaran (g). Dari ai_predictions (AI lama) kalau ada. AI baru tidak mengisi tabel itu,
     * jadi cadangannya "guncangan sesaat": selisih besar percepatan terhadap 1 g pada bacaan ini,
     * |sqrt(ax^2 + ay^2 + az^2) - 1 g|. Node diam = mendekati 0.
     * Catatan: node mengirim 1 bacaan tiap ~12 detik, jadi ini bukan pengukuran getaran frekuensi tinggi.
     */
    public function getVibrationAttribute(): ?float
    {
        $ai = $this->prediction?->vibration ?? $this->prediction?->vibration_g;
        if ($ai !== null) {
            return (float) $ai;
        }

        $a = array_map(fn ($k) => $this->attributes[$k] ?? null, ['ax', 'ay', 'az']);
        if (in_array(null, $a, true)) {
            return null;
        }

        $besar = sqrt(array_sum(array_map(fn ($v) => (float) $v ** 2, $a)));
        if ($besar == 0.0) {
            return null;
        }
        // Firmware baru: LSB mentah (1 g = 16384). Data lama bisa dalam m/s2 (~9,8) atau g (~1).
        $g = match (true) {
            $besar > 100 => $besar / self::LSB_PER_G,
            $besar > 3   => $besar / 9.80665,
            default      => $besar,
        };

        return round(abs($g - 1), 3);
    }

    /**
     * Curah hujan 1 jam terakhir (mm) per node, dihitung mundur 60 menit dari bacaan terakhir tiap node.
     * Utamakan counter rain_tips_total (tetap benar walau ada paket yang hilang; counter turun = ESP restart),
     * cadangannya jumlah rainfall_mm. Kolom rainfall_mm sendiri hanya hujan sejak paket sebelumnya (~12 detik).
     *
     * @param  iterable<SensorLog>  $terakhir  baris terakhir tiap node
     * @return array<int, float|null>  node_id => mm (null kalau node tidak punya data hujan)
     */
    public static function hujanSatuJam(iterable $terakhir): array
    {
        $hasil = [];
        foreach ($terakhir as $row) {
            if (! $row || $row->node_id === null || ! $row->timestamp) {
                continue;
            }
            $sampai = \Illuminate\Support\Carbon::parse($row->timestamp);
            $data = static::without('prediction')
                ->where('node_id', $row->node_id)
                ->where('timestamp', '>', $sampai->copy()->subMinutes(60))
                ->where('timestamp', '<=', $sampai)
                ->orderBy('timestamp')->orderBy('id')
                ->get(['rain_tips_total', 'rainfall_mm']);

            $tips = $data->pluck('rain_tips_total')->filter(fn ($v) => $v !== null)->map(fn ($v) => (float) $v)->values();
            if ($tips->count() >= 2) {
                $jungkit = 0.0;
                for ($i = 1; $i < $tips->count(); $i++) {
                    $selisih = $tips[$i] - $tips[$i - 1];
                    $jungkit += $selisih >= 0 ? $selisih : $tips[$i];   // counter turun = ESP restart dari 0
                }
                $hasil[$row->node_id] = round($jungkit * self::MM_PER_TIP, 1);
                continue;
            }

            $mm = $data->pluck('rainfall_mm')->filter(fn ($v) => $v !== null);
            $hasil[$row->node_id] = $mm->isEmpty() ? null : round((float) $mm->sum(), 1);
        }

        return $hasil;
    }

    public function getRfConfidenceAttribute(): ?float
    {
        return $this->prediction?->rf_confidence;
    }

    public function getLstmConfidenceAttribute(): ?float
    {
        return $this->prediction?->lstm_confidence;
    }

    public function getForecastConfidenceAttribute(): ?float
    {
        return $this->prediction?->forecast_confidence;
    }

    /**
     * Kolom kelembapan di sensor_data berganti nama:
     * moisture_percent -> kelembapan_dangkal, moisture_percent_deep -> kelembapan_dalam.
     * Accessor ini membuat kode lama tetap jalan dengan nama kolom lama maupun baru.
     */
    public function getMoisturePercentAttribute($value): ?float
    {
        $v = $value ?? ($this->attributes['kelembapan_dangkal'] ?? null);
        return $v === null ? null : (float) $v;
    }

    public function getMoisturePercentDeepAttribute($value): ?float
    {
        $v = $value ?? ($this->attributes['kelembapan_dalam'] ?? null);
        return $v === null ? null : (float) $v;
    }

    /** forecast_status dari sensor_data, kalau kosong ambil dari ai_predictions. */
    public function getForecastStatusAttribute($value): ?string
    {
        return $value ?? $this->prediction?->forecast_status;
    }
}
