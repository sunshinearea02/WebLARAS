import './globals.css';
import Navbar from '@/components/Navbar';
import Floating from '@/components/Floating';

export const metadata = {
  title: 'LARAS: Landslide Alert and Rescue Adaptive System',
  description: 'Peringatan dini dan evakuasi longsor untuk warga Pacet, Mojokerto.',
};

export const viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,300..600,0..1,0&display=swap" rel="stylesheet" />
      </head>
      <body className="bg-cream-50 antialiased text-deep-900 overflow-x-hidden">
        <Navbar />
        <Floating />
        {children}
      </body>
    </html>
  );
}
