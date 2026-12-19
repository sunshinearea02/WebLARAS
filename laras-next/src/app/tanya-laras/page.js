/**
 * Tanya LARAS sekarang berupa pop-up di semua halaman (lihat components/Floating.jsx).
 * Alamat lama /tanya-laras (dari web Laravel) tetap jalan: dialihkan ke beranda dan pop-up chat langsung terbuka.
 */
import { redirect } from 'next/navigation';

export default function Halaman() {
  redirect('/#tanya-laras');
}
