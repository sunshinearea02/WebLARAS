"""
lanskap.py -- membaca Data Lanskap (tabel landscape_assessments) menjadi skor lereng 0..1 per node.

Skor dihitung oleh static_risk.py (bobot dan pilihan jawaban TIDAK diubah dari versi lama):
vegetasi 0,15 · kemiringan 0,20 · drainase 0,15 · retakan 0,25 · jenis tanah 0,10 · riwayat 0,15
+ penyesuai (tata guna lahan hulu, pemotongan lereng, perkuatan geosintetik).
"""
from __future__ import annotations

import os

import pandas as pd

from static_risk import survey_from_raw_dict


def peta_skor(sumber) -> dict:
    """{KODE_NODE: skor} dari DataFrame (hasil query) atau path CSV. Kunci None = cadangan
    (survei tanpa node). Satu node banyak survei -> yang paling baru (updated_at) dipakai."""
    if isinstance(sumber, pd.DataFrame):
        df = sumber
    elif sumber and os.path.exists(sumber):
        df = pd.read_csv(sumber)
    else:
        df = pd.DataFrame()
    for kol in ("updated_at", "created_at"):
        if kol in df.columns:
            df = df.sort_values(kol, kind="stable")
            break
    df = df.astype(object).where(pd.notna(df), None)
    skor, cadangan = {}, None
    for row in df.to_dict("records"):
        kunci = next((str(row[k]).strip().upper() for k in ("sensor_log_id", "node_code")
                      if row.get(k) not in (None, "")), None)
        try:
            s = survey_from_raw_dict(row).composite_static_score()
        except (KeyError, ValueError) as e:
            print(f"[LANSKAP] survei id {row.get('id')} ({kunci or 'tanpa node'}) dilewati: {e}")
            continue
        if kunci is None:
            cadangan = s
        else:
            skor[kunci] = s
    skor[None] = cadangan if cadangan is not None else 0.0
    return skor


def skor_untuk(peta: dict, kode) -> float:
    k = str(kode).strip().upper() if kode not in (None, "") else None
    return float(peta.get(k, peta.get(None, 0.0)))


def baca_dari_db(cur) -> dict:
    try:
        cur.execute("SELECT la.*, sn.node_code FROM landscape_assessments la "
                    "LEFT JOIN sensor_nodes sn ON sn.id = la.node_id")
    except Exception:
        cur.connection.rollback() if not cur.connection.autocommit else None
        cur.execute("SELECT * FROM landscape_assessments")
    return peta_skor(pd.DataFrame(cur.fetchall()))
