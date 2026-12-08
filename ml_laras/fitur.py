"""
fitur.py -- modul bersama LARAS-S (dipakai saat LATIH dan saat PREDIKSI di lapangan).

Isi:
  1. Membaca data USGS BALT1, BALT2, BALT3 (3 lokasi x 2 sarang sensor = 6 "node").
  2. Membuat LABEL status dari tekanan air pori (piezometer; hanya ada di data USGS).
  3. Membuat FITUR dari kelembapan tanah + hujan (dua hal yang juga diukur node LARAS).

SUMBER UTAMA semua angka label & kalibrasi -- paper yang memakai dataset USGS yang SAMA:
  Collins, B.D., Brien, D.L., ..., Comstock, K.H. (2026). Assessment of extreme subsurface
  hydrologic conditions captured during atmospheric river storms in the San Francisco Bay area
  (California, USA) with applications to shallow landslide early warning. Landslides 23:2601-2616.
  https://doi.org/10.1007/s10346-026-02788-9  (open access)
Data: USGS data release https://doi.org/10.5066/P13T8KQH
"""
from __future__ import annotations

import os

import numpy as np
import pandas as pd

LANGKAH_MENIT = 5                      # interval rekaman data USGS (kepala file CSV)
PER_JAM = 60 // LANGKAH_MENIT          # 12 langkah = 1 jam
KELAS = ["AMAN", "WASPADA", "BAHAYA"]
SUMBER = "Collins dkk. 2026, Landslides 23:2601-2616, doi:10.1007/s10346-026-02788-9"

# ---------------------------------------------------------------------------
# KONSTANTA LABEL -- tinggi tekanan air pori di atas batuan dasar (hp, cm)
#   WASPADA : hp > 0,3 cm  -> tekanan air pori POSITIF sudah terbentuk (melebihi akurasi alat).
#             Collins dkk. 2026 (Methods, "Pore pressure analysis"): fokus pada terbentuknya
#             tekanan air pori positif "given its direct influence on landslide triggering
#             (Terzaghi 1943)"; akurasi piezometer "on the order of 3 mm".
#   BAHAYA  : hp >= 40 cm  -> Collins dkk. 2026: tekanan > 40 cm bersamaan dengan Se > ~90% dan
#             terjadinya longsor (Results; Tabel 1 memakai "Time >= 40 cm hp" sebagai ukuran
#             kondisi pemicu). Di BALT1, Fs = 1,0 tercapai pada hp maks 44 cm (Tabel 2).
# ---------------------------------------------------------------------------
HP_WASPADA_CM = 0.3
HP_BAHAYA_CM = 40.0

# Piezometer yang mewakili tiap lokasi, persis seperti di Collins dkk. 2026 (Methods):
#   "PP2 at BALT1, PP2 for BALT3" (piezometer yang selalu mencatat nilai tertinggi).
#   "No positive pore water pressures were recorded at the BALT2 site" -> hp BALT2 = 0 (AMAN).
# Offset: nilai PP2 di rilis data USGS SUDAH sama dengan yang dianalisis paper -- jam hp >= 40 cm
# per badai dari file ini mereproduksi PERSIS Tabel 1 paper (BALT1 2,9/6,0/15,0 jam; BALT3
# 33,2/11,6/35,4/3,7/19,5/9,6/50,2 jam) tanpa offset tambahan, jadi offset = 0.
PIEZO_LOKASI = {"BALT1": ("PP2", 0.0), "BALT2": None, "BALT3": ("PP2", 0.0)}

# ---------------------------------------------------------------------------
# Titik kering & jenuh (θr, θs) tiap lokasi -- Collins dkk. 2026 Tabel 4 (rata-rata uji lab
# TRIM kurva pembasahan). Kejenuhan efektif Se = (θ - θr)/(θs - θr) (Persamaan 1, Mualem 1976);
# nilai > 100% dilaporkan sebagai 100% (paper yang sama). Memakai nilai lab, bukan maksimum sensor,
# juga dianjurkan Thomas dkk. 2018 (Landslides 15:1265-1277, doi:10.1007/s10346-018-0950-z).
# ---------------------------------------------------------------------------
THETA_LOKASI = {"BALT1": (0.132, 0.383), "BALT2": (0.038, 0.365), "BALT3": (0.060, 0.393)}

