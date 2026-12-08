# LARAS-S di Raspberry Pi

Pengganti `4_ai_pipeline_new.py` + `laras_runtime.py`. **ESP, LoRa, gateway, bridge, n8n, dan web tidak diubah.** Yang diganti hanya "otak" yang membaca `sensor_data` lalu mengisi status.

## Alur lengkap, dari ESP sampai WhatsApp

```
ESP32 node ──LoRa──> gateway Pi ──MQTT──> bridge ──> Supabase sensor_data
                                                          │
                       LARAS-S (pi/laras_s_pipeline.py) <─┘ tiap 5 detik cek baris baru
                       │  [1] kebasahan 0-100   (ADC mentah + kalibrasi tanah per node)
                       │  [2] hujan             (selisih counter tip × 0,4 mm)
                       │  [3] IMU               (pitch/roll → median per menit)
                       │  ── tiap 5 menit ──
                       │  [4] 8 fitur → Random Forest → status SEKARANG & +60 MENIT
                       │  [5] laju kemiringan 60 menit (Uchimura) → status IMU
                       │  [6] terparah(ML, IMU)
                       │  [7] Data Lanskap → matriks eskalasi (hanya menaikkan)
                       │  [8] status turun hanya setelah 30 menit stabil
                       └─> ai_predictions + sensor_data.status/forecast_status ──> n8n (WA) & web
```

| Tahap | Apa yang terjadi | Asal angka |
|---|---|---|
| ESP | Tiap ±12 detik kirim ADC mentah kelembapan (dangkal 25 cm, dalam 75 cm), counter tip hujan, dan MPU6050 mentah | Firmware tetap |
| [1] Kebasahan | `(ADC_kering − ADC) / (ADC_kering − ADC_jenuh) × 100`, dengan ADC kering/jenuh dari **tanah lokasi** per node. Kalibrasi hanya dilakukan **sekali, di sini** | Kejenuhan efektif (van Genuchten 1980) |
| [2] Hujan | Selisih `rain_tips_total`. Kalau counter mengecil karena ESP restart, mulai lagi. Hujan > 30 mm per 5 menit dipotong dan ditandai | 0,4 mm/tip (spesifikasi penjual penakar hujan, A3144) |
| [4] Fitur | Kebasahan dangkal & dalam, perubahannya 1 jam, API, hujan 1/3/24 jam | Bogaard & Greco 2018; Kohler & Linsley 1951 |
| [4] ML | Random Forest LARAS-S (dilatih USGS BALT1–3). Butuh ≥ 1 jam data, idealnya 24 jam | `../hasil/ringkasan.md` |
| [5] IMU | Regresi pitch & roll 60 menit → °/jam. ≥ 0,01 selama 30 menit = WASPADA, ≥ 0,1 selama 10 menit = BAHAYA | Uchimura dkk. 2010, 2015. **Batas WASPADA wajib dicek dengan uji derau** |
| [7] Lanskap | Skor `static_risk.py` (bobot lama, tidak diubah) → `fusion.fuse_status` | Matriks eskalasi lama |
| [8] Penahan | Naik seketika, turun setelah 30 menit stabil | Kebijakan desain (mencegah WA bolak-balik) |

### Bedanya dengan pipeline lama

| Lama | LARAS-S |
|---|---|
| Kalibrasi 2 kali (ESP 4095/1500 + `calibration_local.json` 20/85), dua-duanya angka contoh | Sekali, di Pi, per node, dari ADC mentah tanah lokasi |
| RF 13 fitur + Isolation Forest + LSTM + MC Dropout 30× | 1 Random Forest, 8 fitur |
| Kurva hujan α = 24, β = 0,5 (tanpa sumber) | Dihapus: informasi hujan sudah di dalam model |
| 4 aturan IMU + Isolation Forest per node | 1 aturan laju kemiringan Uchimura |
| Skor lanskap menurunkan ambang 30% **dan** masuk LSTM **dan** eskalasi | Hanya eskalasi (tidak dihitung dua kali) |
| Status bisa bolak-balik tiap 5 menit | Penahan 30 menit sebelum turun |
| Butuh TensorFlow | Tidak butuh TensorFlow |

---

## Pemasangan

Semua perintah di bawah dijalankan **di Raspberry Pi**. Ganti `<alamat-pi>` sesuai Pi-mu.

### 1. Salin folder dari laptop

Dari laptop (PowerShell, di folder `WebLARAS\WebLARAS`):

```powershell
scp -r ml_laras larasmiot@<alamat-pi>:/home/larasmiot/
```

Folder `.venv` di laptop tidak perlu ikut. Kalau ikut, hapus di Pi dengan `rm -rf ~/ml_laras/.venv`.

### 2. Pasang Python & latih ulang model di Pi

Model dilatih ulang di Pi supaya file `.pkl` cocok dengan versi scikit-learn di Pi. Butuh ±3–5 menit.

```bash
cd ~/ml_laras
python3 -m venv .venv
.venv/bin/pip install -r pi/requirements-pi.txt
.venv/bin/python latih_dan_uji.py --cepat
```

### 3. Isi koneksi database

```bash
cp ~/laras_bridge/.env ~/ml_laras/pi/.env      # sesuaikan lokasi .env bridge; isinya LARAS_DB_URL=...
```

### 4. Kalibrasi tanah per node (wajib, sekali)

