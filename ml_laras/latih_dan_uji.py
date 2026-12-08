#!/usr/bin/env python3
"""
latih_dan_uji.py -- melatih dan menguji model LARAS-S dengan data USGS BALT1-3.

Langkah:
  1. Baca 3 lokasi USGS (6 node), buat label dari tekanan air pori (Collins dkk. 2026) dan 8 fitur.
  2. UJI dua cara (tidak pernah menguji dengan data yang dipakai latihan):
       a. per_badai  : 8 badai (Collins dkk. 2026 Tabel 1); latih di 7, uji di 1 (diulang 8x).
                       Data latih dalam 24 jam dari blok uji dibuang = jendela fitur terpanjang
                       (hujan 24 jam), supaya hujan masa uji tidak ikut masuk fitur data latih
                       (blok + jeda: Roberts dkk. 2017, Ecography 40:913-929).
       b. per_lokasi : latih di 2 lokasi, uji di lokasi ke-3 (diulang 3x)
  3. Bandingkan model: pipeline LAMA (RF 10 fitur) vs kandidat BARU.
  4. Pilih model BARU paling sederhana yang F1-nya tidak beda nyata dari yang terbaik
     (aturan one-standard-error, Hastie dkk. Elements of Statistical Learning).
  5. Latih model final dengan semua data, simpan ke models/, tulis laporan ke hasil/.

Pemakaian:
  python latih_dan_uji.py                 # semua (uji + sensitivitas label + model final)
  python latih_dan_uji.py --cepat         # tanpa uji sensitivitas label
"""
from __future__ import annotations

import argparse
import json
import os
import time
import warnings

warnings.filterwarnings("ignore")

import joblib
import numpy as np
import pandas as pd
import sklearn
from sklearn.ensemble import HistGradientBoostingClassifier, RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import confusion_matrix, f1_score, precision_score, recall_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.tree import DecisionTreeClassifier, export_text

import fitur
from fitur import FITUR_BARU, FITUR_LAMA, KELAS

HERE = os.path.dirname(os.path.abspath(__file__))
BUFFER_JAM = 24          # = jendela fitur terpanjang (hujan 24 jam)


# ---------------------------------------------------------------------------
# Kandidat model (urut dari paling sederhana)
# ---------------------------------------------------------------------------
def rf():
    # hyperparameter sama dengan RF lama supaya perbandingan adil
    return RandomForestClassifier(n_estimators=200, max_depth=6, min_samples_leaf=10,
                                  class_weight="balanced", random_state=42, n_jobs=-1)


MODEL = {
    # nama: (pembuat model, daftar fitur, tingkat kerumitan, keterangan)
    "baru_pohon_keputusan": (lambda: DecisionTreeClassifier(max_depth=3, min_samples_leaf=50,
                                                            class_weight="balanced", random_state=42),
                             FITUR_BARU, 1, "1 pohon, maks 3 pertanyaan (bisa dibaca sebagai aturan ambang)"),
    "baru_regresi_logistik": (lambda: make_pipeline(StandardScaler(), LogisticRegression(
                                  class_weight="balanced", max_iter=2000)),
                              FITUR_BARU, 2, "rumus linier berbobot"),
    "baru_random_forest": (rf, FITUR_BARU, 3, "200 pohon, 8 fitur"),
    "baru_gradient_boosting": (lambda: HistGradientBoostingClassifier(
                                   max_depth=4, learning_rate=0.05, max_iter=200,
                                   class_weight="balanced", random_state=42),
                               FITUR_BARU, 4, "pohon bertingkat (boosting)"),
    "lama_random_forest_v3": (rf, FITUR_LAMA, 9, "pipeline lama: RF 10 fitur (tanpa LSTM/MC Dropout)"),
}


