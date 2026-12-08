"""
laras_s_runtime.py -- otak LARAS-S untuk SATU node (dipakai pipeline Pi, mode CSV, dan replay).

Satu baris sensor_data (~tiap 12 detik dari ESP) masuk -> satu keputusan status keluar.

  baris sensor ──> [1] kebasahan 0-100 (kalibrasi per node, sekali saja, di sini)
               ──> [2] hujan (selisih counter tip)          } dikumpulkan per 5 menit
               ──> [3] IMU: pitch/roll per menit
  tiap 5 menit ──> [4] 8 fitur  ──> Random Forest LARAS-S ──> status SEKARANG & +60 MENIT
               ──> [5] laju kemiringan 60 menit (Uchimura) ──> status IMU
  [6] status dinamis = terparah (ML sekarang, IMU)
  [7] Data Lanskap: skor statis menaikkan status lewat matriks eskalasi (fusion.fuse_status)
"""
from __future__ import annotations

import json
import os
import sys
from collections import deque

import numpy as np
import pandas as pd

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))       # folder ml_laras: fitur.py, prediksi.py, models/
sys.path.insert(0, HERE)

from fusion import STATUS_ORDER, composite_risk_index, fuse_status, static_score_to_level  # noqa: E402
from prediksi import LarasS  # noqa: E402

LANGKAH = pd.Timedelta(minutes=5)
PER_JAM = 12
K_API = 0.9 ** (1.0 / (24 * PER_JAM))      # API, peluruhan 0,9 per hari (sama dengan data latih)
SIMPAN_BIN = 25 * PER_JAM                   # 25 jam riwayat 5-menit


def terparah(*s: str) -> str:
    return max(s, key=STATUS_ORDER.get)


def angka(row: dict, *keys):
    """Ambil nilai pertama yang ada & valid dari beberapa kemungkinan nama kolom."""
    for k in keys:
        v = row.get(k)
        try:
            if v is not None and v == v:          # v == v -> bukan NaN
                return float(v)
        except (TypeError, ValueError):
            continue
    return None


def muat_konfigurasi(path: str = os.path.join(HERE, "konfigurasi.json")) -> dict:
    with open(path, encoding="utf-8") as f:
        return json.load(f)


