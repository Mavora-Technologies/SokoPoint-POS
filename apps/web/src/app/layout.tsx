import type { Metadata } from 'next';
import './globals.css';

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
    <html lang="en">
      <body className="bg-gray-50 text-gray-900 antialiased">{children}</body>
    </html>
  );
}