# ---------------------------------------------------------------------------
# Pembagian data uji
# ---------------------------------------------------------------------------
def lipatan_per_badai(df: pd.DataFrame):
    """Satu blok = satu badai Collins dkk. 2026 Tabel 1 (dari awal badai itu sampai awal badai
    berikutnya). Blok S1 dimulai dari awal data; blok S8 sampai akhir data."""
    mulai = [pd.Timestamp(t) for t in fitur.BADAI.values()]
    batas = [df["timestamp"].min()] + mulai[1:] + [df["timestamp"].max() + pd.Timedelta(minutes=5)]
    buf = pd.Timedelta(hours=BUFFER_JAM)
    for k, nama in enumerate(fitur.BADAI):
        uji = (df["timestamp"] >= batas[k]) & (df["timestamp"] < batas[k + 1])
        dekat = (df["timestamp"] >= batas[k] - buf) & (df["timestamp"] < batas[k + 1] + buf)
        yield f"{nama} ({batas[k]:%d/%m}-{batas[k + 1] - pd.Timedelta(minutes=5):%d/%m})", ~dekat, uji


def lipatan_per_lokasi(df: pd.DataFrame):
    for lok in sorted(df["lokasi"].unique()):
        uji = df["lokasi"] == lok
        yield f"uji di {lok}", ~uji, uji


SKEMA = {"per_badai": lipatan_per_badai, "per_lokasi": lipatan_per_lokasi}


# ---------------------------------------------------------------------------
# Metrik
# ---------------------------------------------------------------------------
def metrik(y_true, y_pred) -> dict:
    y_true, y_pred = np.asarray(y_true), np.asarray(y_pred)
    cm = confusion_matrix(y_true, y_pred, labels=KELAS)
    rec = recall_score(y_true, y_pred, labels=KELAS, average=None, zero_division=0)
    tidak_aman_true, tidak_aman_pred = y_true != "AMAN", y_pred != "AMAN"
    sens = tidak_aman_pred[tidak_aman_true].mean() if tidak_aman_true.any() else float("nan")
    spes = (~tidak_aman_pred[~tidak_aman_true]).mean() if (~tidak_aman_true).any() else float("nan")
    r = lambda v: None if v is None or (isinstance(v, float) and np.isnan(v)) else round(float(v), 4)
    return {
        "macro_f1": r(f1_score(y_true, y_pred, labels=KELAS, average="macro", zero_division=0)),
        "recall": {k: r(v) for k, v in zip(KELAS, rec)},
        "presisi_bahaya": r(precision_score(y_true, y_pred, labels=["BAHAYA"], average="macro", zero_division=0)),
        "bahaya_terbaca_aman": r(cm[2, 0] / cm[2].sum()) if cm[2].sum() else None,
        "alarm_palsu": r(1 - spes) if not np.isnan(spes) else None,          # AMAN tapi diberi WASPADA/BAHAYA
        "tss": r(sens + spes - 1) if not (np.isnan(sens) or np.isnan(spes)) else None,
        "matriks": cm.tolist(),
    }


def uji_silang(df: pd.DataFrame, nama: str, target: str, skema: str) -> dict:
    buat, fitur_m, _, _ = MODEL[nama]
    y_all, p_all, f1_lipatan, per_lipatan = [], [], [], {}
    for label, latih, uji in SKEMA[skema](df):
        tr, te = df[latih], df[uji]
        if tr[target].nunique() < 2 or te.empty:
            continue
        model = buat().fit(tr[fitur_m], tr[target])
        p = model.predict(te[fitur_m])
        y_all.extend(te[target]); p_all.extend(p)
        # zero_division=1: kelas yang memang tidak ada & tidak ditebak tidak dihitung salah
        f1_lipatan.append(f1_score(te[target], p, labels=KELAS, average="macro", zero_division=1))
        per_lipatan[label] = metrik(te[target], p)
    hasil = metrik(y_all, p_all)
    hasil["f1_per_lipatan"] = [round(float(v), 4) for v in f1_lipatan]
    hasil["f1_rata"] = round(float(np.mean(f1_lipatan)), 4)
    hasil["f1_se"] = round(float(np.std(f1_lipatan, ddof=1) / np.sqrt(len(f1_lipatan))), 4)
    hasil["per_lipatan"] = per_lipatan
    return hasil


