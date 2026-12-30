import './globals.css';
import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import Navbar from '@/components/Navbar';
import MobileBottomNav from '@/components/MobileBottomNav';
import Footer from '@/components/Footer';
import Assistant from '@/components/Assistant';
import { ToastProvider } from '@/components/toast';
import { MotionProvider } from '@/components/motion';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap',
});

const siteUrl = (
  process.env.NEXT_PUBLIC_APP_URL ||
  process.env.BETTER_AUTH_URL ||
  'http://localhost:3000'
)
  .trim()
  .replace(/\/+$/, '');

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Bechedaw — Community Buy & Sell Marketplace',
    template: '%s | Bechedaw',
  },
  description:
    'Buy and sell pre-loved items safely across Bangladesh with admin-moderated listings, transparent BDT pricing, and server-verified checkout.',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: siteUrl,
    siteName: 'Bechedaw',
    title: 'Bechedaw — Community Buy & Sell Marketplace',
    description:
      'Buy and sell pre-loved items safely across Bangladesh with admin-moderated listings and server-verified BDT checkout.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Bechedaw — Community Buy & Sell Marketplace',
    description:
      'Buy and sell pre-loved items safely across Bangladesh with admin-moderated listings and server-verified BDT checkout.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={plusJakartaSans.variable}>
      <body className="font-sans">
        <MotionProvider>
          <ToastProvider>
            <Navbar />
            <main className="min-h-[70vh]">{children}</main>
            <div className="pb-16 md:pb-0">
              <Footer />
            </div>
            <MobileBottomNav />
            <Assistant />
          </ToastProvider>
        </MotionProvider>
      </body>
    </html>
  );
}