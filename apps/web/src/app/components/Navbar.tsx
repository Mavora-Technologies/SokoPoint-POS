'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, ArrowRight } from 'lucide-react';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/features', label: 'Features' },
  { href: '/hardware', label: 'Hardware' },
  { href: '/pricing', label: 'Pricing' },
];

export default function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-gray-100">
      <div className="max-w-7xl mx-auto px-6 lg:px-16 h-20 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-3 group shrink-0">
          <div className="bg-white rounded-xl border border-gray-100 p-1.5 shadow-xs flex items-center justify-center group-hover:scale-105 transition-transform">
            <img
              src="/SokoPoint POS Logo.png"
              alt="SokoPoint-POS Logo"
              className="h-9 w-auto object-contain"
            />
          </div>
          <div className="flex flex-col">
            <span className="text-xl font-black tracking-tight text-[#071321] leading-none">
              SokoPoint<span className="text-[#0052FF]">-POS</span>
            </span>
            <span className="text-[10px] font-bold tracking-wider uppercase text-gray-400 mt-0.5">
              Retail &amp; Wholesale ERP
            </span>
          </div>
        </Link>

        {/* Desktop Links */}
        <nav className="hidden md:flex items-center gap-8">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm font-bold transition-colors ${
                  active ? 'text-[#0052FF]' : 'text-gray-600 hover:text-[#071321]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Auth Actions */}
        <div className="hidden md:flex items-center gap-3">
          <Link
            href="/login"
            className="px-4 py-2.5 text-sm font-bold text-[#071321] hover:text-[#0052FF] transition-colors"
          >
            Sign In
          </Link>
          <Link
            href="/register"
            className="px-5 py-2.5 text-sm font-bold text-white bg-[#0052FF] hover:bg-[#0043ce] rounded-xl shadow-sm inline-flex items-center gap-1.5 transition-all"
          >
            Start Free Trial <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden p-2 rounded-xl text-gray-600 hover:bg-gray-100"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-t border-gray-100 px-6 py-5 space-y-4 shadow-lg">
          <div className="flex flex-col space-y-3">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`text-sm font-bold py-1 ${
                  pathname === item.href ? 'text-[#0052FF]' : 'text-gray-700'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="pt-3 border-t border-gray-100 flex flex-col gap-2.5">
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="w-full py-2.5 text-center text-sm font-bold text-[#071321] border border-gray-200 rounded-xl"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              onClick={() => setMobileOpen(false)}
              className="w-full py-2.5 text-center text-sm font-bold text-white bg-[#0052FF] rounded-xl"
            >
              Start Free Trial
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}