def pilih_model(hasil: dict) -> tuple[str, str]:
    """Aturan one-standard-error (Hastie dkk., ESL): ambil model BARU paling sederhana
    yang F1 rata-ratanya >= (F1 terbaik - 1 SE)."""
    baru = {k: v for k, v in hasil.items() if k.startswith("baru_")}
    terbaik = max(baru, key=lambda k: baru[k]["f1_rata"])
    batas = baru[terbaik]["f1_rata"] - baru[terbaik]["f1_se"]
    lolos = [k for k, v in baru.items() if v["f1_rata"] >= batas]
    dipilih = min(lolos, key=lambda k: MODEL[k][2])
    return dipilih, (f"F1 terbaik {terbaik} = {baru[terbaik]['f1_rata']:.3f} +/- {baru[terbaik]['f1_se']:.3f}; "
                     f"batas 1-SE = {batas:.3f}; lolos: {', '.join(lolos)}; dipilih yang paling sederhana")


# ---------------------------------------------------------------------------
# Laporan
# ---------------------------------------------------------------------------
def tabel(hasil: dict) -> str:
    baris = ["| Model | F1 rata² ± SE | Macro-F1 gabungan | Recall AMAN | Recall WASPADA | Recall BAHAYA "
             "| Presisi BAHAYA | BAHAYA→AMAN | Alarm palsu | TSS |",
             "|---|---|---|---|---|---|---|---|---|---|"]
    pct = lambda v: "-" if v is None else f"{v * 100:.1f}%"
    for k, v in hasil.items():
        tss = "-" if v["tss"] is None else f"{v['tss']:.3f}"
        baris.append(f"| {k} | {v['f1_rata']:.3f} ± {v['f1_se']:.3f} | {v['macro_f1']:.3f} | "
                     f"{pct(v['recall']['AMAN'])} | {pct(v['recall']['WASPADA'])} | {pct(v['recall']['BAHAYA'])} | "
                     f"{pct(v['presisi_bahaya'])} | {pct(v['bahaya_terbaca_aman'])} | {pct(v['alarm_palsu'])} | "
                     f"{tss} |")
    return "\n".join(baris)


def matriks_md(cm) -> str:
    out = ["| asli ↓ / tebakan → | AMAN | WASPADA | BAHAYA |", "|---|---|---|---|"]
    for k, row in zip(KELAS, cm):
        out.append(f"| {k} | " + " | ".join(str(x) for x in row) + " |")
    return "\n".join(out)


def sensitivitas(df_mentah: pd.DataFrame, nama: str) -> list[dict]:
    """Seberapa berubah hasil kalau ambang label digeser (uji kejujuran label)."""
    out = []
    asli = (fitur.HP_WASPADA_CM, fitur.HP_BAHAYA_CM)
    for h, m in [(0.3, 40.0), (5.0, 40.0), (10.0, 40.0), (0.3, 30.0), (0.3, 50.0)]:
        fitur.HP_WASPADA_CM, fitur.HP_BAHAYA_CM = h, m
        d = df_mentah.copy()
        d["label"] = fitur.label_tekanan(d["hp_cm"])
        d = fitur.tambah_target(d).dropna(subset=sorted(set(FITUR_BARU + FITUR_LAMA)) + ["y_now", "y_60"])
        r = uji_silang(d, nama, "y_60", "per_badai")
        out.append({"h_waspada_cm": h, "m_bahaya": m, "f1_rata": r["f1_rata"], "f1_se": r["f1_se"],
                    "recall_bahaya": r["recall"]["BAHAYA"], "bahaya_terbaca_aman": r["bahaya_terbaca_aman"]})
        print(f"    WASPADA hp>{h} cm, BAHAYA hp>={m} cm: F1 {r['f1_rata']:.3f} | recall BAHAYA {r['recall']['BAHAYA']:.3f}")
    fitur.HP_WASPADA_CM, fitur.HP_BAHAYA_CM = asli
    return out


