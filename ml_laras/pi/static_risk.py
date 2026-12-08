"""
static_risk.py

Modul penilaian statis LARAS berbasis survei geoteknik lapangan (Tabel 4.1).

Modul ini murni Python (tidak bergantung pada TensorFlow/scikit-learn) sehingga
bisa dipanggil langsung dari backend Laravel (via subprocess/API) maupun dari
pipeline ML di Raspberry Pi. Struktur enum dipakai agar input dari formulir
web dipetakan eksplisit ke opsi yang valid, dan dataclass dipakai agar satu
entitas survei lapangan per titik pemantauan punya validasi tipe data.

CATATAN PENTING:
Tiga faktor penyesuai (upstream_land_use, artificial_slope_cutting,
geosynthetic_reinforcement) TIDAK punya skor eksplisit di Tabel 4.1 (tabel
hanya mencakup 6 parameter berbobot). Nilai ADJUSTMENT_* di bawah adalah
asumsi awal yang wajar secara kualitatif (lahan terbangun/gundul di hulu
menaikkan risiko, pemotongan lereng buatan menaikkan risiko, perkuatan
geosintetik menurunkan risiko) dan SEBAIKNYA dikalibrasi ulang bersama
pembimbing/expert geoteknik sebelum dipakai sebagai keputusan operasional.
"""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass, field
from enum import Enum
from typing import Optional


# ---------------------------------------------------------------------------
# 1. ENUM OPSI SURVEI (sesuai Tabel 4.1)
# ---------------------------------------------------------------------------

class DominantVegetation(Enum):
    HUTAN_PRIMER = "Hutan lebat/primer"
    HUTAN_SEKUNDER = "Hutan sekunder/semak belukar"
    PERKEBUNAN = "Perkebunan/tanaman keras"
    LAHAN_PERTANIAN = "Lahan pertanian/tanaman semusim"
    RUMPUT_TERBUKA = "Rumput/lahan terbuka"
    GUNDUL = "Tanpa vegetasi/gundul"


class SlopeClassification(Enum):
    DATAR = "Datar (0-8%)"
    LANDAI = "Landai (8-15%)"
    SEDANG = "Sedang (15-25%)"
    CURAM = "Curam (25-45%)"
    SANGAT_CURAM = "Sangat curam (>45%)"


class DrainageCondition(Enum):
    BAIK = "Baik, berfungsi lancar"
    TIDAK_ADA = "Tidak ada saluran drainase"
    TERSUMBAT = "Ada tapi tersumbat/rusak"


class SoilCracking(Enum):
    TIDAK_ADA = "Tidak ada"
    RINGAN = "Ringan (< 2 cm)"
    SEDANG = "Sedang (2-5 cm)"
    PARAH = "Parah (> 5 cm)"


class SoilType(Enum):
    BERBATU = "Tanah berbatu/berkerikil"
    BERPASIR = "Tanah berpasir"
    VULKANIK = "Tanah vulkanik (andosol)"
    LANAU = "Tanah lanau"
    LIAT = "Tanah liat/lempung"
    TIDAK_DIKETAHUI = "Tidak diketahui"


class LandslideHistory(Enum):
    TIDAK_PERNAH = "Tidak pernah ada riwayat"
    PERNAH = "Pernah ada riwayat"


class UpstreamLandUse(Enum):
    HUTAN_PRIMER = "Hutan lebat/primer"
    HUTAN_SEKUNDER = "Hutan sekunder/semak belukar"
    PERKEBUNAN = "Perkebunan/tanaman keras"
    LAHAN_PERTANIAN = "Lahan pertanian/tanaman semusim"
    RUMPUT_TERBUKA = "Rumput/lahan terbuka"
    PERMUKIMAN = "Permukiman/lahan terbangun"
    GUNDUL = "Tanpa vegetasi/gundul"


class GeosyntheticReinforcement(Enum):
    TIDAK_ADA = "Tidak ada"
    GEOCELL = "Geocell"
    SOIL_NAILING = "Soil nailing/angkur tanah"
    GEOTEKSTIL = "Geotekstil"


# ---------------------------------------------------------------------------
# 2. SKOR & BOBOT (persis Tabel 4.1, total bobot = 1.0)
# ---------------------------------------------------------------------------

