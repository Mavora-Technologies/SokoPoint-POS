import Link from 'next/link';
import { MapPin, Phone, Mail } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="w-full bg-[#041F56] text-slate-300 border-t border-blue-900/80">
      <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 py-14 lg:py-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12">
        {/* Brand Column */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="bg-white rounded-xl p-1.5 flex items-center justify-center shrink-0">
              <img
                src="/SokoPoint POS Logo.png"
                alt="SokoPoint-POS Logo"
                className="h-8 w-auto object-contain"
              />
            </div>
            <span className="text-xl font-black text-white tracking-tight">SokoPoint-POS</span>
          </div>
          <p className="text-xs sm:text-sm text-blue-100/75 leading-relaxed">
            Enterprise retail, supermarket, and wholesale management platform built by{' '}
            <strong className="text-white">Mavora Technologies Ltd</strong> for East African commerce.
          </p>
        </div>

        {/* Platform */}
        <div className="space-y-3.5">
          <h4 className="text-xs font-black uppercase tracking-widest text-sky-400">Platform</h4>
          <ul className="space-y-2.5 text-xs sm:text-sm font-medium text-blue-100/80">
            <li>
              <Link href="/features" className="hover:text-white transition-colors">
                Retail &amp; Wholesale Features
              </Link>
            </li>
            <li>
              <Link href="/hardware" className="hover:text-white transition-colors">
                POS Hardware &amp; Scanners
              </Link>
            </li>
            <li>
              <Link href="/pricing" className="hover:text-white transition-colors">
                SaaS Pricing Plans
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-white transition-colors">
                Operator Sign In
              </Link>
            </li>
          </ul>
        </div>

        {/* Solutions */}
        <div className="space-y-3.5">
          <h4 className="text-xs font-black uppercase tracking-widest text-sky-400">Industries</h4>
          <ul className="space-y-2.5 text-xs sm:text-sm font-medium text-blue-100/75">
            <li>Supermarkets &amp; Hypermarkets</li>
            <li>Wholesale &amp; Cash-and-Carry Depots</li>
            <li>Mini-Marts &amp; Convenience Stores</li>
            <li>Hardware, Electronics &amp; Agrovet Chains</li>
          </ul>
        </div>

        {/* Contact */}
        <div className="space-y-3.5">
          <h4 className="text-xs font-black uppercase tracking-widest text-sky-400">Nairobi HQ</h4>
          <ul className="space-y-3 text-xs sm:text-sm text-blue-100/80">
            <li className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
              <span>Wood Garden Road, Kilimani, Nairobi, Kenya</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-sky-400 shrink-0" />
              <a href="tel:+254795707823" className="hover:text-white transition-colors">
                +254 (0) 795 707 823
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-sky-400 shrink-0" />
              <a href="mailto:info@mavoratechnologies.com" className="hover:text-white transition-colors break-all">
                info@mavoratechnologies.com
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="w-full border-t border-blue-900/70 px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 py-5">
        <div className="w-full flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-blue-200/70 text-center sm:text-left">
          <p>&copy; {new Date().getFullYear()} Mavora Technologies Ltd. All rights reserved.</p>
          <p>KRA eTIMS Ready &bull; Multi-Tenant Isolated Cloud</p>
        </div>
      </div>
    </footer>
  );
}