import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'SokoPoint POS | Enterprise Retail, Wholesale & Supermarket Management Platform',
  description:
    'All-in-one cloud POS and ERP operating system for Kenyan supermarkets, retail stores, mini-marts, and wholesale distributors—featuring multi-branch inventory, M-Pesa Daraja integration, wholesale tier pricing, and KRA eTIMS compliance.',
  icons: {
    icon: [{ url: '/SokoPoint POS Logo.png' }],
    shortcut: ['/SokoPoint POS Logo.png'],
    apple: [{ url: '/SokoPoint POS Logo.png' }],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${plusJakartaSans.variable} ${jetbrainsMono.variable}`}>
      <body className={`${plusJakartaSans.className} bg-[#F4F7FB] text-slate-900 antialiased`}>
        {children}
      </body>
    </html>
  );
}