VEGETATION_SCORE = {
    DominantVegetation.HUTAN_PRIMER: 0.0,
    DominantVegetation.HUTAN_SEKUNDER: 0.2,
    DominantVegetation.PERKEBUNAN: 0.4,
    DominantVegetation.LAHAN_PERTANIAN: 0.6,
    DominantVegetation.RUMPUT_TERBUKA: 0.8,
    DominantVegetation.GUNDUL: 1.0,
}
VEGETATION_WEIGHT = 0.15

SLOPE_SCORE = {
    SlopeClassification.DATAR: 0.0,
    SlopeClassification.LANDAI: 0.25,
    SlopeClassification.SEDANG: 0.5,
    SlopeClassification.CURAM: 0.75,
    SlopeClassification.SANGAT_CURAM: 1.0,
}
SLOPE_WEIGHT = 0.2

DRAINAGE_SCORE = {
    DrainageCondition.BAIK: 0.0,
    DrainageCondition.TIDAK_ADA: 0.6,
    DrainageCondition.TERSUMBAT: 1.0,
}
DRAINAGE_WEIGHT = 0.15

CRACKING_SCORE = {
    SoilCracking.TIDAK_ADA: 0.0,
    SoilCracking.RINGAN: 0.4,
    SoilCracking.SEDANG: 0.7,
    SoilCracking.PARAH: 1.0,
}
CRACKING_WEIGHT = 0.25

SOIL_TYPE_SCORE = {
    SoilType.BERBATU: 0.1,
    SoilType.BERPASIR: 0.5,
    SoilType.VULKANIK: 0.75,
    SoilType.LANAU: 0.85,
    SoilType.LIAT: 1.0,
    SoilType.TIDAK_DIKETAHUI: 0.55,
}
SOIL_TYPE_WEIGHT = 0.1

HISTORY_SCORE = {
    LandslideHistory.TIDAK_PERNAH: 0.0,
    LandslideHistory.PERNAH: 1.0,
}
HISTORY_WEIGHT = 0.15

assert abs(
    VEGETATION_WEIGHT + SLOPE_WEIGHT + DRAINAGE_WEIGHT
    + CRACKING_WEIGHT + SOIL_TYPE_WEIGHT + HISTORY_WEIGHT - 1.0
) < 1e-9, "Total bobot 6 parameter utama harus persis 1.0"

# --- Faktor penyesuai aditif (ASUMSI, lihat catatan di docstring atas) -----

ADJUSTMENT_UPSTREAM_LAND_USE = {
    UpstreamLandUse.HUTAN_PRIMER: -0.05,
    UpstreamLandUse.HUTAN_SEKUNDER: -0.02,
    UpstreamLandUse.PERKEBUNAN: 0.0,
    UpstreamLandUse.LAHAN_PERTANIAN: 0.03,
    UpstreamLandUse.RUMPUT_TERBUKA: 0.05,
    UpstreamLandUse.PERMUKIMAN: 0.07,
    UpstreamLandUse.GUNDUL: 0.1,
}

ADJUSTMENT_ARTIFICIAL_SLOPE_CUTTING = 0.05   # jika ada pemotongan lereng buatan
ADJUSTMENT_NO_ARTIFICIAL_SLOPE_CUTTING = 0.0

ADJUSTMENT_GEOSYNTHETIC = {
    GeosyntheticReinforcement.TIDAK_ADA: 0.0,
    GeosyntheticReinforcement.GEOCELL: -0.05,
    GeosyntheticReinforcement.SOIL_NAILING: -0.08,
    GeosyntheticReinforcement.GEOTEKSTIL: -0.04,
}


# ---------------------------------------------------------------------------
# 3. DATACLASS SATU ENTITAS SURVEI LAPANGAN
# ---------------------------------------------------------------------------