# ---------------------------------------------------------------------------
# Peta kolom USGS -> node (kedalaman dari kepala file CSV USGS).
# shallow = sensor ~17-25 cm, deep = sensor yang lebih dalam di sarang yang sama.
# ---------------------------------------------------------------------------
LOKASI = {
    "BALT1": {"file": "USGS_BALT1_2022-2023storms_subsurfhydro.csv",
              "kolom": ["SM1", "SM2", "SM3", "SM4", "PP1", "PP2", "rain_5min"],
              "node": {"BALT1-hilir": {"shallow": "SM2", "deep": "SM1"},     # 20 & 140 cm
                       "BALT1-hulu":  {"shallow": "SM4", "deep": "SM3"}}},   # 25 & 70 cm
    "BALT2": {"file": "USGS_BALT2_2022-2023storms_subsurfhydro.csv",
              "kolom": ["SM1", "SM2", "SM3", "SM4", "SM5", "PP1", "PP2", "rain_5min"],
              # SM3 (100 cm) rusak selama badai (Collins dkk. 2026) -> SM4 (55 cm) sebagai sensor dalam
              "node": {"BALT2-hilir": {"shallow": "SM2", "deep": "SM1"},     # 25 & 55 cm
                       "BALT2-hulu":  {"shallow": "SM5", "deep": "SM4"}}},   # 25 & 55 cm
    "BALT3": {"file": "USGS_BALT3_2022-2023storms_subsurfhydro.csv",
              "kolom": ["SM1", "SM2", "SM3", "SM4", "PP1", "PP2", "rain_5min"],
              "node": {"BALT3-hilir": {"shallow": "SM2", "deep": "SM1"},     # 17 & 30 cm
                       "BALT3-hulu":  {"shallow": "SM4", "deep": "SM3"}}},   # 20 & 60 cm
}

# 8 badai (Collins dkk. 2026 Tabel 1, waktu mulai PST) -> dipakai sebagai blok uji silang
BADAI = {"S1": "2022-12-26 17:25", "S2": "2022-12-28 23:40", "S3": "2023-01-02 13:30",
         "S4": "2023-01-04 03:45", "S5": "2023-01-07 04:10", "S6": "2023-01-08 20:40",
         "S7": "2023-01-10 00:10", "S8": "2023-01-13 03:05"}

# Fitur model BARU (8) -- kerangka "sebab-pemicu" (Bogaard & Greco 2018, NHESS 18:31-39).
FITUR_BARU = ["moist_shallow_rel", "moist_deep_rel",      # sebab: seberapa jenuh tanah
              "d_shallow_1h", "d_deep_1h",                # sebab: seberapa cepat makin jenuh
              "api",                                      # sebab: sisa hujan hari-hari sebelumnya
              "rain_1h", "rain_3h", "rain_24h"]           # pemicu: hujan baru
# Fitur model LAMA v3 (10) -- untuk pembanding
FITUR_LAMA = ["moist_shallow_rel", "moist_deep_rel", "d_shallow_1h", "d_deep_1h",
              "rain_5min", "rain_1h", "rain_3h", "rain_24h", "rain_72h", "api"]

# API: API hari ini = API kemarin x k + hujan (Kohler & Linsley 1951; NWS CBRFC
# https://www.weather.gov/media/owp/oh/hrl/docs/23apislc.pdf). k = 0,9/hari, di dalam rentang
# yang dilaporkan literatur (0,85-0,98, tergantung musim & tanah).
K_API_PER_HARI = 0.9


# ---------------------------------------------------------------------------
# Fungsi fitur (identik untuk USGS dan LARAS)
# ---------------------------------------------------------------------------
def kebasahan_relatif(x, kering: float, jenuh: float) -> np.ndarray:
    """Kejenuhan efektif Se dalam persen: 0 = titik kering (θr), 100 = jenuh (θs).
    Di bawah 0 -> 0, di atas 100 -> 100 (Collins dkk. 2026)."""
    span = max(jenuh - kering, 1e-9)
    return np.clip((np.asarray(x, float) - kering) / span, 0.0, 1.0) * 100.0


