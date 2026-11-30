import Link from 'next/link';
import { MapPin, Phone, Mail } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="w-full bg-[#071321] text-slate-300 border-t border-[#1e3a5f]">
      <div className="max-w-7xl mx-auto px-6 lg:px-16 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        {/* Brand Column */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="bg-white rounded-xl p-1.5 flex items-center justify-center">
              <img
                src="/SokoPoint POS Logo.png"
                alt="SokoPoint-POS Logo"
                className="h-8 w-auto object-contain"
              />
            </div>
            <span className="text-xl font-black text-white tracking-tight">SokoPoint-POS</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Enterprise retail, supermarket, and wholesale management platform built by{' '}
            <strong className="text-white">Mavora Technologies Ltd</strong> for East African commerce.
          </p>
        </div>

        {/* Platform */}
        <div className="space-y-3">
          <h4 className="text-xs font-black uppercase tracking-widest text-[#00c6b5]">Platform</h4>
          <ul className="space-y-2 text-xs font-medium">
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
        <div className="space-y-3">
          <h4 className="text-xs font-black uppercase tracking-widest text-[#00c6b5]">Industries</h4>
          <ul className="space-y-2 text-xs font-medium text-slate-400">
            <li>Supermarkets &amp; Hypermarkets</li>
            <li>Wholesale &amp; Cash-and-Carry Depots</li>
            <li>Mini-Marts &amp; Convenience Stores</li>
            <li>Hardware, Electronics &amp; Agrovet Chains</li>
          </ul>
        </div>

        {/* Contact */}
        <div className="space-y-3">
          <h4 className="text-xs font-black uppercase tracking-widest text-[#00c6b5]">Nairobi HQ</h4>
          <ul className="space-y-2.5 text-xs">
            <li className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#00c6b5] shrink-0 mt-0.5" />
              <span>Wood Garden Road, Kilimani, Nairobi, Kenya</span>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#00c6b5] shrink-0" />
              <a href="tel:+254795707823" className="hover:text-white">
                +254 (0) 795 707 823
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#00c6b5] shrink-0" />
              <a href="mailto:info@mavoratechnologies.com" className="hover:text-white">
                info@mavoratechnologies.com
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#1e3a5f]/70 px-6 lg:px-16 py-5">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-slate-400">
          <p>&copy; {new Date().getFullYear()} Mavora Technologies Ltd. All rights reserved.</p>
          <p>KRA eTIMS Ready &bull; Multi-Tenant Isolated Cloud</p>
        </div>
      </div>
    </footer>
  );
}