# ---------------------------------------------------------------------------
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default=os.path.join(HERE, "data"))
    ap.add_argument("--cepat", action="store_true", help="lewati uji sensitivitas label")
    a = ap.parse_args()
    t0 = time.time()

    mentah = fitur.baca_semua(a.data)
    df = fitur.tambah_target(mentah).dropna(
        subset=sorted(set(FITUR_BARU + FITUR_LAMA)) + ["y_now", "y_60"]).reset_index(drop=True)
    print(f"Data: {len(df)} baris, {df['node'].nunique()} node, {df['lokasi'].nunique()} lokasi")
    print(df["y_60"].value_counts().to_string(), "\n")

    semua = {}
    for target in ("y_60", "y_now"):
        for skema in ("per_badai", "per_lokasi"):
            key = f"{target}|{skema}"
            semua[key] = {}
            print(f"== target {'+60 menit' if target == 'y_60' else 'sekarang'} | uji {skema} ==")
            for nama in MODEL:
                r = uji_silang(df, nama, target, skema)
                semua[key][nama] = r
                print(f"  {nama:24s} F1 {r['f1_rata']:.3f}+/-{r['f1_se']:.3f} | recall BAHAYA "
                      f"{r['recall']['BAHAYA']:.3f} | BAHAYA->AMAN {(r['bahaya_terbaca_aman'] or 0) * 100:.1f}% "
                      f"| alarm palsu {(r['alarm_palsu'] or 0) * 100:.1f}%")

    dipilih, alasan = pilih_model(semua["y_60|per_badai"])
    print(f"\nModel terpilih: {dipilih}\n  {alasan}")

    sens = None
    if not a.cepat:
        print("\nUji sensitivitas ambang label (model terpilih, target +60 menit, uji per_badai):")
        sens = sensitivitas(mentah, dipilih)

    # ---- model final: dilatih dengan SEMUA data ----
    buat, fitur_m, _, ket = MODEL[dipilih]
    os.makedirs(os.path.join(HERE, "models"), exist_ok=True)
    penting = {}
    for target, nama_file in (("y_now", "laras_s_sekarang.pkl"), ("y_60", "laras_s_60menit.pkl")):
        m = buat().fit(df[fitur_m], df[target])
        joblib.dump(m, os.path.join(HERE, "models", nama_file))
        est = m[-1] if hasattr(m, "steps") else m
        if hasattr(est, "feature_importances_"):
            penting[target] = dict(sorted(zip(fitur_m, np.round(est.feature_importances_, 4).tolist()),
                                          key=lambda x: -x[1]))
        if isinstance(est, DecisionTreeClassifier):
            penting[target + "_aturan"] = export_text(est, feature_names=list(fitur_m), decimals=1)

    meta = {
        "versi": "LARAS-S 1.0", "model": dipilih, "keterangan": ket, "alasan_pemilihan": alasan,
        "fitur": fitur_m, "kelas": KELAS, "langkah_menit": fitur.LANGKAH_MENIT, "prediksi_ke_depan_menit": 60,
        "label": {"sumber": fitur.SUMBER + " (tekanan air pori di atas batuan dasar, piezometer USGS)",
                  "WASPADA": f"tekanan air pori positif > {fitur.HP_WASPADA_CM} cm (akurasi alat 3 mm)",
                  "BAHAYA": f"tekanan air pori >= {fitur.HP_BAHAYA_CM} cm"},
        "data": {"lokasi": list(fitur.LOKASI), "baris": int(len(df)),
                 "periode": f"{df['timestamp'].min():%Y-%m-%d} s.d. {df['timestamp'].max():%Y-%m-%d}"},
        "kepentingan_fitur": penting, "sklearn_version": sklearn.__version__,
    }
    with open(os.path.join(HERE, "models", "laras_s_meta.json"), "w", encoding="utf-8") as fh:
        json.dump(meta, fh, indent=2, ensure_ascii=False)

    # ---- laporan ----
    os.makedirs(os.path.join(HERE, "hasil"), exist_ok=True)
    with open(os.path.join(HERE, "hasil", "metrik.json"), "w", encoding="utf-8") as fh:
        json.dump({"hasil": semua, "dipilih": dipilih, "alasan": alasan, "sensitivitas": sens},
                  fh, indent=2, ensure_ascii=False)
    judul = {"y_60|per_badai": "Prediksi 60 menit ke depan — uji per badai (8 badai, Collins dkk. 2026 Tabel 1)",
             "y_60|per_lokasi": "Prediksi 60 menit ke depan — uji per lokasi (latih 2 lokasi, uji lokasi ke-3)",
             "y_now|per_badai": "Status sekarang — uji per badai",
             "y_now|per_lokasi": "Status sekarang — uji per lokasi"}
    md = [f"# Hasil latih & uji LARAS-S\n",
          f"Dibuat otomatis oleh `latih_dan_uji.py` · {pd.Timestamp.now():%Y-%m-%d %H:%M} · "
          f"{len(df)} baris, 6 node, BALT1–3 · scikit-learn {sklearn.__version__}\n",
          f"**Model terpilih: `{dipilih}`** — {ket}.  \n{alasan}\n",
          "Cara baca: *F1 rata² ± SE* = rata-rata skor per lipatan uji (makin tinggi makin baik, maks 1). "
          "*BAHAYA→AMAN* = persen kejadian BAHAYA yang ditebak AMAN (idealnya 0%). "
          "*Alarm palsu* = persen kondisi AMAN yang ditebak WASPADA/BAHAYA. "
          "*TSS* = kemampuan membedakan aman vs tidak aman (0 = asal tebak, 1 = sempurna).\n"]
    for key, isi in semua.items():
        md += [f"\n## {judul[key]}\n", tabel(isi), ""]
    md += ["\n## Matriks kebingungan model terpilih (prediksi 60 menit, uji per badai)\n",
           matriks_md(semua["y_60|per_badai"][dipilih]["matriks"]),
           "\n\n## Pembanding: pipeline lama (prediksi 60 menit, uji per badai)\n",
           matriks_md(semua["y_60|per_badai"]["lama_random_forest_v3"]["matriks"])]
    if sens:
        md += ["\n\n## Uji sensitivitas ambang label\n",
               "Kalau ambang label digeser sedikit dan hasilnya tidak berubah jauh, berarti kesimpulan tidak "
               "bergantung pada satu angka pilihan.\n",
               "| WASPADA jika tekanan > | BAHAYA jika tekanan ≥ | F1 rata² | Recall BAHAYA | BAHAYA→AMAN |", "|---|---|---|---|---|"]
        for s in sens:
            md.append(f"| {s['h_waspada_cm']} cm | {s['m_bahaya']} cm | {s['f1_rata']:.3f} ± {s['f1_se']:.3f} | "
                      f"{s['recall_bahaya'] * 100:.1f}% | {(s['bahaya_terbaca_aman'] or 0) * 100:.1f}% |")
    if penting:
        md += ["\n\n## Fitur yang paling berpengaruh (model final)\n", "```", json.dumps(penting, indent=2, ensure_ascii=False), "```"]
    with open(os.path.join(HERE, "hasil", "ringkasan.md"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(md) + "\n")
    print(f"\nSelesai {time.time() - t0:.0f} dtk. Model: models/ | Laporan: hasil/ringkasan.md")


if __name__ == "__main__":
    main()
