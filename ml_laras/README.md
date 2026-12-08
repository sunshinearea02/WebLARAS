# LARAS-S — Machine Learning LARAS versi ringkas

Model ML LARAS yang baru: **satu Random Forest, 8 fitur**. Pipeline Raspberry Pi-nya ada di [`pi/`](pi/README.md). LSTM, MC Dropout, dan Isolation Forest tidak dipakai lagi.
Model dilatih dan diuji dengan data **USGS BALT1, BALT2, dan BALT3** (3 lokasi × 2 sarang sensor = 6 node).

## Isi folder

| File / folder | Gunanya |
|---|---|
| `data/` | 3 file CSV USGS (hujan, kelembapan tanah, piezometer tiap 5 menit, 25 Des 2022 – 19 Jan 2023) |
| `fitur.py` | Membaca data, membuat **label** dari piezometer, dan membuat **fitur**. Dipakai saat latih *dan* saat prediksi |
| `latih_dan_uji.py` | Menguji 5 model secara adil, memilih yang terbaik, melatih model final, menulis laporan |
| `prediksi.py` | Memakai model untuk data sensor (format kolom sama dengan tabel `sensor_data` LARAS) |
| `models/` | Hasil latih: `laras_s_sekarang.pkl`, `laras_s_60menit.pkl`, `laras_s_meta.json` |
| `hasil/` | Laporan uji: `ringkasan.md` (tabel lengkap) dan `metrik.json` |

---

## Langkah 1 — Siapkan Python (sekali saja)

Buka PowerShell di folder ini (`ml_laras`), lalu:

```powershell
python -m venv .venv
```
```powershell
.venv\Scripts\python -m pip install -r requirements.txt
```

## Langkah 2 — Latih dan uji

```powershell
.venv\Scripts\python latih_dan_uji.py
```

Butuh sekitar 2–3 menit. Yang terjadi:

1. Membaca 3 lokasi USGS, lalu membuat label dan fitur (± 43.800 baris).
2. Menguji 5 model dengan **dua cara**:
   - **per badai**: data dibagi 5 blok waktu. Model dilatih di 4 blok dan diuji di 1 blok, diulang 5 kali. Data latih yang berjarak 12 jam dari blok uji dibuang supaya tidak "menyontek".
   - **per lokasi**: model dilatih di 2 lokasi lalu diuji di lokasi ketiga yang belum pernah dilihatnya. Ini meniru kondisi saat model dipasang di Pacet.
3. Memilih model **paling sederhana** yang skornya tidak beda nyata dari yang terbaik (*aturan one-standard-error*), dengan syarat maksimal 10% kejadian BAHAYA ditebak AMAN.
4. Menguji apakah hasilnya berubah jauh kalau ambang label digeser (**uji sensitivitas**).
5. Melatih model final dengan semua data, lalu menyimpan model ke `models/` dan laporan ke `hasil/ringkasan.md`.

Kalau ingin lebih cepat, tambahkan `--cepat` untuk melewati uji sensitivitas.

## Langkah 3 — Baca hasilnya

Buka `hasil/ringkasan.md`. Arti tiap kolom:

| Kolom | Artinya | Yang bagus |
|---|---|---|
| F1 rata² ± SE | Skor keseluruhan per lipatan uji (0–1) | Makin tinggi |
| Recall BAHAYA | Dari semua kejadian BAHAYA, berapa persen yang tertangkap | Makin tinggi |
| BAHAYA→AMAN | Kejadian BAHAYA yang malah ditebak AMAN. **Ini kesalahan paling berbahaya** | Makin rendah, idealnya 0 |
| Alarm palsu | Kondisi AMAN yang ditebak WASPADA/BAHAYA | Makin rendah |
| TSS | Kemampuan membedakan aman vs tidak aman (0 = asal tebak, 1 = sempurna) | Makin tinggi |

## Langkah 4 — Coba prediksi

```powershell
.venv\Scripts\python prediksi.py --demo
```

Contoh ini memakai data BALT1 saat badai 31 Des 2022, diubah ke format sensor LARAS. Untuk data LARAS sungguhan:

```python
from prediksi import LarasS
model = LarasS()
hasil = model.prediksi(df_24_jam_terakhir, kalibrasi)   # kolom: timestamp, moisture_percent, moisture_percent_deep, rainfall_mm
# -> {"status_sekarang": "WASPADA", "yakin_sekarang": 62.9, "status_60_menit": "WASPADA", ...}
```

`kalibrasi` formatnya sama dengan `data/calibration_local.json` di pipeline lama (`shallow.dry/wet`, `deep.dry/wet`, `rain_mode`).

## Langkah 5 — Pasang di Raspberry Pi

Pipeline Pi yang baru ada di folder [`pi/`](pi/README.md) (pengganti `4_ai_pipeline_new.py`). Panduan lengkapnya di `pi/README.md`.

---

## Hasil uji (2 Des 2026 — label & kalibrasi dari Collins dkk. 2026)

Prediksi 60 menit ke depan, **uji per badai** (8 badai Collins dkk. 2026 Tabel 1; latih 7 badai, uji 1, jeda 24 jam). Semua model memakai data, label, dan pembagian uji yang sama:

| Model | F1 | Recall BAHAYA | BAHAYA→AMAN | Alarm palsu |
|---|---|---|---|---|
| **Baru: Random Forest 8 fitur (terpilih)** | **0,710 ± 0,059** | **79,7%** | **3,8%** | 14,4% |
| Baru: Gradient Boosting 8 fitur | 0,706 ± 0,056 | 74,9% | 5,1% | 12,0% |
| Baru: Pohon keputusan (3 tingkat) | 0,642 ± 0,049 | 59,5% | 3,0% | 16,2% |
| Baru: Regresi logistik | 0,564 ± 0,054 | 79,9% | 1,5% | 32,9% |
| Lama: Random Forest 10 fitur | 0,703 ± 0,059 | 78,1% | 2,7% | 16,3% |

