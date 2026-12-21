/** Halaman Data Sensor sudah digabung ke Dashboard Sensor (bagian "Data lengkap"). Tautan lama dialihkan. */
import { redirect } from 'next/navigation';

export default function Halaman() {
  redirect('/data-teknis#data-lengkap');
}
