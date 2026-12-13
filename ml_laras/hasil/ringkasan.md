# Hasil latih & uji LARAS-S

Dibuat otomatis oleh `latih_dan_uji.py` · 2026-12-02 01:10 · 43863 baris, 6 node, BALT1–3 · scikit-learn 1.9.0

**Model terpilih: `baru_random_forest`** — 200 pohon, 8 fitur.  
F1 terbaik baru_random_forest = 0.710 +/- 0.059; batas 1-SE = 0.651; lolos: baru_random_forest, baru_gradient_boosting; dipilih yang paling sederhana

Cara baca: *F1 rata² ± SE* = rata-rata skor per lipatan uji (makin tinggi makin baik, maks 1). *BAHAYA→AMAN* = persen kejadian BAHAYA yang ditebak AMAN (idealnya 0%). *Alarm palsu* = persen kondisi AMAN yang ditebak WASPADA/BAHAYA. *TSS* = kemampuan membedakan aman vs tidak aman (0 = asal tebak, 1 = sempurna).


## Prediksi 60 menit ke depan — uji per badai (8 badai, Collins dkk. 2026 Tabel 1)

| Model | F1 rata² ± SE | Macro-F1 gabungan | Recall AMAN | Recall WASPADA | Recall BAHAYA | Presisi BAHAYA | BAHAYA→AMAN | Alarm palsu | TSS |
|---|---|---|---|---|---|---|---|---|---|
| baru_pohon_keputusan | 0.642 ± 0.049 | 0.692 | 83.8% | 62.6% | 59.5% | 64.3% | 3.0% | 16.2% | 0.611 |
| baru_regresi_logistik | 0.564 ± 0.054 | 0.618 | 67.1% | 55.2% | 79.9% | 46.0% | 1.5% | 32.9% | 0.521 |
| baru_random_forest | 0.710 ± 0.059 | 0.772 | 85.6% | 74.0% | 79.7% | 61.9% | 3.8% | 14.4% | 0.739 |
| baru_gradient_boosting | 0.706 ± 0.056 | 0.784 | 88.0% | 73.6% | 74.9% | 71.0% | 5.1% | 12.0% | 0.726 |
| lama_random_forest_v3 | 0.703 ± 0.059 | 0.758 | 83.7% | 72.9% | 78.1% | 61.9% | 2.7% | 16.3% | 0.715 |


## Prediksi 60 menit ke depan — uji per lokasi (latih 2 lokasi, uji lokasi ke-3)

| Model | F1 rata² ± SE | Macro-F1 gabungan | Recall AMAN | Recall WASPADA | Recall BAHAYA | Presisi BAHAYA | BAHAYA→AMAN | Alarm palsu | TSS |
|---|---|---|---|---|---|---|---|---|---|
| baru_pohon_keputusan | 0.373 ± 0.085 | 0.410 | 62.2% | 35.3% | 18.7% | 65.7% | 7.6% | 37.8% | 0.126 |
| baru_regresi_logistik | 0.369 ± 0.132 | 0.426 | 49.4% | 32.0% | 47.5% | 43.2% | 4.3% | 50.6% | 0.090 |
| baru_random_forest | 0.274 ± 0.092 | 0.261 | 52.0% | 20.9% | 4.8% | 19.2% | 18.2% | 48.0% | -0.115 |
| baru_gradient_boosting | 0.254 ± 0.088 | 0.243 | 51.0% | 21.1% | 1.9% | 9.5% | 19.4% | 49.0% | -0.135 |
| lama_random_forest_v3 | 0.268 ± 0.099 | 0.271 | 54.0% | 19.8% | 6.3% | 23.6% | 20.1% | 46.0% | -0.114 |


## Status sekarang — uji per badai