- **Model terpilih:** Random Forest 8 fitur. Akurasinya setara dengan model lama, dengan 2 fitur lebih sedikit dan tanpa LSTM.
- **Angka ini lebih rendah dari versi sebelumnya (0,757),** karena labelnya sekarang mengikuti paper dan cara ujinya lebih ketat: per badai sungguhan, dengan jeda 24 jam. Angka ini yang lebih jujur.
- **Uji per lokasi:** F1 0,25–0,37. Model belum bisa langsung dipercaya di lokasi baru seperti Pacet.
- **Uji sensitivitas:** batas WASPADA 0,3 / 5 / 10 cm dan batas BAHAYA 30 / 40 / 50 cm membuat F1 hanya bergerak di antara 0,706 dan 0,713.

---

## Asal setiap angka

| Angka | Nilai | Sumber |
|---|---|---|
| Label WASPADA | tekanan air pori di atas batuan dasar > 0,3 cm (tekanan positif) | Collins dkk. 2026, bagian *Pore pressure analysis*: tekanan air pori positif adalah pemicu langsung longsor (merujuk Terzaghi 1943); akurasi piezometer ±3 mm |
| Label BAHAYA | tekanan air pori ≥ 40 cm | Collins dkk. 2026: tekanan > 40 cm bersamaan dengan Se > 90% dan terjadinya longsor; Tabel 1 memakai "waktu ≥ 40 cm" sebagai ukuran kondisi pemicu; di BALT1, Fs = 1,0 pada tekanan maks 44 cm (Tabel 2) |
| Piezometer per lokasi | BALT1 PP2, BALT3 PP2, BALT2 tidak ada tekanan positif | Collins dkk. 2026 (*Methods*). Dicek ulang: jam tekanan ≥ 40 cm dari file USGS **sama persis** dengan Tabel 1 paper |
| θr / θs | BALT1 0,132/0,383 · BALT2 0,038/0,365 · BALT3 0,060/0,393 | Collins dkk. 2026 Tabel 4 (uji lab TRIM, kurva pembasahan) |
| Kebasahan (Se) | (θ − θr)/(θs − θr), dibatasi 0–100% | Collins dkk. 2026 Persamaan 1 (Mualem 1976). Nilai lab lebih baik daripada nilai maksimum sensor: Thomas dkk. 2018 |
| Interval 5 menit | — | Interval rekaman data USGS |
| Hujan 1/3/24 jam + API | — | Kerangka sebab–pemicu (Bogaard & Greco 2018); uji ablasi |
| API, k = 0,9/hari | — | Kohler & Linsley 1951; rumus API harian dari NWS CBRFC; literatur memakai k 0,85–0,98 |
| Blok uji | 8 badai | Collins dkk. 2026 Tabel 1 |
| Jeda 24 jam | — | = jendela fitur terpanjang (hujan 24 jam); prinsip blok + jeda dari Roberts dkk. 2017 |
| Pemilihan model | aturan one-standard-error | Hastie dkk., *Elements of Statistical Learning* |
| Random Forest | 200 pohon, kedalaman 6, daun min 10, kelas seimbang | Breiman 2001. Hyperparameter **sama dengan RF lama** supaya perbandingannya adil (keputusan desain, bukan dari literatur) |
| Prediksi ke depan | 60 menit | Keputusan desain, sama dengan sistem lama |

## Referensi

- **Collins, B.D., Brien, D.L., …, Comstock, K.H. (2026).** Assessment of extreme subsurface hydrologic conditions captured during atmospheric river storms in the San Francisco Bay area (California, USA) with applications to shallow landslide early warning. *Landslides* 23:2601–2616. https://doi.org/10.1007/s10346-026-02788-9 (open access)
- USGS data release: https://doi.org/10.5066/P13T8KQH · https://www.usgs.gov/data/landslide-monitoring-site-installation-details-geotechnical-parameters-hydrologic-time-series
- Thomas, M.A. dkk. (2018). Variability in soil-water retention properties and implications for physics-based simulation of landslide early warning criteria. *Landslides* 15:1265–1277. https://doi.org/10.1007/s10346-018-0950-z
- Iverson, R.M. (2000). Landslide triggering by rain infiltration. *Water Resources Research* 36(7). https://pubs.usgs.gov/publication/70022499
- Bogaard, T. & Greco, R. (2018). *NHESS* 18:31–39. https://nhess.copernicus.org/articles/18/31/2018/
- Mirus, B.B. dkk. (2018). *Water* 10(9):1274. https://pubs.usgs.gov/publication/70199445
- Roberts, D.R. dkk. (2017). *Ecography* 40(8):913–929. https://doi.org/10.1111/ecog.02881
- Breiman, L. (2001). Random Forests. *Machine Learning* 45:5–32. https://doi.org/10.1023/A:1010933404324
- Grinsztajn, L. dkk. (2022). https://arxiv.org/abs/2207.08815
- Hastie, T., Tibshirani, R. & Friedman, J. *The Elements of Statistical Learning*. https://hastie.su.domains/ElemStatLearn/
- Kohler, M.A. & Linsley, R.K. (1951). *U.S. Weather Bureau Research Paper 34*. https://mocat.library.unt.edu/catalog/683-20345
- NWS CBRFC, Antecedent Precipitation Index. https://www.weather.gov/media/owp/oh/hrl/docs/23apislc.pdf