# ---------------------------------------------------------------------------
# IMU: laju kemiringan (Uchimura dkk. 2010, 2015)
# ---------------------------------------------------------------------------
class PelacakIMU:
    def __init__(self, cfg: dict, path_referensi: str | None):
        self.cfg = cfg
        self.path_ref = path_referensi
        self.ref = None
        if path_referensi and os.path.exists(path_referensi):
            with open(path_referensi, encoding="utf-8") as f:
                self.ref = json.load(f)
        self.menit: deque = deque(maxlen=int(cfg["jendela_menit"]) * 2)   # (menit, pitch, roll) median per menit
        self._buf_menit, self._menit_kini = [], None
        self._awal = []                                                  # untuk referensi
        self.tahan = {"WASPADA": 0, "BAHAYA": 0}
        self.n_tidak_valid = 0

    def _sudut(self, row: dict):
        ax, ay, az = (angka(row, k) for k in ("ax", "ay", "az"))
        if None not in (ax, ay, az):
            g = float(self.cfg.get("lsb_per_g", 16384))
            norm = np.sqrt(ax * ax + ay * ay + az * az) / g
            if not 0.5 <= norm <= 1.5:                    # bukan gravitasi: guncangan / bacaan rusak
                return None
            pitch = np.degrees(np.arctan2(-ax, np.sqrt(ay * ay + az * az)))
            roll = np.degrees(np.arctan2(ay, az))
            return float(pitch), float(roll)
        p, r = angka(row, "pitch"), angka(row, "roll")
        return (p, r) if None not in (p, r) else None

    def push(self, ts: pd.Timestamp, row: dict) -> None:
        sudut = self._sudut(row)
        if sudut is None:
            self.n_tidak_valid += 1
            return
        m = ts.floor("1min")
        if self._menit_kini is not None and m != self._menit_kini and self._buf_menit:
            arr = np.array(self._buf_menit)
            self.menit.append((self._menit_kini, float(np.median(arr[:, 0])), float(np.median(arr[:, 1]))))
            self._buf_menit = []
        self._menit_kini = m
        self._buf_menit.append(sudut)
        if self.ref is None:
            self._awal.append((ts, *sudut))
            if (ts - self._awal[0][0]) >= pd.Timedelta(minutes=self.cfg["referensi_menit"]):
                a = np.array([[p, r] for _, p, r in self._awal])
                self.ref = {"pitch": float(np.median(a[:, 0])), "roll": float(np.median(a[:, 1])),
                            "dibuat": str(ts)}
                if self.path_ref:
                    with open(self.path_ref, "w", encoding="utf-8") as f:
                        json.dump(self.ref, f)

    def evaluasi(self, ts: pd.Timestamp) -> dict:
        """Dipanggil tiap 5 menit. Laju = kemiringan garis regresi pitch & roll 60 menit terakhir."""
        out = {"imu_status": "AMAN", "tilt_rate_deg_h": None, "tilt_dev_deg": None, "imu_alasan": [],
               "imu_catatan": None}
        if self.ref is None:
            out["imu_catatan"] = "posisi awal IMU sedang dipelajari (10 menit pertama)"
            return out
        jendela = [x for x in self.menit if x[0] > ts - pd.Timedelta(minutes=self.cfg["jendela_menit"])]
        if jendela:
            p, r = jendela[-1][1], jendela[-1][2]
            out["tilt_dev_deg"] = round(max(abs(p - self.ref["pitch"]), abs(r - self.ref["roll"])), 3)
        rentang = (jendela[-1][0] - jendela[0][0]).total_seconds() / 60 if jendela else 0
        if len(jendela) < 6 or rentang < 0.75 * self.cfg["jendela_menit"]:
            out["imu_catatan"] = f"data IMU belum cukup untuk menghitung laju ({rentang:.0f}/60 menit)"
            self.tahan = {"WASPADA": 0, "BAHAYA": 0}
            return out
        t = np.array([(x[0] - jendela[0][0]).total_seconds() / 3600 for x in jendela])
        laju = max(abs(np.polyfit(t, [x[1] for x in jendela], 1)[0]),
                   abs(np.polyfit(t, [x[2] for x in jendela], 1)[0]))
        out["tilt_rate_deg_h"] = round(float(laju), 4)
        for lvl, kunci in (("BAHAYA", "bahaya"), ("WASPADA", "waspada")):
            self.tahan[lvl] = self.tahan[lvl] + 5 if laju >= self.cfg[f"{kunci}_deg_per_jam"] else 0
        if self.tahan["BAHAYA"] >= self.cfg["bahaya_tahan_menit"]:
            out["imu_status"] = "BAHAYA"
            out["imu_alasan"].append(f"lereng miring {laju:.3f} deg/jam >= {self.cfg['bahaya_deg_per_jam']} "
                                     f"selama {self.tahan['BAHAYA']} menit")
        elif self.tahan["WASPADA"] >= self.cfg["waspada_tahan_menit"]:
            out["imu_status"] = "WASPADA"
            out["imu_alasan"].append(f"lereng miring {laju:.3f} deg/jam >= {self.cfg['waspada_deg_per_jam']} "
                                     f"selama {self.tahan['WASPADA']} menit")
        return out


