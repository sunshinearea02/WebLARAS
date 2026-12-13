from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Optional

STATUS_ORDER = {"AMAN": 0, "WASPADA": 1, "BAHAYA": 2}
STATUS_NAMES = {v: k for k, v in STATUS_ORDER.items()}

COLD_START_DAYS = 30


def static_score_to_level(static_score: float) -> str:
    """Skor statis 0..1 -> level kualitatif AMAN/WASPADA/BAHAYA.

    Ambang 0.33/0.66 dipilih sebagai pembagian tersier sederhana; sesuaikan
    jika ada kalibrasi lapangan lebih lanjut.
    """
    if static_score >= 0.66:
        return "BAHAYA"
    if static_score >= 0.33:
        return "WASPADA"
    return "AMAN"


# ---------------------------------------------------------------------------
# 2. Matriks eskalasi (status statis hanya menaikkan, tidak pernah menurunkan)
# ---------------------------------------------------------------------------

def fuse_status(dynamic_status: str, static_score: float) -> str:
    """Fusikan status dinamis (dari pipeline ML) dengan skor kerentanan statis.

    Aturan: hasil akhir >= dynamic_status selalu (tidak pernah diturunkan
    oleh data survei). Kombinasi dinamis rendah + statis tinggi dinaikkan
    ke WASPADA (bukan langsung BAHAYA) untuk menjaga keseimbangan
    sensitivitas vs false alarm.
    """
    dynamic_status = dynamic_status.upper()
    if dynamic_status not in STATUS_ORDER:
        raise ValueError(f"Status dinamis tidak dikenal: {dynamic_status}")

    dyn_level = STATUS_ORDER[dynamic_status]
    static_level = STATUS_ORDER[static_score_to_level(static_score)]

    if dyn_level == STATUS_ORDER["BAHAYA"]:
        # Sensor sudah mendeteksi Bahaya nyata -> tidak boleh diturunkan
        # oleh data survei apa pun.
        return "BAHAYA"

    if dyn_level == STATUS_ORDER["AMAN"] and static_level >= STATUS_ORDER["WASPADA"]:
        # Dinamis rendah, statis tinggi -> naik ke WASPADA saja (bukan lompat
        # ke BAHAYA), sesuai prinsip kehati-hatian proporsional.
        return "WASPADA"

    if dyn_level == STATUS_ORDER["WASPADA"] and static_level == STATUS_ORDER["BAHAYA"]:
        # Statis sangat tinggi bisa menaikkan Waspada -> Bahaya sebagai
        # kombinasi eskalasi maksimum, karena dinamis pun sudah tidak Aman.
        return "BAHAYA"

    final_level = max(dyn_level, min(static_level, STATUS_ORDER["WASPADA"]))
    return STATUS_NAMES[final_level]


# ---------------------------------------------------------------------------
# 3. Baseline adaptif dengan cold-start dari skor statis
# ---------------------------------------------------------------------------

@dataclass
class AdaptiveBaseline:
    """Baseline moisture/pitch per lokasi, cold-start dari skor statis.

    Sebelum COLD_START_DAYS hari sejak instalasi, baseline adalah kombinasi
    tertimbang antara nilai default berbasis skor statis dan rata-rata data
    sensor yang sudah terkumpul sejauh ini (bobot data sensor naik linear
    seiring hari berjalan). Setelah COLD_START_DAYS, baseline murni dari
    data sensor (rolling window).
    """

    install_date: datetime
    static_score: float
    # Nilai default awal, diturunkan dari skor statis: makin rentan lokasi,
    # makin dekat baseline moisture "aman" ke ambang basah (asumsi konservatif).
    default_moisture_baseline: float = 40.0
    default_pitch_baseline: float = 0.0

    def _static_adjusted_default(self) -> dict:
        # Skor statis tinggi -> baseline kelembapan "normal" digeser sedikit
        # lebih tinggi (asumsi tanah rentan cenderung lebih lembap/labil).
        moisture_default = self.default_moisture_baseline + (
            self.static_score * 15.0
        )
        return {
            "moisture_baseline": moisture_default,
            "pitch_baseline": self.default_pitch_baseline,
        }

    def days_since_install(self, as_of: Optional[datetime] = None) -> float:
        as_of = as_of or datetime.now()
        delta = as_of - self.install_date
        return max(delta.total_seconds() / 86400.0, 0.0)

    def compute(
        self,
        sensor_moisture_mean: Optional[float],
        sensor_pitch_mean: Optional[float],
        as_of: Optional[datetime] = None,
    ) -> dict:
        days = self.days_since_install(as_of)
        static_default = self._static_adjusted_default()

        if days >= COLD_START_DAYS or sensor_moisture_mean is None:
            weight_sensor = 1.0 if sensor_moisture_mean is not None else 0.0
        else:
            weight_sensor = days / COLD_START_DAYS  # naik linear 0..1

        weight_static = 1.0 - weight_sensor

        moisture_baseline = (
            weight_static * static_default["moisture_baseline"]
            + weight_sensor * (sensor_moisture_mean or static_default["moisture_baseline"])
        )
        pitch_baseline = (
            weight_static * static_default["pitch_baseline"]
            + weight_sensor * (sensor_pitch_mean or static_default["pitch_baseline"])
        )

        return {
            "days_since_install": round(days, 2),
            "cold_start_active": days < COLD_START_DAYS,
            "weight_static": round(weight_static, 3),
            "weight_sensor": round(weight_sensor, 3),
            "moisture_baseline": round(moisture_baseline, 3),
            "pitch_baseline": round(pitch_baseline, 3),
        }


# ---------------------------------------------------------------------------
# 4. Composite Risk Index (0..100), untuk prioritisasi, BUKAN dasar alarm
# ---------------------------------------------------------------------------

DYNAMIC_WEIGHT = 0.70
STATIC_WEIGHT = 0.30


def composite_risk_index(dynamic_status: str, static_score: float) -> float:
    """Indeks 0..100, dipakai petugas EWS-L/BPBD untuk memprioritaskan titik
    mana yang dikunjungi lebih dahulu di antara titik-titik berstatus sama.
    TIDAK dipakai sebagai dasar keputusan alarm otomatis.
    """
    dynamic_status = dynamic_status.upper()
    dyn_component = (STATUS_ORDER[dynamic_status] / 2.0) * 100.0  # 0/50/100
    static_component = static_score * 100.0
    index = DYNAMIC_WEIGHT * dyn_component + STATIC_WEIGHT * static_component
    return round(max(0.0, min(100.0, index)), 2)


if __name__ == "__main__":
    tests = [
        ("AMAN", 0.1), ("AMAN", 0.7), ("WASPADA", 0.7),
        ("BAHAYA", 0.0), ("WASPADA", 0.1),
    ]
    for dyn, stat in tests:
        final = fuse_status(dyn, stat)
        cri = composite_risk_index(dyn, stat)
        print(f"dynamic={dyn:8s} static={stat:.2f} -> final={final:8s} CRI={cri}")

    baseline = AdaptiveBaseline(
        install_date=datetime.now() - timedelta(days=5), static_score=0.605
    )
    print(baseline.compute(sensor_moisture_mean=55.0, sensor_pitch_mean=2.0))