@dataclass
class GeotechnicalSurvey:
    """Satu entitas hasil survei lapangan geoteknik untuk satu titik LARAS."""

    location_name: str
    dominant_vegetation: DominantVegetation
    slope_classification: SlopeClassification
    drainage_condition: DrainageCondition
    soil_cracking: SoilCracking
    soil_type: SoilType
    landslide_history: LandslideHistory
    upstream_land_use: Optional[UpstreamLandUse] = None
    artificial_slope_cutting: bool = False
    geosynthetic_reinforcement: GeosyntheticReinforcement = (
        GeosyntheticReinforcement.TIDAK_ADA
    )
    sensor_log_id: Optional[str] = None
    field_notes: str = ""

    def base_score(self) -> float:
        """Skor dasar 6 parameter berbobot (rentang 0..1)."""
        return (
            VEGETATION_SCORE[self.dominant_vegetation] * VEGETATION_WEIGHT
            + SLOPE_SCORE[self.slope_classification] * SLOPE_WEIGHT
            + DRAINAGE_SCORE[self.drainage_condition] * DRAINAGE_WEIGHT
            + CRACKING_SCORE[self.soil_cracking] * CRACKING_WEIGHT
            + SOIL_TYPE_SCORE[self.soil_type] * SOIL_TYPE_WEIGHT
            + HISTORY_SCORE[self.landslide_history] * HISTORY_WEIGHT
        )

    def adjustment(self) -> float:
        """Faktor penyesuai aditif (bisa negatif atau positif)."""
        adj = 0.0
        if self.upstream_land_use is not None:
            adj += ADJUSTMENT_UPSTREAM_LAND_USE[self.upstream_land_use]
        adj += (
            ADJUSTMENT_ARTIFICIAL_SLOPE_CUTTING
            if self.artificial_slope_cutting
            else ADJUSTMENT_NO_ARTIFICIAL_SLOPE_CUTTING
        )
        adj += ADJUSTMENT_GEOSYNTHETIC[self.geosynthetic_reinforcement]
        return adj

    def composite_static_score(self) -> float:
        """Skor kerentanan statis akhir, di-clip ke rentang 0..1."""
        score = self.base_score() + self.adjustment()
        return max(0.0, min(1.0, score))

    def sub_scores(self) -> dict:
        """Representasi masing-masing parameter penyusun (untuk fitur RF/LSTM)."""
        return {
            "static_vegetation_score": VEGETATION_SCORE[self.dominant_vegetation],
            "static_slope_score": SLOPE_SCORE[self.slope_classification],
            "static_drainage_score": DRAINAGE_SCORE[self.drainage_condition],
            "static_cracking_score": CRACKING_SCORE[self.soil_cracking],
            "static_soil_type_score": SOIL_TYPE_SCORE[self.soil_type],
            "static_history_score": HISTORY_SCORE[self.landslide_history],
            "static_adjustment": self.adjustment(),
            "static_composite_score": self.composite_static_score(),
        }


# ---------------------------------------------------------------------------
# 4. PARSING TEKS BEBAS -> ENUM (untuk data CSV/form yang tidak selalu
#    identik persis dengan label enum, mis. beda tanda hubung/spasi)
# ---------------------------------------------------------------------------

def _normalize(text: str) -> str:
    """Lowercase, samakan semua jenis tanda hubung, rapikan spasi."""
    if text is None:
        return ""
    text = unicodedata.normalize("NFKC", str(text))
    text = text.replace("\u2013", "-").replace("\u2014", "-")  # en/em dash -> hyphen
    text = re.sub(r"\s+", " ", text).strip().lower()
    text = re.sub(r"\s*-\s*", "-", text)
    return text


def _match_enum(raw_value: str, enum_cls, keyword_map: dict):
    """Cocokkan raw_value ke salah satu anggota enum_cls via daftar keyword.

    keyword_map: {enum_member: [keyword, keyword, ...]}
    Pencocokan dilakukan pada string yang sudah dinormalisasi, keyword
    pertama yang match (substring) dipakai. Melempar ValueError jika tidak
    ada yang cocok, dan tidak diam-diam menebak.
    """
    norm = _normalize(raw_value)
    if not norm:
        raise ValueError(f"Nilai kosong untuk {enum_cls.__name__}")
    for member, keywords in keyword_map.items():
        for kw in keywords:
            if kw in norm:
                return member
    raise ValueError(
        f"Tidak bisa memetakan '{raw_value}' ke {enum_cls.__name__}. "
        f"Nilai yang didukung: {[m.value for m in enum_cls]}"
    )