1. Ambil tanah dari lokasi tiap node.
2. Upload `kalibrasi_tanah.ino` ke ESP node.
3. Tancapkan sensor ke tanah yang sudah **dikering-anginkan** (dijemur sampai kering). Catat ADC stabil = `kering_raw`.
4. Rendam tanah yang sama sampai **jenuh air**. Catat ADC stabil = `jenuh_raw`.
5. Lakukan untuk sensor dangkal **dan** dalam, lalu isi `pi/konfigurasi.json` bagian `node`.

Upload kembali firmware node seperti biasa. Firmware tidak perlu diubah karena pipeline memakai ADC mentah.

### 5. Uji derau IMU (wajib, sekali)

Pasang node di tempat **diam** (tiang kokoh / meja) selama 24 jam. Data tetap mengalir ke Supabase. Lalu:

```bash
cd ~/ml_laras && set -a && . pi/.env && set +a
.venv/bin/python pi/uji_derau_imu.py --db --node NODE-01 --jam 24
```

- Kalau hasilnya **"TERLALU PEKA"**, ubah `imu.waspada_deg_per_jam` di `konfigurasi.json` sesuai saran alat itu.
- Setelah selesai, isi `"sudah_uji_derau": true`.

Pada simulasi dengan derau MPU6050 biasa (±0,08°), laju palsu saat diam mencapai 0,06°/jam. Batas WASPADA 0,01 terlalu peka, sedangkan batas BAHAYA 0,1 aman.

### 6. Coba tanpa menulis apa-apa

```bash
.venv/bin/python pi/laras_s_pipeline.py --mode db --dry-run --once
```

Perintah ini membaca 25 jam data terakhir, menghitung status, dan **tidak menulis** ke database.

### 7. Ganti layanan lama dengan LARAS-S

```bash
sudo systemctl stop laras-ai
sudo systemctl disable laras-ai
sudo cp ~/ml_laras/pi/laras-s.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now laras-s
journalctl -u laras-s -n 30 --no-pager
```

Di log harus muncul `[LANSKAP] skor: ...` dan `[NODE NODE-01] skor Data Lanskap ... | kalibrasi tanah terisi`.

**Kembali ke versi lama:**

```bash
sudo systemctl disable --now laras-s
sudo systemctl enable --now laras-ai
```

---

## Menguji di laptop (tanpa Pi, tanpa database)

Putar ulang badai USGS lewat pipeline lengkap:

```powershell
.venv\Scripts\python pi\laras_s_pipeline.py --mode replay --lokasi BALT1 --node hulu
```

Pilihan tambahan:

| Pilihan | Gunanya |
|---|---|
| `--skor-lanskap 0.7` | Meniru lereng dengan skor Data Lanskap 0,7 |
| `--gerak-jam 30` | Lereng mulai miring 0,5°/jam di jam ke-30 (menguji jalur IMU) |
| `--mulai "2022-12-30 12:00" --selesai "2022-12-31 18:00"` | Memotong periode |
| `--imu-derau 0.08` | Derau IMU simulasi (lihat uji derau) |

Hasil uji yang sudah dijalankan:

- **BALT1 hulu, 26 hari:** AMAN saat kering, WASPADA saat tanah basah, BAHAYA tepat saat badai 31 Des, 9 Jan, 14 Jan, dan 16 Jan. Polanya mengikuti piezometer.
- **BALT2 + simulasi gerak 0,5°/jam:** AMAN selama diam, BAHAYA 30 menit setelah gerak dimulai (laju terbaca 0,21°/jam).
- **CSV 2 node × 12 detik × 16 jam (9.600 baris):** selesai 16 detik. Skor Data Lanskap NODE-01 (0,605) terbaca. Node tanpa kalibrasi diberi catatan.

## Demo di web dengan status asli dari AI

```powershell
.venv\Scripts\python pi\laras_s_pipeline.py --mode replay --lokasi BALT1 --node hulu --mulai "2022-12-30 12:00" --selesai "2022-12-31 18:00" --skor-lanskap 0.605 --sql pi\data\demo_badai_31des.sql --sql-node NODE-01
```

Hasilnya file `pi/data/demo_badai_31des.sql`: 30 jam badai (AMAN → WASPADA → BAHAYA → WASPADA), dengan status yang **dihitung AI**, bukan diisi tangan. File ini **tidak dijalankan otomatis**.

> ⚠️ **Matikan workflow n8n dulu** sebelum menjalankan SQL ini di Supabase. Kalau tidak, n8n akan mengirim WhatsApp BAHAYA ke kader, dan ke warga bila kader tidak membalas.
> Hapus setelah demo: `DELETE FROM sensor_data WHERE sensor_log_id = 'DEMO-REPLAY';`

## Batasan yang harus disampaikan

1. **Model dilatih di California** (USGS BALT1–3). Uji di lokasi yang belum pernah dilihat menunjukkan model tidak bisa langsung dipindah (F1 ±0,3). Status dari ML di Pacet perlu dibaca sebagai **indikasi awal** sampai ada data musim hujan Pacet untuk menyesuaikan model.
2. **Label latih adalah proksi tekanan air pori**, bukan kejadian longsor terverifikasi.
3. **Batas IMU WASPADA bergantung pada derau sensor.** Wajib uji derau 24 jam.
4. **Penahan 30 menit dan "naikkan_dari_aman"** adalah kebijakan desain, bukan hasil literatur.
