'use client';
/**
 * Form kelola titik pantau (node) & posko di peta Pemantauan (khusus admin & kader), dibuka dari menu +.
 * Pindahan modal "Tambah Node" dan form "Tambah Posko Evakuasi" di peta-evakuasi.blade.php.
 * Koordinat bisa diisi manual, dari GPS HP, atau dengan mengetuk peta.
 */
import { useActionState, useCallback, useEffect, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { simpanNode, simpanPosko } from '@/app/peta-evakuasi/actions';

const INPUT = 'w-full px-3 py-2 border border-air-300 rounded-lg text-[13.5px] bg-white focus:ring-2 focus:ring-teal-500 focus:outline-none';
const LABEL = 'block text-[11.5px] font-bold text-slate-500 uppercase mb-1';
const KOSONG_NODE = { id: '', node_code: '', node_name: '', desa: '', latitude: '', longitude: '', notes: '' };
const KOSONG_POSKO = { nama: '', jenis: 'evakuasi', alamat: '', latitude: '', longitude: '', keterangan: '' };

function Simpan() {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className="px-4 py-2 rounded-lg bg-teal-500 hover:bg-teal-600 disabled:opacity-60 text-white text-[12.5px] font-bold">{pending ? 'Menyimpan…' : 'Simpan'}</button>;
}

function Galat({ state }) {
  if (!state || state.ok) return null;
  return (
    <div role="alert" className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-[12.5px] text-rose-700">
      {state.pesan && <p className="font-semibold">{state.pesan}</p>}
      {state.galat && <ul className="list-disc list-inside">{state.galat.map((g) => <li key={g}>{g}</li>)}</ul>}
    </div>
  );
}

/** Tombol isi koordinat: GPS HP atau ketuk peta. */
function AmbilKoordinat({ set, pilihDiPeta, judul }) {
  const [info, setInfo] = useState('Berdirilah di dekat lokasi saat mengambil GPS agar koordinatnya akurat.');
  const gps = () => {
    if (!navigator.geolocation) { setInfo('Perangkat ini tidak mendukung GPS.'); return; }
    setInfo('Mengambil lokasi GPS…');
    navigator.geolocation.getCurrentPosition(
      (p) => { set(p.coords.latitude.toFixed(6), p.coords.longitude.toFixed(6)); setInfo(`Akurasi GPS ±${Math.round(p.coords.accuracy)} m.`); },
      (e) => setInfo(e.code === 1 ? 'Izin lokasi ditolak. Izinkan lokasi di browser, atau pilih di peta.' : 'Lokasi GPS belum didapat. Coba lagi di tempat terbuka.'),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  };
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={gps} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-air-100 hover:bg-air-200 text-teal-700 text-[12px] font-bold transition">
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">my_location</span>Ambil dari GPS HP
        </button>
        <button type="button" onClick={() => pilihDiPeta(judul)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 text-[12px] font-bold transition">
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">map</span>Pilih di peta
        </button>
      </div>
      <p className="mt-1.5 text-[11px] text-slate-400" aria-live="polite">{info}</p>
    </div>
  );
}

function Modal({ judul, tutup, children }) {
  useEffect(() => {
    const f = (e) => { if (e.key === 'Escape') tutup(); };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [tutup]);
  return (
    <div className="fixed inset-0 z-[1300] flex items-center justify-center bg-deep-900/45 px-4 py-6 overflow-y-auto" role="dialog" aria-modal="true" aria-label={judul}
      onClick={(e) => { if (e.target === e.currentTarget) tutup(); }}>
      <div className="w-full max-w-md bg-white rounded-xl border border-air-300 shadow-float p-6 my-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-deep-900 text-[17px]">{judul}</h3>
          <button type="button" onClick={tutup} aria-label="Tutup" className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function FormNode({ awal, desaList, onSelesai, pilihDiPeta, tutup }) {
  const [state, aksi] = useActionState(simpanNode, null);
  const [f, setF] = useState(awal);
  const ubah = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  useEffect(() => { if (state?.ok) onSelesai(state); }, [state, onSelesai]);
  return (
    <form action={aksi} className="space-y-4">
      <Galat state={state} />
      {f.id && <input type="hidden" name="id" value={f.id} />}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="nf_code" className={LABEL}>Kode node *</label>
          <input id="nf_code" name="node_code" required maxLength={50} placeholder="Node-07" value={f.node_code} onChange={ubah('node_code')} className={INPUT} />
        </div>
        <div>
          <label htmlFor="nf_desa" className={LABEL}>Desa</label>
          <input id="nf_desa" name="desa" maxLength={100} list="daftar-desa" placeholder="Kemiri" value={f.desa} onChange={ubah('desa')} className={INPUT} />
          <datalist id="daftar-desa">{desaList.map((d) => <option key={d} value={d} />)}</datalist>
        </div>
        <div className="col-span-2">
          <label htmlFor="nf_name" className={LABEL}>Nama titik</label>
          <input id="nf_name" name="node_name" maxLength={100} placeholder="Contoh: Lereng Utara Kemiri (kosong = sama dengan kode)" value={f.node_name} onChange={ubah('node_name')} className={INPUT} />
        </div>
        <div>
          <label htmlFor="nf_lat" className={LABEL}>Latitude *</label>
          <input id="nf_lat" name="latitude" type="number" step="any" min={-90} max={90} required placeholder="-7.659000" value={f.latitude} onChange={ubah('latitude')} className={`${INPUT} font-mono`} />
        </div>
        <div>
          <label htmlFor="nf_lng" className={LABEL}>Longitude *</label>
          <input id="nf_lng" name="longitude" type="number" step="any" min={-180} max={180} required placeholder="112.515000" value={f.longitude} onChange={ubah('longitude')} className={`${INPUT} font-mono`} />
        </div>
      </div>
      <AmbilKoordinat judul="Pilih lokasi node" set={(la, lo) => setF((x) => ({ ...x, latitude: la, longitude: lo }))}
        pilihDiPeta={(j) => pilihDiPeta(j, f, (la, lo) => setF((x) => ({ ...x, latitude: la, longitude: lo })))} />
      <div>
        <label htmlFor="nf_notes" className={LABEL}>Keterangan</label>
        <textarea id="nf_notes" name="notes" rows={2} maxLength={500} placeholder="Kondisi sekitar node..." value={f.notes} onChange={ubah('notes')} className={INPUT} />
      </div>
      <div className="flex justify-end gap-2 pt-1">
        <button type="button" onClick={tutup} className="px-4 py-2 rounded-lg text-[12.5px] font-bold text-slate-600 hover:bg-slate-100">Batal</button>
        <Simpan />
      </div>
    </form>
  );
}

function FormPosko({ awal, jenisPosko, onSelesai, pilihDiPeta, tutup }) {
  const [state, aksi] = useActionState(simpanPosko, null);
  const [f, setF] = useState(awal);
  const ubah = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  useEffect(() => { if (state?.ok) onSelesai(state); }, [state, onSelesai]);
  return (
    <form action={aksi} className="space-y-4">
      <Galat state={state} />
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <label htmlFor="pf_nama" className={LABEL}>Nama posko *</label>
          <input id="pf_nama" name="nama" required maxLength={150} placeholder="Contoh: Posko Utama Desa" value={f.nama} onChange={ubah('nama')} className={INPUT} />
        </div>
        <div className="col-span-2">
          <label htmlFor="pf_jenis" className={LABEL}>Jenis posko *</label>
          <select id="pf_jenis" name="jenis" required value={f.jenis} onChange={ubah('jenis')} className={INPUT}>
            <option value="utama">Posko Utama</option>
            <option value="evakuasi">Posko Evakuasi</option>
          </select>
          <ul className="mt-2 space-y-1 text-[11.5px] text-deep-600">
            {Object.values(jenisPosko).map((jp) => (
              <li key={jp.label} className="flex items-start gap-1.5"><img src={jp.ikon} alt="" className="w-4 h-4 rounded-full mt-px shrink-0" /><span><b className="text-deep-800">{jp.label}:</b> {jp.fungsi}</span></li>
            ))}
          </ul>
        </div>
        <div className="col-span-2">
          <label htmlFor="pf_alamat" className={LABEL}>Alamat</label>
          <input id="pf_alamat" name="alamat" maxLength={255} value={f.alamat} onChange={ubah('alamat')} className={INPUT} />
        </div>
        <div>
          <label htmlFor="pf_lat" className={LABEL}>Latitude *</label>
          <input id="pf_lat" name="latitude" type="number" step="any" min={-90} max={90} required value={f.latitude} onChange={ubah('latitude')} className={`${INPUT} font-mono`} />
        </div>
        <div>
          <label htmlFor="pf_lng" className={LABEL}>Longitude *</label>
          <input id="pf_lng" name="longitude" type="number" step="any" min={-180} max={180} required value={f.longitude} onChange={ubah('longitude')} className={`${INPUT} font-mono`} />
        </div>
      </div>
      <AmbilKoordinat judul="Pilih lokasi posko" set={(la, lo) => setF((x) => ({ ...x, latitude: la, longitude: lo }))}
        pilihDiPeta={(j) => pilihDiPeta(j, f, (la, lo) => setF((x) => ({ ...x, latitude: la, longitude: lo })))} />
      <div>
        <label htmlFor="pf_ket" className={LABEL}>Keterangan</label>
        <textarea id="pf_ket" name="keterangan" rows={2} maxLength={1000} value={f.keterangan} onChange={ubah('keterangan')} className={INPUT} />
      </div>
      <div className="flex justify-end gap-2 pt-1">
        <button type="button" onClick={tutup} className="px-4 py-2 rounded-lg text-[12.5px] font-bold text-slate-600 hover:bg-slate-100">Batal</button>
        <Simpan />
      </div>
    </form>
  );
}

/** Isian awal form node dari data peta (untuk tombol "Edit lokasi" di pop-up node). */
export const isianNode = (n) => ({ id: String(n.id), node_code: n.node_code || '', node_name: n.node_name || '', desa: n.desa || '',
  latitude: String(n.lat ?? ''), longitude: String(n.lng ?? ''), notes: n.notes || '' });
export const nodeBaru = (desaList, lat = '', lng = '') => ({ ...KOSONG_NODE, desa: desaList.length === 1 ? desaList[0] : '', latitude: lat, longitude: lng });
export const poskoBaru = (lat = '', lng = '') => ({ ...KOSONG_POSKO, latitude: lat, longitude: lng });

/**
 * Form tambah / edit node dan tambah posko (pop-up), dibuka dari menu + di peta.
 *   buka    : { jenis: 'node' | 'posko', data } atau null
 *   pilihPeta(judul, onPilih, onBatal): sembunyikan form, petugas mengetuk peta, lalu form muncul lagi.
 */
export default function KelolaPeta({ buka, setBuka, nodes, jenisPosko, onSelesai, pilihPeta }) {
  const [sembunyi, setSembunyi] = useState(false);
  const desaList = [...new Set(nodes.map((n) => (n.desa || '').trim()).filter(Boolean))].sort();
  const tutup = useCallback(() => { setBuka(null); setSembunyi(false); }, [setBuka]);
  const selesai = useCallback((state) => { onSelesai(state); tutup(); }, [onSelesai, tutup]);

  // isian disimpan di buka.data selama form disembunyikan, supaya tidak hilang
  const pilihDiPeta = (judul, isian, isi) => {
    setBuka((b) => ({ ...b, data: isian }));
    setSembunyi(true);
    pilihPeta(judul, (la, lo) => {
      setBuka((b) => (b ? { ...b, data: { ...b.data, latitude: la, longitude: lo } } : b));
      setSembunyi(false);
      isi(la, lo);
    }, () => setSembunyi(false));
  };

  if (!buka || sembunyi) return null;
  return (
    <Modal judul={buka.jenis === 'node' ? (buka.data.id ? `Edit ${buka.data.node_code}` : 'Tambah Node') : 'Tambah Posko Evakuasi'} tutup={tutup}>
      {buka.jenis === 'node'
        ? <FormNode awal={buka.data} desaList={desaList} onSelesai={selesai} pilihDiPeta={pilihDiPeta} tutup={tutup} />
        : <FormPosko awal={buka.data} jenisPosko={jenisPosko} onSelesai={selesai} pilihDiPeta={pilihDiPeta} tutup={tutup} />}
    </Modal>
  );
}