_VEGETATION_KEYWORDS = {
    DominantVegetation.HUTAN_PRIMER: ["hutan lebat", "primer"],
    DominantVegetation.HUTAN_SEKUNDER: ["hutan sekunder", "semak"],
    DominantVegetation.PERKEBUNAN: ["perkebunan", "tanaman keras"],
    DominantVegetation.LAHAN_PERTANIAN: ["lahan pertanian", "tanaman semusim"],
    DominantVegetation.RUMPUT_TERBUKA: ["rumput", "lahan terbuka"],
    DominantVegetation.GUNDUL: ["tanpa vegetasi", "gundul"],
}

_SLOPE_KEYWORDS = {
    SlopeClassification.SANGAT_CURAM: ["sangat curam"],
    SlopeClassification.CURAM: ["curam"],  # dicek setelah 'sangat curam'
    SlopeClassification.SEDANG: ["sedang"],
    SlopeClassification.LANDAI: ["landai"],
    SlopeClassification.DATAR: ["datar"],
}

_DRAINAGE_KEYWORDS = {
    DrainageCondition.TERSUMBAT: ["tersumbat", "rusak"],
    DrainageCondition.TIDAK_ADA: ["tidak ada saluran", "tidak ada drainase"],
    DrainageCondition.BAIK: ["baik", "lancar"],
}

_CRACKING_KEYWORDS = {
    SoilCracking.PARAH: ["parah", "> 5", ">5"],
    SoilCracking.SEDANG: ["sedang"],
    SoilCracking.RINGAN: ["ringan", "< 2", "<2"],
    SoilCracking.TIDAK_ADA: ["tidak ada"],
}

_SOIL_TYPE_KEYWORDS = {
    SoilType.BERBATU: ["berbatu", "kerikil"],
    SoilType.BERPASIR: ["berpasir"],
    SoilType.VULKANIK: ["vulkanik", "andosol"],
    SoilType.LANAU: ["lanau"],
    SoilType.LIAT: ["liat", "lempung"],
    SoilType.TIDAK_DIKETAHUI: ["tidak diketahui"],
}

_HISTORY_KEYWORDS = {
    LandslideHistory.PERNAH: ["pernah"],   # dicek dulu utk 'pernah ada riwayat'
    LandslideHistory.TIDAK_PERNAH: ["tidak"],
}

_UPSTREAM_KEYWORDS = {
    UpstreamLandUse.PERMUKIMAN: ["permukiman", "terbangun"],
    UpstreamLandUse.HUTAN_PRIMER: ["hutan lebat", "primer"],
    UpstreamLandUse.HUTAN_SEKUNDER: ["hutan sekunder", "semak"],
    UpstreamLandUse.PERKEBUNAN: ["perkebunan", "tanaman keras"],
    UpstreamLandUse.LAHAN_PERTANIAN: ["lahan pertanian", "tanaman semusim"],
    UpstreamLandUse.RUMPUT_TERBUKA: ["rumput", "lahan terbuka"],
    UpstreamLandUse.GUNDUL: ["tanpa vegetasi", "gundul"],
}

_GEOSYNTHETIC_KEYWORDS = {
    GeosyntheticReinforcement.GEOCELL: ["geocell"],
    GeosyntheticReinforcement.SOIL_NAILING: ["soil nailing", "angkur"],
    GeosyntheticReinforcement.GEOTEKSTIL: ["geotekstil"],
    GeosyntheticReinforcement.TIDAK_ADA: ["tidak ada", ""],
}


def _match_history(raw_value: str) -> LandslideHistory:
    norm = _normalize(raw_value)
    if not norm or "tidak" in norm:
        return LandslideHistory.TIDAK_PERNAH
    if "pernah" in norm or norm == "ada":
        return LandslideHistory.PERNAH
    raise ValueError(f"Tidak bisa memetakan '{raw_value}' ke LandslideHistory")


def _parse_bool(raw_value) -> bool:
    if isinstance(raw_value, bool):
        return raw_value
    norm = _normalize(raw_value)
    return norm in ("t", "true", "1", "yes", "ya", "ada")