def tambah_fitur_hujan(df: pd.DataFrame) -> pd.DataFrame:
    r = df["rain_5min"].fillna(0.0)
    df["rain_1h"] = r.rolling(1 * PER_JAM, min_periods=1).sum()
    df["rain_3h"] = r.rolling(3 * PER_JAM, min_periods=1).sum()
    df["rain_24h"] = r.rolling(24 * PER_JAM, min_periods=1).sum()
    df["rain_72h"] = r.rolling(72 * PER_JAM, min_periods=1).sum()
    k = K_API_PER_HARI ** (1.0 / (24 * PER_JAM))
    acc, api = 0.0, np.zeros(len(r))
    for i, v in enumerate(r.to_numpy()):
        acc = acc * k + v
        api[i] = acc
    df["api"] = api
    return df


def tambah_tren_kelembapan(df: pd.DataFrame) -> pd.DataFrame:
    df["d_shallow_1h"] = df["moist_shallow_rel"].diff(PER_JAM)
    df["d_deep_1h"] = df["moist_deep_rel"].diff(PER_JAM)
    return df


def label_tekanan(hp_cm) -> np.ndarray:
    hp = np.asarray(hp_cm, float)
    out = np.where(hp >= HP_BAHAYA_CM, "BAHAYA",
                   np.where(hp > HP_WASPADA_CM, "WASPADA", "AMAN")).astype(object)
    out[np.isnan(hp)] = None
    return out


def titik_kalibrasi(lokasi: str, kolom: str | None = None, s=None) -> tuple[float, float]:
    """(θr, θs) lokasi dari Collins dkk. 2026 Tabel 4 (sama untuk semua sensor di lokasi itu)."""
    return THETA_LOKASI[lokasi]


# ---------------------------------------------------------------------------
# Loader USGS -> tabel panjang (satu baris per node per 5 menit)
# ---------------------------------------------------------------------------
def baca_lokasi(folder: str, nama: str) -> pd.DataFrame:
    info = LOKASI[nama]
    raw = pd.read_csv(os.path.join(folder, info["file"]), skiprows=9, encoding="utf-8-sig",
                      na_values=["NAN", "NaN", "nan"])
    raw.columns = ["timestamp"] + info["kolom"]
    raw["timestamp"] = pd.to_datetime(raw["timestamp"], format="%m/%d/%Y %H:%M")
    raw = raw.sort_values("timestamp").set_index("timestamp").asfreq(f"{LANGKAH_MENIT}min")
    raw["rain_5min"] = raw["rain_5min"].fillna(0.0)

    pz = PIEZO_LOKASI[nama]
    hp = raw[pz[0]] + pz[1] if pz else pd.Series(0.0, index=raw.index)   # tinggi tekanan di atas batuan
    frames = []
    for node, c in info["node"].items():
        f = pd.DataFrame(index=raw.index)
        f["lokasi"], f["node"] = nama, node
        for kedalaman in ("shallow", "deep"):
            s = raw[c[kedalaman]].interpolate(limit=3, limit_area="inside")   # isi celah <= 15 menit
            kering, jenuh = titik_kalibrasi(nama)
            f[f"moist_{kedalaman}_rel"] = kebasahan_relatif(s, kering, jenuh)
        f["rain_5min"] = raw["rain_5min"]
        f = tambah_fitur_hujan(f)
        f = tambah_tren_kelembapan(f)
        f["hp_cm"] = hp
        f["label"] = label_tekanan(hp)
        frames.append(f)
    return pd.concat(frames).reset_index()


def baca_semua(folder: str) -> pd.DataFrame:
    return pd.concat([baca_lokasi(folder, n) for n in LOKASI], ignore_index=True)


def tambah_target(df: pd.DataFrame, lead_langkah: int = PER_JAM) -> pd.DataFrame:
    """y_now = status sekarang, y_60 = status 60 menit lagi (per node)."""
    df = df.sort_values(["node", "timestamp"]).copy()
    df["y_now"] = df["label"]
    df["y_60"] = df.groupby("node")["label"].shift(-lead_langkah)
    return df
