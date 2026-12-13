#!/usr/bin/env python3
"""
laras_s_pipeline.py -- pipeline AI LARAS-S di Raspberry Pi (pengganti 4_ai_pipeline_new.py).

Mode:
  python pi/laras_s_pipeline.py --mode db                 # realtime: baca sensor_data Supabase, tulis status
        env LARAS_DB_URL=postgresql://...  (sama dengan bridge)
        --dry-run : hitung tanpa menulis ke database   --once : proses riwayat lalu keluar
  python pi/laras_s_pipeline.py --mode csv --csv data.csv  # uji dengan file CSV (kolom = sensor_data)
  python pi/laras_s_pipeline.py --mode replay --lokasi BALT1 --node hulu
        # putar ulang badai USGS lewat pipeline LENGKAP (kalibrasi, ML, IMU, Data Lanskap)
        # --skor-lanskap 0.7  --gerak-jam 30  --sql demo.sql  (lihat README)

Yang ditulis ke database (mode db) -- kolom sudah ada sejak migrasi lama, tidak perlu migrasi baru:
  ai_predictions (1 baris per sensor_data.id) dan sensor_data.status / forecast_status.
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import time
from collections import Counter
from datetime import datetime

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
sys.path.insert(0, HERE)

import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402

import lanskap  # noqa: E402
from laras_s_runtime import NodeLarasS, muat_konfigurasi  # noqa: E402
from prediksi import LarasS  # noqa: E402

MODEL_VERSION = "laras-s-1.0|rf8|imu-uchimura"
KOLOM_PREDIKSI = ["sensor_log_id", "timestamp", "final_status", "composite_risk_index", "dynamic_status",
                  "hydro_ml_status", "imu_status", "rf_status", "rf_confidence", "forecast_status",
                  "forecast_confidence", "moist_shallow_rel", "moist_deep_rel", "rain_1h_mm", "rain_24h_mm",
                  "tilt_rate_deg_h", "tilt_dev_deg", "static_score", "reasons", "data_quality"]


class Pipeline:
    def __init__(self, cfg: dict, peta_lanskap: dict, folder_ref: str):
        self.cfg, self.peta = cfg, peta_lanskap
        self.model = LarasS()
        self.node: dict[str, NodeLarasS] = {}
        self.folder_ref = folder_ref
        self.status_terakhir: dict = {}

    def unit(self, kode):
        if kode not in self.node:
            skor = lanskap.skor_untuk(self.peta, kode)
            self.node[kode] = NodeLarasS(kode, self.model, self.cfg, skor, self.folder_ref)
            kal = "terisi" if self.node[kode].kal.get("dangkal", {}).get("kering_raw") is not None else "BELUM DIISI"
            print(f"[NODE {kode}] skor Data Lanskap {skor:.3f} | kalibrasi tanah {kal}")
        return self.node[kode]

    def perbarui_lanskap(self, peta: dict):
        self.peta = peta
        for kode, n in self.node.items():
            baru = lanskap.skor_untuk(peta, kode)
            if abs(baru - n.skor_lanskap) > 1e-9:
                print(f"[LANSKAP] {kode}: skor {n.skor_lanskap:.3f} -> {baru:.3f}")
                n.skor_lanskap = baru

    def proses(self, row: dict, cetak: bool = True) -> dict:
        kode = row.get("sensor_log_id")
        kode = None if kode is None or (isinstance(kode, float) and np.isnan(kode)) else str(kode).upper()
        res = self.unit(kode).push(row)
        res["id"] = row.get("id")
        kini = (res["final_status"], res["forecast_status"])
        berubah = self.status_terakhir.get(kode) != kini
        self.status_terakhir[kode] = kini
        if cetak and berubah:
            print(f"[{res['timestamp']}] {kode}: {res['final_status']:8s} (prakiraan 1 jam {res['forecast_status']})"
                  + (f" | {res['reasons']}" if res["reasons"] else "")
                  + (f"\n      catatan: {res['data_quality']}" if res["data_quality"] and berubah else ""))
        return res


def dilewati(row: dict, awalan) -> bool:
    log_id = str(row.get("sensor_log_id") or "").upper()
    return bool(awalan) and log_id.startswith(tuple(awalan))


def ringkas(df: pd.DataFrame):
    if df.empty:
        return
    print("\n=== RINGKASAN ===")
    for kol in ("final_status", "forecast_status", "hydro_ml_status", "imu_status"):
        print(f"  {kol:16s}: {dict(Counter(df[kol].fillna('belum siap')))}")


# ---------------------------------------------------------------------------
# Mode CSV
# ---------------------------------------------------------------------------
def jalankan_csv(a, cfg):
    df = pd.read_csv(a.csv)
    df["timestamp"] = pd.to_datetime(df["timestamp"])
    df = df.sort_values("timestamp").reset_index(drop=True)
    pipe = Pipeline(cfg, lanskap.peta_skor(a.lanskap_csv), a.folder_referensi)
    hasil = [pipe.proses(r, cetak=not a.diam) for r in df.to_dict("records")
             if not dilewati(r, cfg["lewati_awalan_sensor_log_id"])]
    out = pd.DataFrame(hasil)
    out.to_csv(a.output, index=False)
    ringkas(out)
    print(f"\n[SIMPAN] {len(out)} baris -> {a.output}")


# ---------------------------------------------------------------------------
# Mode replay: badai USGS -> format sensor LARAS -> pipeline lengkap
# ---------------------------------------------------------------------------
KAL_DEMO = {"dangkal": {"kering_raw": 3200, "jenuh_raw": 1400}, "dalam": {"kering_raw": 3150, "jenuh_raw": 1380}}


def buat_data_replay(lokasi: str, sisi: str, gerak_jam: float | None, derau_deg: float = 0.005,
                     seed: int = 7, mm_per_tip: float = 0.4) -> pd.DataFrame:
    """Data USGS 5-menit -> baris seperti sensor_data LARAS (ADC mentah, counter tip, IMU mentah)."""
    import fitur
    info = fitur.LOKASI[lokasi]
    node = info["node"][f"{lokasi}-{sisi}"]
    raw = pd.read_csv(os.path.join(os.path.dirname(HERE), "data", info["file"]), skiprows=9,
                      encoding="utf-8-sig", na_values=["NAN"])
    raw.columns = ["timestamp"] + info["kolom"]
    raw["timestamp"] = pd.to_datetime(raw["timestamp"], format="%m/%d/%Y %H:%M")
    rng = np.random.default_rng(seed)
    out = pd.DataFrame({"timestamp": raw["timestamp"], "sensor_log_id": "REPLAY"})
    for sensor, kol in (("dangkal", node["shallow"]), ("dalam", node["deep"])):
        s = raw[kol].interpolate(limit=3, limit_area="inside")
        tr, ts = fitur.titik_kalibrasi(lokasi)
        rel = ((s - tr) / (ts - tr)).clip(0, 1)                          # 0 kering .. 1 jenuh
        k = KAL_DEMO[sensor]
        out[f"moisture_raw_{sensor}"] = (k["kering_raw"] - rel * (k["kering_raw"] - k["jenuh_raw"])).round()
        out[f"kelembapan_{sensor}"] = (rel * 100).clip(0, 100).round(2)
    # seperti penakar LARAS: ember baru menjungkit tiap terisi mm_per_tip (sisa < 1 tip menunggu hujan berikutnya)
    out["rain_tips_total"] = np.floor(raw["rain_5min"].fillna(0).cumsum() / mm_per_tip + 1e-9).astype(int)
    out["rainfall_mm"] = out["rain_tips_total"].diff().fillna(out["rain_tips_total"].iloc[0]) * mm_per_tip
    jam = (out["timestamp"] - out["timestamp"].iloc[0]).dt.total_seconds() / 3600
    pitch = 2.0 + rng.normal(0, derau_deg, len(out))                  # node diam + derau sensor
    if gerak_jam is not None:                                          # simulasi rayapan 0,5 deg/jam
        pitch = pitch + np.clip(jam - gerak_jam, 0, None) * 0.5
    roll = -1.0 + rng.normal(0, derau_deg, len(out))
    p, r = np.radians(pitch), np.radians(roll)
    g = 16384
    out["ax"] = (-np.sin(p) * g).round()
    out["ay"] = (np.cos(p) * np.sin(r) * g).round()
    out["az"] = (np.cos(p) * np.cos(r) * g).round()
    out["pitch"], out["roll"] = pitch.round(2), roll.round(2)
    pz = fitur.PIEZO_LOKASI[lokasi]
    hp = raw[pz[0]] + pz[1] if pz else pd.Series(0.0, index=raw.index)
    out["_label_piezometer"] = fitur.label_tekanan(hp)
    return out


def jalankan_replay(a, cfg):
    cfg = json.loads(json.dumps(cfg))
    cfg["node"]["REPLAY"] = KAL_DEMO
    peta = {"REPLAY": a.skor_lanskap, None: a.skor_lanskap}
    df = buat_data_replay(a.lokasi, a.node, a.gerak_jam, a.imu_derau, mm_per_tip=cfg["hujan"]["mm_per_tip"])
    if a.mulai or a.selesai:
        df = df[(df["timestamp"] >= (a.mulai or "1900")) & (df["timestamp"] <= (a.selesai or "2100"))]
    ref = os.path.join(a.folder_referensi, "imu_referensi_REPLAY.json")
    if os.path.exists(ref):
        os.remove(ref)
    pipe = Pipeline(cfg, peta, a.folder_referensi)
    print(f"Replay {a.lokasi}-{a.node}: {len(df)} langkah 5 menit, skor Data Lanskap {a.skor_lanskap}"
          + (f", simulasi lereng bergerak mulai jam ke-{a.gerak_jam}" if a.gerak_jam is not None else ""))
    hasil = []
    for r in df.to_dict("records"):
        res = pipe.proses(r, cetak=not a.diam)
        res["label_piezometer"] = r["_label_piezometer"]
        hasil.append(res)
    out = pd.DataFrame(hasil)
    out.to_csv(a.output, index=False)
    ringkas(out)
    siap = out[out["hydro_ml_status"].notna() & out["label_piezometer"].notna()]
    if not siap.empty:
        cocok = (siap["hydro_ml_status"] == siap["label_piezometer"]).mean()
        print(f"  ML 'sekarang' sama dengan label piezometer: {cocok:.1%} dari {len(siap)} langkah"
              " (data ini juga dipakai saat latih, jadi angka ini BUKAN ukuran akurasi; lihat hasil/ringkasan.md)")
    out["jam"] = out["timestamp"].dt.floor("6h")
    print("\nStatus per 6 jam (terparah):")
    urut = {"AMAN": 0, "WASPADA": 1, "BAHAYA": 2}
    for t, g in out.groupby("jam"):
        f = max(g["final_status"], key=urut.get)
        lb = max(g["label_piezometer"].dropna(), key=urut.get, default="-")
        print(f"  {t:%d/%m %H:%M}  LARAS-S {f:8s}  piezometer {lb:8s}  hujan 6 jam "
              f"{df[(df['timestamp'] >= t) & (df['timestamp'] < t + pd.Timedelta(hours=6))]['rainfall_mm'].sum():6.1f} mm")
    print(f"\n[SIMPAN] {len(out)} baris -> {a.output}")
    if a.sql:
        tulis_sql_demo(df, out, a)


def tulis_sql_demo(df: pd.DataFrame, out: pd.DataFrame, a):
    """File SQL (TIDAK dijalankan otomatis) untuk menampilkan hasil replay di web."""
    geser = pd.Timestamp.now().floor("min") - df["timestamp"].iloc[-1]
    baris = []
    for (_, s), (_, r) in zip(df.iterrows(), out.iterrows()):
        ts = (s["timestamp"] + geser).strftime("%Y-%m-%d %H:%M:%S")
        v = lambda x: "NULL" if x is None or (isinstance(x, float) and np.isnan(x)) else (  # noqa: E731
            f"'{x}'" if isinstance(x, str) else str(x))
        baris.append(f"((SELECT id FROM sensor_nodes WHERE UPPER(node_code) = '{a.sql_node.upper()}'), '{ts}', "
                     f"'DEMO-REPLAY', {v(s['moisture_raw_dangkal'])}, {v(s['moisture_raw_dalam'])}, "
                     f"{v(s['kelembapan_dangkal'])}, {v(s['kelembapan_dalam'])}, {v(s['rainfall_mm'])}, "
                     f"{int(s['rain_tips_total'])}, {v(s['ax'])}, {v(s['ay'])}, {v(s['az'])}, "
                     f"{v(s['pitch'])}, {v(s['roll'])}, '{r['final_status']}', '{r['forecast_status']}')")
    with open(a.sql, "w", encoding="utf-8") as f:
        f.write("-- LARAS-S: data DEMO hasil replay badai USGS (status dihitung AI LARAS-S, bukan diisi tangan)\n"
                "-- PERINGATAN: n8n membaca data terbaru tiap node. Kalau baris terakhir berstatus WASPADA/BAHAYA,\n"
                "--             n8n AKAN MENGIRIM WhatsApp ke kader (dan warga bila tidak dibalas).\n"
                "--             Matikan workflow n8n dulu sebelum menjalankan file ini.\n"
                "-- sensor_log_id = 'DEMO-REPLAY' -> dilewati pipeline AI (status tidak ditimpa).\n"
                "-- Hapus setelah selesai: DELETE FROM sensor_data WHERE sensor_log_id = 'DEMO-REPLAY';\n"
                "INSERT INTO sensor_data (node_id, timestamp, sensor_log_id, moisture_raw_dangkal, moisture_raw_dalam,\n"
                "  kelembapan_dangkal, kelembapan_dalam, rainfall_mm, rain_tips_total, ax, ay, az, pitch, roll,\n"
                "  status, forecast_status) VALUES\n" + ",\n".join(baris) + ";\n")
    print(f"[SQL] {len(baris)} baris demo -> {a.sql} (belum dijalankan; baca peringatan di kepala file)")


# ---------------------------------------------------------------------------
# Mode database (Raspberry Pi, realtime)
# ---------------------------------------------------------------------------
def _py(v):
    if v is None:
        return None
    if hasattr(v, "item"):
        v = v.item()
    if isinstance(v, float) and v != v:
        return None
    if isinstance(v, pd.Timestamp):
        return v.to_pydatetime()
    return v


def tulis_hasil(cur, res: dict, kolom: list[str]):
    nilai = [_py(res.get(c)) for c in kolom]
    semua = ["sensor_data_id"] + kolom + ["model_version"]
    cur.execute(
        f"INSERT INTO ai_predictions ({','.join(semua)}) VALUES ({','.join(['%s'] * len(semua))}) "
        f"ON CONFLICT (sensor_data_id) DO UPDATE SET " + ", ".join(f"{c}=EXCLUDED.{c}" for c in kolom + ["model_version"]),
        [int(res["id"])] + nilai + [MODEL_VERSION])
    cur.execute("UPDATE sensor_data SET status=%s, forecast_status=%s WHERE id=%s",
                (res["final_status"], res["forecast_status"], int(res["id"])))


def jalankan_db(a, cfg):
    import psycopg2
    import psycopg2.extras
    url = os.environ.get("LARAS_DB_URL")
    if not url:
        raise SystemExit("[ERROR] isi env LARAS_DB_URL dulu (sama dengan .env bridge)")

    def sambung():
        c = psycopg2.connect(url, connect_timeout=15, keepalives=1, keepalives_idle=30,
                             keepalives_interval=10, keepalives_count=3)
        c.autocommit = True
        return c, c.cursor(cursor_factory=psycopg2.extras.RealDictCursor)

    conn, cur = sambung()
    cur.execute("SELECT column_name FROM information_schema.columns WHERE table_name='ai_predictions'")
    ada = {r["column_name"] for r in cur.fetchall()}
    if not ada and not a.dry_run:
        raise SystemExit("[ERROR] tabel ai_predictions belum ada (jalankan migrasi lama db/001_migrasi_laras.sql)")
    kolom = [c for c in KOLOM_PREDIKSI if c in ada] if ada else KOLOM_PREDIKSI
    hilang = [c for c in KOLOM_PREDIKSI if ada and c not in ada]
    if hilang:
        print(f"[INFO] kolom ai_predictions tidak ada, tidak ditulis: {hilang}")

    peta = lanskap.baca_dari_db(cur)
    print("[LANSKAP] skor: " + ", ".join(f"{k or 'cadangan'}={v:.3f}" for k, v in peta.items()))
    pipe = Pipeline(cfg, peta, a.folder_referensi)
    awalan = cfg["lewati_awalan_sensor_log_id"]

    # Riwayat: 25 jam terakhir (hujan 24 jam + tren 1 jam) supaya status langsung bermakna saat start
    cur.execute("SELECT * FROM sensor_data WHERE timestamp >= (SELECT MAX(timestamp) FROM sensor_data) "
                "- make_interval(hours => %s) ORDER BY timestamp, id", (a.jam_riwayat,))
    riwayat = cur.fetchall()
    sudah = set()
    if riwayat and not a.dry_run:
        cur.execute("SELECT sensor_data_id FROM ai_predictions WHERE sensor_data_id = ANY(%s)",
                    ([int(r["id"]) for r in riwayat],))
        sudah = {int(r["sensor_data_id"]) for r in cur.fetchall()}
    id_terakhir, n_tulis = 0, 0
    for row in riwayat:
        id_terakhir = max(id_terakhir, int(row["id"]))
        if dilewati(row, awalan):
            continue
        res = pipe.proses(row, cetak=False)
        if not a.dry_run and int(row["id"]) not in sudah:
            tulis_hasil(cur, res, kolom)
            n_tulis += 1
    print(f"[RIWAYAT] {len(riwayat)} baris ({a.jam_riwayat} jam) diproses, {n_tulis} hasil baru ditulis")
    if a.once:
        return

    poll = ("SELECT s.* FROM sensor_data s WHERE (s.id > %s OR s.timestamp >= "
            "(now() AT TIME ZONE 'Asia/Jakarta') - interval '2 hours') "
            "AND NOT EXISTS (SELECT 1 FROM ai_predictions p WHERE p.sensor_data_id = s.id) "
            "ORDER BY s.timestamp, s.id")
    terlihat = {int(r["id"]) for r in riwayat}
    lanskap_terakhir, jeda = time.monotonic(), 5
    print(f"[LOOP] cek data baru tiap {a.poll_detik} dtk (Ctrl+C berhenti)")
    while True:
        try:
            cur.execute(poll, (id_terakhir,))
            for row in cur.fetchall():
                rid = int(row["id"])
                if rid in terlihat:
                    continue
                terlihat.add(rid)
                id_terakhir = max(id_terakhir, rid)
                if dilewati(row, awalan):
                    continue
                res = pipe.proses(row)
                if not a.dry_run:
                    try:
                        tulis_hasil(cur, res, kolom)
                    except psycopg2.DatabaseError as e:
                        if isinstance(e, (psycopg2.OperationalError, psycopg2.InterfaceError)):
                            terlihat.discard(rid)
                            raise
                        print(f"[ERROR TULIS] id {rid}: {str(e).strip()[:200]}")
            if len(terlihat) > 50000:
                terlihat = {id_terakhir}
            if time.monotonic() - lanskap_terakhir >= cfg["lanskap"]["baca_ulang_detik"]:
                lanskap_terakhir = time.monotonic()
                pipe.perbarui_lanskap(lanskap.baca_dari_db(cur))
            jeda = 5
        except (psycopg2.OperationalError, psycopg2.InterfaceError) as e:
            print(f"[KONEKSI] {str(e).strip()[:150]} -> sambung ulang {jeda} dtk")
            time.sleep(jeda)
            jeda = min(jeda * 2, 60)
            try:
                conn.close()
            except Exception:
                pass
            try:
                conn, cur = sambung()
                print("[KONEKSI] tersambung lagi")
            except psycopg2.Error:
                pass
            continue
        time.sleep(a.poll_detik)


def main():
    p = argparse.ArgumentParser(description="Pipeline AI LARAS-S")
    p.add_argument("--mode", choices=["db", "csv", "replay"], default="replay")
    p.add_argument("--konfigurasi", default=os.path.join(HERE, "konfigurasi.json"))
    p.add_argument("--folder-referensi", default=os.path.join(HERE, "data"))
    p.add_argument("--output", default=os.path.join(HERE, "data", "hasil_pipeline.csv"))
    p.add_argument("--diam", action="store_true", help="jangan cetak tiap perubahan status")
    # csv
    p.add_argument("--csv")
    p.add_argument("--lanskap-csv", help="CSV landscape_assessments (mode csv)")
    # replay
    p.add_argument("--lokasi", default="BALT1", choices=["BALT1", "BALT2", "BALT3"])
    p.add_argument("--node", default="hulu", choices=["hulu", "hilir"])
    p.add_argument("--skor-lanskap", type=float, default=0.0)
    p.add_argument("--gerak-jam", type=float, help="simulasi lereng mulai bergerak di jam ke-N replay")
    p.add_argument("--imu-derau", type=float, default=0.005,
                   help="derau pitch/roll simulasi (deg). Derau ASLI node diukur dengan uji_derau_imu.py")
    p.add_argument("--mulai"), p.add_argument("--selesai")
    p.add_argument("--sql", help="tulis file SQL demo (tidak dijalankan)")
    p.add_argument("--sql-node", default="NODE-01")
    # db
    p.add_argument("--poll-detik", type=float, default=5.0)
    p.add_argument("--jam-riwayat", type=int, default=25)
    p.add_argument("--dry-run", action="store_true")
    p.add_argument("--once", action="store_true")
    a = p.parse_args()
    os.makedirs(a.folder_referensi, exist_ok=True)
    cfg = muat_konfigurasi(a.konfigurasi)
    if not cfg["imu"].get("sudah_uji_derau") and a.mode == "db":
        print("[PERINGATAN] uji derau IMU belum dilakukan (konfigurasi.json imu.sudah_uji_derau = false). "
              "Batas WASPADA 0,01 deg/jam bisa memicu alarm palsu. Jalankan pi/uji_derau_imu.py dulu.")
    print(f"LARAS-S pipeline · mode {a.mode} · {datetime.now():%Y-%m-%d %H:%M}")
    {"db": jalankan_db, "csv": jalankan_csv, "replay": jalankan_replay}[a.mode](a, cfg)


if __name__ == "__main__":
    main()