def survey_from_raw_dict(row: dict) -> GeotechnicalSurvey:
    """Bangun GeotechnicalSurvey dari satu baris landscape_assessments.csv
    (atau payload form Laravel dengan nama kolom yang sama).

    Kolom yang diharapkan (sesuai landscape_assessments.csv):
    location_name, dominant_vegetation, slope_classification,
    drainage_condition, soil_cracking, soil_type, landslide_history,
    upstream_land_use, artificial_slope_cutting,
    geosynthetic_reinforcement, sensor_log_id, field_notes
    """
    upstream_raw = row.get("upstream_land_use")
    upstream_enum = (
        _match_enum(upstream_raw, UpstreamLandUse, _UPSTREAM_KEYWORDS)
        if upstream_raw not in (None, "", "nan")
        else None
    )

    geosyn_raw = row.get("geosynthetic_reinforcement")
    if geosyn_raw in (None, "", "nan"):
        geosyn_enum = GeosyntheticReinforcement.TIDAK_ADA
    else:
        geosyn_enum = _match_enum(
            geosyn_raw, GeosyntheticReinforcement, _GEOSYNTHETIC_KEYWORDS
        )

    return GeotechnicalSurvey(
        location_name=row.get("location_name", ""),
        dominant_vegetation=_match_enum(
            row["dominant_vegetation"], DominantVegetation, _VEGETATION_KEYWORDS
        ),
        slope_classification=_match_enum(
            row["slope_classification"], SlopeClassification, _SLOPE_KEYWORDS
        ),
        drainage_condition=_match_enum(
            row["drainage_condition"], DrainageCondition, _DRAINAGE_KEYWORDS
        ),
        soil_cracking=_match_enum(
            row["soil_cracking"], SoilCracking, _CRACKING_KEYWORDS
        ),
        soil_type=_match_enum(row["soil_type"], SoilType, _SOIL_TYPE_KEYWORDS),
        landslide_history=_match_history(row["landslide_history"]),
        upstream_land_use=upstream_enum,
        artificial_slope_cutting=_parse_bool(row.get("artificial_slope_cutting")),
        geosynthetic_reinforcement=geosyn_enum,
        sensor_log_id=row.get("sensor_log_id") or None,
        field_notes=row.get("field_notes", "") or "",
    )


# ---------------------------------------------------------------------------
# 5. VEKTOR FITUR STATIS UNTUK MODEL (urutan kolom tetap, dipakai bersama
#    oleh dataset windowing, LSTM branch statis, dan RF)
# ---------------------------------------------------------------------------

STATIC_FEATURE_COLUMNS = [
    "static_vegetation_score",
    "static_slope_score",
    "static_drainage_score",
    "static_cracking_score",
    "static_soil_type_score",
    "static_history_score",
    "static_adjustment",
    "static_composite_score",
]


def static_feature_vector(survey: GeotechnicalSurvey) -> list:
    """Vektor fitur statis dalam urutan STATIC_FEATURE_COLUMNS, siap dipakai
    sebagai input cabang Dense statis (LSTM hybrid) maupun kolom tambahan RF.
    """
    sub = survey.sub_scores()
    return [sub[col] for col in STATIC_FEATURE_COLUMNS]


if __name__ == "__main__":
    # Sanity check cepat pakai salah satu baris landscape_assessments.csv
    example = {
        "location_name": "Titik Sensor A - Lereng Gunung Salak",
        "dominant_vegetation": "Hutan sekunder/semak belukar",
        "slope_classification": "Curam (25\u201345%)",
        "drainage_condition": "Tidak ada saluran drainase",
        "soil_cracking": "Sedang (2 - 5 cm)",
        "soil_type": "Tanah berbatu/berkerikil",
        "landslide_history": "Ada",
        "upstream_land_use": "Perkebunan/tanaman keras",
        "artificial_slope_cutting": "t",
        "geosynthetic_reinforcement": "Geocell",
    }
    s = survey_from_raw_dict(example)
    print(s)
    print("base_score      :", round(s.base_score(), 4))
    print("adjustment      :", round(s.adjustment(), 4))
    print("composite_score :", round(s.composite_static_score(), 4))
    print("feature_vector  :", static_feature_vector(s))