class Penahan:
    """Status boleh NAIK seketika, tapi baru boleh TURUN setelah kondisi lebih rendah bertahan
    N menit. Mencegah peringatan bolak-balik (AMAN-BAHAYA-AMAN) saat model ragu di sekitar 50%."""

    def __init__(self, menit: float):
        self.tahan = pd.Timedelta(minutes=menit)
        self.status, self.sejak = None, None

    def saring(self, ts: pd.Timestamp, s: str) -> tuple[str, bool]:
        if self.status is None or STATUS_ORDER[s] >= STATUS_ORDER[self.status]:
            self.status, self.sejak = s, None
            return s, False
        self.sejak = self.sejak or ts
        if ts - self.sejak >= self.tahan:
            self.status, self.sejak = s, None
            return s, False
        return self.status, True


# ---------------------------------------------------------------------------
# Satu node
# ---------------------------------------------------------------------------
class NodeLarasS:
    def __init__(self, kode: str | None, model: LarasS, cfg: dict, skor_lanskap: float = 0.0,
                 folder_referensi: str = os.path.join(HERE, "data")):
        self.kode = kode or "default"
        self.model, self.cfg = model, cfg
        self.kal = cfg.get("node", {}).get(str(kode).upper() if kode else "", {})
        self.skor_lanskap = float(skor_lanskap)
        os.makedirs(folder_referensi, exist_ok=True)
        self.imu = PelacakIMU(cfg["imu"], os.path.join(folder_referensi, f"imu_referensi_{self.kode}.json"))
        self.bins: deque = deque(maxlen=SIMPAN_BIN)     # dict per 5 menit
        self._bin_kini, self._acc = None, {"sh": [], "dp": [], "hujan": 0.0}
        self.api = 0.0
        self._tips_terakhir, self.n_reset_counter = None, 0
        self.hasil_ml, self.hasil_imu = None, None
        self.baru_dievaluasi = False
        menit_turun = cfg.get("status", {}).get("turun_setelah_menit", 30)
        self.penahan_final, self.penahan_prak = Penahan(menit_turun), Penahan(menit_turun)

    # --- [1] kebasahan 0..100 -------------------------------------------------
    def _kebasahan(self, row: dict, sensor: str) -> tuple[float | None, bool]:
        """(kebasahan, pakai_raw). Utama: ADC mentah + kalibrasi tanah lokasi. Cadangan: kolom persen."""
        kal = self.kal.get(sensor, {})
        raw = angka(row, f"moisture_raw_{sensor}")
        if raw is not None and kal.get("kering_raw") is not None and kal.get("jenuh_raw") is not None:
            if raw <= 5 or raw >= 4090:                       # kabel lepas / sensor rusak
                return None, True
            rel = (kal["kering_raw"] - raw) / (kal["kering_raw"] - kal["jenuh_raw"]) * 100
            return float(np.clip(rel, 0, 100)), True
        nama = {"dangkal": ("kelembapan_dangkal", "moisture_percent"),
                "dalam": ("kelembapan_dalam", "moisture_percent_deep")}[sensor]
        pct = angka(row, *nama)
        if pct is None:
            return None, False
        c = self.cfg["cadangan_persen"]
        return float(np.clip((pct - c["kering"]) / (c["jenuh"] - c["kering"]) * 100, 0, 100)), False

    # --- [2] hujan --------------------------------------------------------------
    def _hujan(self, row: dict) -> float:
        h = self.cfg["hujan"]
        tips = angka(row, "rain_tips_total")
        if tips is None:
            v = angka(row, "rainfall_mm")
            return max(v, 0.0) if v is not None else 0.0
        if self._tips_terakhir is None:
            self._tips_terakhir = tips
            return 0.0
        if tips < self._tips_terakhir:
            # counter mengecil: ESP restart (mulai lagi dari kecil) ATAU paket lama terlambat lewat relay
            if tips <= max(5, 0.5 * self._tips_terakhir):
                self.n_reset_counter += 1
                self._tips_terakhir = tips
                return tips * h["mm_per_tip"]
            return 0.0
        d = (tips - self._tips_terakhir) * h["mm_per_tip"]
        self._tips_terakhir = tips
        return d

    # --- [4] fitur & ML tiap 5 menit ------------------------------------------
    def _tutup_bin(self):
        hujan = min(self._acc["hujan"], self.cfg["hujan"]["maks_mm_per_5_menit"])
        self.bins.append({"t": self._bin_kini,
                          "sh": np.mean(self._acc["sh"]) if self._acc["sh"] else np.nan,
                          "dp": np.mean(self._acc["dp"]) if self._acc["dp"] else np.nan,
                          "hujan": hujan, "hujan_dipotong": self._acc["hujan"] > hujan})
        self.api = self.api * K_API + hujan
        self._acc = {"sh": [], "dp": [], "hujan": 0.0}

    def _evaluasi_ml(self) -> dict:
        b = pd.DataFrame(self.bins)
        for k in ("sh", "dp"):
            b[k] = b[k].interpolate(limit=3, limit_area="inside")        # celah <= 15 menit
        now = b.iloc[-1]
        jam_riwayat = len(b) / PER_JAM
        out = {"moist_shallow_rel": None if pd.isna(now["sh"]) else round(float(now["sh"]), 2),
               "moist_deep_rel": None if pd.isna(now["dp"]) else round(float(now["dp"]), 2),
               "rain_1h_mm": round(float(b["hujan"].tail(PER_JAM).sum()), 2),
               "rain_3h_mm": round(float(b["hujan"].tail(3 * PER_JAM).sum()), 2),
               "rain_24h_mm": round(float(b["hujan"].tail(24 * PER_JAM).sum()), 2),
               "api": round(self.api, 3), "jam_riwayat": round(jam_riwayat, 2),
               "hujan_dipotong": bool(now["hujan_dipotong"]), "ml_siap": False}
        if len(b) <= PER_JAM:
            out["ml_catatan"] = f"ML menunggu 1 jam data ({len(b) * 5} menit terkumpul)"
            return out
        lalu = b.iloc[-1 - PER_JAM]
        fitur = {"moist_shallow_rel": now["sh"], "moist_deep_rel": now["dp"],
                 "d_shallow_1h": now["sh"] - lalu["sh"], "d_deep_1h": now["dp"] - lalu["dp"],
                 "api": self.api, "rain_1h": out["rain_1h_mm"], "rain_3h": out["rain_3h_mm"],
                 "rain_24h": out["rain_24h_mm"]}
        if any(pd.isna(v) for v in fitur.values()):
            out["ml_catatan"] = "data kelembapan kosong/rusak dalam 1 jam terakhir"
            return out
        out.update(self.model.dari_fitur(fitur))
        out["ml_siap"] = True
        out["d_shallow_1h"], out["d_deep_1h"] = round(float(fitur["d_shallow_1h"]), 2), round(float(fitur["d_deep_1h"]), 2)
        return out

    # --- utama --------------------------------------------------------------------
    def push(self, row: dict) -> dict:
        ts = pd.Timestamp(row["timestamp"])
        b = ts.floor("5min")
        self.baru_dievaluasi = False
        if self._bin_kini is None:
            self._bin_kini = b
        elif b > self._bin_kini:
            self._tutup_bin()
            for g in pd.date_range(self._bin_kini + LANGKAH, b - LANGKAH, freq="5min"):   # celah: data tidak masuk
                self.bins.append({"t": g, "sh": np.nan, "dp": np.nan, "hujan": 0.0, "hujan_dipotong": False})
                self.api *= K_API
            self._bin_kini = b
            self.hasil_ml = self._evaluasi_ml()
            self.hasil_imu = self.imu.evaluasi(ts)
            self.baru_dievaluasi = True

        sh, raw_sh = self._kebasahan(row, "dangkal")
        dp, raw_dp = self._kebasahan(row, "dalam")
        if sh is not None:
            self._acc["sh"].append(sh)
        if dp is not None:
            self._acc["dp"].append(dp)
        self._acc["hujan"] += self._hujan(row)
        self.imu.push(ts, row)
        return self._keputusan(ts, row, raw_sh and raw_dp)

    def _keputusan(self, ts, row, pakai_raw: bool) -> dict:
        ml, imu = self.hasil_ml or {}, self.hasil_imu or {}
        alasan, catatan = [], []
        ml_now = ml.get("status_sekarang") if ml.get("ml_siap") else None
        ml_60 = ml.get("status_60_menit") if ml.get("ml_siap") else None
        if ml_now and ml_now != "AMAN":
            alasan.append(f"ML: tanah {ml['moist_shallow_rel']:.0f}/{ml['moist_deep_rel']:.0f}, "
                          f"hujan 24 jam {ml['rain_24h_mm']} mm -> {ml_now} ({ml['yakin_sekarang']}%)")
        imu_status = imu.get("imu_status", "AMAN")
        alasan += imu.get("imu_alasan", [])

        dinamis = terparah(ml_now or "AMAN", imu_status)
        naik_dari_aman = self.cfg["lanskap"]["naikkan_dari_aman"]
        final = fuse_status(dinamis, self.skor_lanskap) if (dinamis != "AMAN" or naik_dari_aman) else dinamis
        if final != dinamis:
            alasan.append(f"dinaikkan Data Lanskap (skor {self.skor_lanskap:.2f}, "
                          f"{static_score_to_level(self.skor_lanskap)})")
        prak = terparah(ml_60 or "AMAN", imu_status)
        prak = fuse_status(prak, self.skor_lanskap) if (prak != "AMAN" or naik_dari_aman) else prak
        final_mentah = final
        final, ditahan = self.penahan_final.saring(ts, final)
        prak, _ = self.penahan_prak.saring(ts, prak)
        if ditahan:
            alasan.append(f"masih {final}: kondisi baru {final_mentah}, status turun setelah "
                          f"{int(self.penahan_final.tahan.total_seconds() // 60)} menit stabil")

        if not pakai_raw:
            catatan.append("kalibrasi tanah node belum diisi (memakai persen firmware)")
        for k in ("ml_catatan",):
            if ml.get(k):
                catatan.append(ml[k])
        if ml.get("jam_riwayat", 0) < 24 and ml:
            catatan.append(f"riwayat {ml.get('jam_riwayat', 0):.1f}/24 jam (hujan 24 jam belum lengkap)")
        if ml.get("hujan_dipotong"):
            catatan.append("hujan 5 menit tidak wajar (dipotong), cek rain gauge")
        if imu.get("imu_catatan"):
            catatan.append(imu["imu_catatan"])
        if imu.get("tilt_dev_deg") is not None and imu["tilt_dev_deg"] >= 5:
            catatan.append(f"posisi node bergeser {imu['tilt_dev_deg']} deg dari awal: cek pemasangan")

        return {
            "timestamp": ts, "sensor_log_id": self.kode,
            "final_status": final, "dynamic_status": dinamis,
            "hydro_ml_status": ml_now, "forecast_status": prak, "imu_status": imu_status,
            "rf_status": ml_now, "rf_confidence": ml.get("yakin_sekarang"),
            "forecast_confidence": ml.get("yakin_60_menit"),
            "composite_risk_index": composite_risk_index(dinamis, self.skor_lanskap),
            "static_score": round(self.skor_lanskap, 4),
            "moist_shallow_rel": ml.get("moist_shallow_rel"), "moist_deep_rel": ml.get("moist_deep_rel"),
            "rain_1h_mm": ml.get("rain_1h_mm"), "rain_24h_mm": ml.get("rain_24h_mm"),
            "tilt_rate_deg_h": imu.get("tilt_rate_deg_h"), "tilt_dev_deg": imu.get("tilt_dev_deg"),
            "reasons": "; ".join(alasan), "data_quality": "; ".join(catatan),
            "peluang_sekarang": ml.get("peluang_sekarang"), "peluang_60_menit": ml.get("peluang_60_menit"),
            "baru_dievaluasi": self.baru_dievaluasi,
        }