| Model | F1 rata² ± SE | Macro-F1 gabungan | Recall AMAN | Recall WASPADA | Recall BAHAYA | Presisi BAHAYA | BAHAYA→AMAN | Alarm palsu | TSS |
|---|---|---|---|---|---|---|---|---|---|
| baru_pohon_keputusan | 0.637 ± 0.046 | 0.692 | 83.8% | 58.0% | 69.3% | 59.8% | 2.1% | 16.2% | 0.614 |
| baru_regresi_logistik | 0.561 ± 0.051 | 0.616 | 67.0% | 54.5% | 80.9% | 45.8% | 1.1% | 33.0% | 0.524 |
| baru_random_forest | 0.697 ± 0.058 | 0.762 | 85.2% | 73.3% | 77.8% | 60.3% | 5.4% | 14.8% | 0.734 |
| baru_gradient_boosting | 0.682 ± 0.067 | 0.766 | 82.5% | 73.3% | 77.3% | 71.1% | 4.3% | 17.5% | 0.673 |
| lama_random_forest_v3 | 0.693 ± 0.058 | 0.760 | 83.9% | 73.8% | 76.0% | 63.4% | 4.5% | 16.2% | 0.714 |


## Status sekarang — uji per lokasi

| Model | F1 rata² ± SE | Macro-F1 gabungan | Recall AMAN | Recall WASPADA | Recall BAHAYA | Presisi BAHAYA | BAHAYA→AMAN | Alarm palsu | TSS |
|---|---|---|---|---|---|---|---|---|---|
| baru_pohon_keputusan | 0.333 ± 0.127 | 0.362 | 53.3% | 21.8% | 29.8% | 37.8% | 5.0% | 46.7% | 0.026 |
| baru_regresi_logistik | 0.333 ± 0.107 | 0.376 | 49.8% | 20.4% | 50.3% | 31.7% | 4.2% | 50.2% | 0.092 |
| baru_random_forest | 0.258 ± 0.108 | 0.276 | 53.2% | 18.5% | 8.3% | 39.3% | 20.5% | 46.8% | -0.130 |
| baru_gradient_boosting | 0.253 ± 0.088 | 0.240 | 51.1% | 20.3% | 1.9% | 20.3% | 19.2% | 48.9% | -0.141 |
| lama_random_forest_v3 | 0.249 ± 0.086 | 0.245 | 56.1% | 19.3% | 0.8% | 7.0% | 20.1% | 43.9% | -0.100 |


## Matriks kebingungan model terpilih (prediksi 60 menit, uji per badai)

| asli ↓ / tebakan → | AMAN | WASPADA | BAHAYA |
|---|---|---|---|
| AMAN | 21082 | 3116 | 441 |
| WASPADA | 2065 | 10907 | 1762 |
| BAHAYA | 172 | 738 | 3580 |


## Pembanding: pipeline lama (prediksi 60 menit, uji per badai)

| asli ↓ / tebakan → | AMAN | WASPADA | BAHAYA |
|---|---|---|---|
| AMAN | 20620 | 3632 | 387 |
| WASPADA | 2219 | 10739 | 1776 |
| BAHAYA | 123 | 859 | 3508 |


## Uji sensitivitas ambang label

Kalau ambang label digeser sedikit dan hasilnya tidak berubah jauh, berarti kesimpulan tidak bergantung pada satu angka pilihan.

| WASPADA jika tekanan > | BAHAYA jika tekanan ≥ | F1 rata² | Recall BAHAYA | BAHAYA→AMAN |
|---|---|---|---|---|
| 0.3 cm | 40.0 cm | 0.710 ± 0.059 | 79.7% | 3.8% |
| 5.0 cm | 40.0 cm | 0.706 ± 0.059 | 78.3% | 3.8% |
| 10.0 cm | 40.0 cm | 0.706 ± 0.061 | 77.2% | 3.7% |
| 0.3 cm | 30.0 cm | 0.713 ± 0.057 | 86.1% | 4.8% |
| 0.3 cm | 50.0 cm | 0.708 ± 0.061 | 77.3% | 12.4% |


## Fitur yang paling berpengaruh (model final)

```
{
  "y_now": {
    "moist_deep_rel": 0.3535,
    "moist_shallow_rel": 0.2649,
    "api": 0.1334,
    "d_shallow_1h": 0.093,
    "rain_24h": 0.0668,
    "d_deep_1h": 0.055,
    "rain_3h": 0.0273,
    "rain_1h": 0.0061
  },
  "y_60": {
    "moist_deep_rel": 0.3397,
    "moist_shallow_rel": 0.2677,
    "api": 0.1305,
    "d_shallow_1h": 0.0961,
    "rain_24h": 0.0641,
    "d_deep_1h": 0.0601,
    "rain_3h": 0.0325,
    "rain_1h": 0.0092
  }
}
```
