/** Tampilan sementara saat data halaman sedang diambil. */
export default function Loading() {
  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 flex items-center gap-3 text-deep-500 text-[14px]">
      <span className="w-4 h-4 rounded-full border-2 border-teal-500 border-t-transparent animate-spin" aria-hidden="true" />
      Memuat data LARAS…
    </div>
  );
}
