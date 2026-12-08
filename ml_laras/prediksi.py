#!/usr/bin/env python3
"""
prediksi.py -- memakai model LARAS-S untuk data sensor LARAS (atau data USGS untuk uji).

Input  : tabel data mentah satu node dengan kolom
           timestamp, moisture_percent, moisture_percent_deep, rainfall_mm
         + kalibrasi tanah (format sama dengan data/calibration_local.json pipeline lama):
           {"shallow": {"dry": .., "wet": ..}, "deep": {"dry": .., "wet": ..}, "rain_mode": "cumulative"}
Output : status sekarang, status 60 menit lagi, dan tingkat keyakinan model (%).

Contoh (uji cepat dengan data USGS BALT1):
  python prediksi.py --demo
"""
from __future__ import annotations

import argparse
import json
import os

import joblib
import numpy as np
import pandas as pd

import fitur

HERE = os.path.dirname(os.path.abspath(__file__))


class LarasS:
    def __init__(self, folder_model: str = os.path.join(HERE, "models")):
        self.meta = json.load(open(os.path.join(folder_model, "laras_s_meta.json"), encoding="utf-8"))
        self.fitur = self.meta["fitur"]
        self.m_now = joblib.load(os.path.join(folder_model, "laras_s_sekarang.pkl"))
        self.m_60 = joblib.load(os.path.join(folder_model, "laras_s_60menit.pkl"))
        for m in (self.m_now, self.m_60):          # 1 sampel per prediksi: paralel malah lambat di Pi
            if hasattr(m, "n_jobs"):
                m.n_jobs = 1

    def dari_fitur(self, fitur_baris: dict) -> dict:
        """Prediksi dari 8 fitur yang sudah dihitung (dipakai runtime Pi).
        Mengembalikan status + peluang tiap kelas untuk 'sekarang' dan '60 menit'."""
        x = pd.DataFrame([{k: float(fitur_baris[k]) for k in self.fitur}])
        out = {}
        for kunci, m in (("sekarang", self.m_now), ("60_menit", self.m_60)):
            p = m.predict_proba(x)[0]
            k = int(np.argmax(p))
            out[f"status_{kunci}"] = str(m.classes_[k])
            out[f"yakin_{kunci}"] = round(float(p[k]) * 100, 1)
            out[f"peluang_{kunci}"] = {str(c): round(float(v), 3) for c, v in zip(m.classes_, p)}
        return out

    @staticmethod
    def siapkan(df: pd.DataFrame, kalibrasi: dict) -> pd.DataFrame:
        """Data mentah (berapa pun frekuensinya) -> grid 5 menit + 7 fitur."""
        d = df.copy()
        d["timestamp"] = pd.to_datetime(d["timestamp"])
        d = d.sort_values("timestamp").set_index("timestamp")
        if kalibrasi.get("rain_mode", "incremental") == "cumulative":
            hujan = d["rainfall_mm"].diff().clip(lower=0).fillna(0.0)    # counter total -> per bacaan
        else:
            hujan = d["rainfall_mm"].fillna(0.0)
        g = pd.DataFrame({
            "shallow": d["moisture_percent"].resample("5min").mean(),
            "deep": d["moisture_percent_deep"].resample("5min").mean(),
            "rain_5min": hujan.resample("5min").sum(),
        })
        g[["shallow", "deep"]] = g[["shallow", "deep"]].interpolate(limit=3, limit_area="inside")
        g["moist_shallow_rel"] = fitur.kebasahan_relatif(g["shallow"], kalibrasi["shallow"]["dry"],
                                                         kalibrasi["shallow"]["wet"])
        g["moist_deep_rel"] = fitur.kebasahan_relatif(g["deep"], kalibrasi["deep"]["dry"], kalibrasi["deep"]["wet"])
        g = fitur.tambah_fitur_hujan(g)
        g = fitur.tambah_tren_kelembapan(g)
        return g.reset_index()

    def prediksi(self, df: pd.DataFrame, kalibrasi: dict) -> dict:
        """Status untuk baris 5 menit TERAKHIR. Butuh minimal 1 jam data (untuk tren kelembapan);
        idealnya 24 jam (untuk hujan 24 jam)."""
        g = self.siapkan(df, kalibrasi).dropna(subset=self.fitur)
        if g.empty:
            return {"status": None, "alasan": "data belum cukup (butuh >= 1 jam data lengkap)"}
        x = g[self.fitur].iloc[[-1]].astype(float)
        out = {"waktu": str(g["timestamp"].iloc[-1]), "fitur": x.iloc[0].round(2).to_dict()}
        for kunci, m in (("sekarang", self.m_now), ("60_menit", self.m_60)):
            p = m.predict_proba(x)[0]
            k = int(np.argmax(p))
            out[f"status_{kunci}"] = str(m.classes_[k])
            out[f"yakin_{kunci}"] = round(float(p[k]) * 100, 1)
        jam_data = (g["timestamp"].iloc[-1] - g["timestamp"].iloc[0]).total_seconds() / 3600
        if jam_data < 24:
            out["catatan"] = f"riwayat baru {jam_data:.1f} jam; hujan 24 jam belum lengkap"
        return out


def demo():
    """Ambil 2 hari data BALT1-hulu, ubah ke format LARAS, lalu prediksi tiap 6 jam."""
    raw = pd.read_csv(os.path.join(HERE, "data", fitur.LOKASI["BALT1"]["file"]), skiprows=9,
                      encoding="utf-8-sig", na_values=["NAN"])
    raw.columns = ["timestamp"] + fitur.LOKASI["BALT1"]["kolom"]
    raw["timestamp"] = pd.to_datetime(raw["timestamp"], format="%m/%d/%Y %H:%M")
    lar = pd.DataFrame({"timestamp": raw["timestamp"], "moisture_percent": raw["SM4"] * 100,
                        "moisture_percent_deep": raw["SM3"] * 100, "rainfall_mm": raw["rain_5min"]})
    (r_sh, s_sh) = (r_dp, s_dp) = fitur.titik_kalibrasi("BALT1")   # Collins dkk. 2026 Tabel 4
    kal = {"shallow": {"dry": r_sh * 100, "wet": s_sh * 100},      # titik kering & jenuh (θr, θs lab)
           "deep": {"dry": r_dp * 100, "wet": s_dp * 100},
           "rain_mode": "incremental"}
    model = LarasS()
    for akhir in pd.date_range("2022-12-31 00:00", "2023-01-01 12:00", freq="6h"):
        potong = lar[(lar["timestamp"] > akhir - pd.Timedelta(hours=24)) & (lar["timestamp"] <= akhir)]
        r = model.prediksi(potong, kal)
        print(f"{akhir:%d/%m %H:%M}  sekarang {r['status_sekarang']:8s} ({r['yakin_sekarang']:5.1f}%)  "
              f"60 menit lagi {r['status_60_menit']:8s} ({r['yakin_60_menit']:5.1f}%)  "
              f"hujan 24 jam {r['fitur']['rain_24h']:.1f} mm")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--demo", action="store_true")
    if ap.parse_args().demo:
        demo()
    else:
        ap.print_help()
