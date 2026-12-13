#!/usr/bin/env python3
"""
uji_derau_imu.py -- menentukan apakah ambang kemiringan Uchimura bisa dipakai pada MPU6050 node LARAS.

Cara uji: pasang node di tempat DIAM (meja/tiang kokoh) minimal 24 jam, data tetap mengalir ke Supabase.
Lalu jalankan salah satu:
  python pi/uji_derau_imu.py --db --node NODE-01 --jam 24        (env LARAS_DB_URL)
  python pi/uji_derau_imu.py --csv data_diam.csv                 (kolom: timestamp, ax, ay, az / pitch, roll)

Alat ini menghitung "laju kemiringan" persis seperti pipeline (regresi 60 menit, tiap 5 menit).
Karena node diam, semua laju yang terbaca adalah DERAU. Ambang yang dipakai harus di atas derau itu.
"""
from __future__ import annotations

import argparse
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
sys.path.insert(0, HERE)

import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402

from laras_s_runtime import PelacakIMU, muat_konfigurasi  # noqa: E402


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--csv")
    p.add_argument("--db", action="store_true")
    p.add_argument("--node", default="NODE-01")
    p.add_argument("--jam", type=int, default=24)
    a = p.parse_args()
    cfg = muat_konfigurasi()["imu"]

    if a.db:
        import psycopg2
        import psycopg2.extras
        conn = psycopg2.connect(os.environ["LARAS_DB_URL"])
        cur = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
        cur.execute("SELECT timestamp, ax, ay, az, pitch, roll FROM sensor_data WHERE UPPER(sensor_log_id) = %s "
                    "AND timestamp >= (SELECT MAX(timestamp) FROM sensor_data WHERE UPPER(sensor_log_id) = %s) "
                    "- make_interval(hours => %s) ORDER BY timestamp", (a.node.upper(), a.node.upper(), a.jam))
        df = pd.DataFrame(cur.fetchall())
    else:
        df = pd.read_csv(a.csv)
    if df.empty:
        raise SystemExit("Tidak ada data.")
    df["timestamp"] = pd.to_datetime(df["timestamp"])
    jam = (df["timestamp"].iloc[-1] - df["timestamp"].iloc[0]).total_seconds() / 3600
    print(f"{len(df)} bacaan, {jam:.1f} jam")
    if jam < 12:
        print("PERINGATAN: kurang dari 12 jam, hasil belum bisa dipercaya (idealnya >= 24 jam).")

    imu = PelacakIMU(cfg, None)
    laju, langkah_berikut = [], None
    for r in df.to_dict("records"):
        ts = pd.Timestamp(r["timestamp"])
        imu.push(ts, r)
        if langkah_berikut is None:
            langkah_berikut = ts.floor("5min") + pd.Timedelta(minutes=5)
        if ts >= langkah_berikut:
            langkah_berikut = ts.floor("5min") + pd.Timedelta(minutes=5)
            v = imu.evaluasi(ts)["tilt_rate_deg_h"]
            if v is not None:
                laju.append(v)
    if not laju:
        raise SystemExit("Laju belum bisa dihitung (data IMU kosong / kurang dari 1 jam).")
    laju = np.array(laju)
    p50, p99, mx = np.percentile(laju, 50), np.percentile(laju, 99), laju.max()
    print(f"Laju kemiringan saat DIAM (derau): median {p50:.4f} | persentil 99 {p99:.4f} | maks {mx:.4f} deg/jam")
    print(f"Bacaan IMU tidak valid (guncangan / I2C): {imu.n_tidak_valid}")
    for nama, kunci in (("WASPADA", "waspada_deg_per_jam"), ("BAHAYA", "bahaya_deg_per_jam")):
        th = cfg[kunci]
        palsu = (laju >= th).mean() * 100
        print(f"  {nama:8s} {th} deg/jam -> {palsu:.1f}% evaluasi melewati ambang saat diam", end="")
        print("  OK" if mx < th else "  TERLALU PEKA")
    saran = round(float(mx) * 1.5, 3)
    if mx >= cfg["waspada_deg_per_jam"]:
        print(f"\nSaran: derau sensor ini lebih besar dari 0,01 deg/jam (batas kewaspadaan Uchimura).\n"
              f"  Ubah konfigurasi.json -> imu.waspada_deg_per_jam menjadi {saran} (1,5 x derau maksimum),\n"
              f"  dan catat di laporan bahwa batas WASPADA kemiringan disesuaikan dengan derau sensor.")
        if saran >= cfg["bahaya_deg_per_jam"]:
            print("  Derau bahkan mendekati batas BAHAYA 0,1 deg/jam: periksa pemasangan MPU6050 (getaran kabel, "
                  "tiang goyang) sebelum memakai jalur IMU.")
    else:
        print("\nAmbang Uchimura bisa dipakai apa adanya.")


if __name__ == "__main__":
    main()
