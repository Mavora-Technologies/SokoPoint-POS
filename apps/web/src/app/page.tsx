'use client';

import Link from 'next/link';
import {
  ShieldCheck,
  Zap,
  Boxes,
  BarChart3,
  Check,
  Phone,
  Mail,
  ArrowRight,
  Store,
} from 'lucide-react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';

export default function LandingPage() {
  return (
    <div className="min-h-screen w-full bg-white text-gray-900 flex flex-col justify-between font-sans selection:bg-[#366498] selection:text-white overflow-x-hidden">
      <Navbar />

      {/* Hero Section */}
      <main className="flex-1 w-full flex flex-col items-center justify-start text-center px-6 lg:px-16 pt-14 pb-24 lg:pt-20 lg:pb-32 relative overflow-hidden bg-gradient-to-b from-[#8BCBF0]/20 via-[#CBEBD0]/25 to-white">
        <div className="relative z-10 w-full max-w-5xl mx-auto space-y-8">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#CBEBD0]/80 text-[#071321] text-xs sm:text-sm font-bold tracking-wide shadow-xs border border-[#8BCBF0]">
            <ShieldCheck className="w-4 h-4 text-[#0052FF]" />
            <span>Enterprise Retail, Wholesale &amp; Supermarket Operating System for Kenya</span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.12] text-[#071321]">
            Intelligent Supermarket &amp;{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#0052FF] to-[#00a896]">
              Wholesale POS Platform
            </span>
          </h1>

          <p className="text-gray-700 text-lg lg:text-xl max-w-3xl mx-auto font-normal leading-relaxed">
            Unify high-speed barcode checkout, multi-branch warehouse inventory, wholesale tier pricing, M-Pesa Daraja settlements, and KRA eTIMS fiscal compliance in one real-time platform.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <Link
              href="/register"
              className="w-full sm:w-auto px-8 py-4 text-sm font-bold text-white bg-[#0052FF] hover:bg-[#0043ce] rounded-xl shadow-lg shadow-[#0052FF]/20 inline-flex items-center justify-center gap-2 transition-all"
            >
              Launch Your Store Workspace <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/features"
              className="w-full sm:w-auto px-8 py-4 text-sm font-bold text-[#071321] bg-white hover:bg-gray-50 border border-gray-200 rounded-xl shadow-xs inline-flex items-center justify-center gap-2 transition-all"
            >
              Explore Platform Modules
            </Link>
          </div>
        </div>
      </main>

      {/* Core Capabilities Section */}
      <section id="features" className="w-full px-6 lg:px-16 py-24 bg-[#f8f9fc] border-t border-gray-100">
        <div className="max-w-7xl mx-auto space-y-16">
          <div className="text-center space-y-4 max-w-3xl mx-auto">
            <span className="text-xs font-black tracking-[0.2em] text-[#00a896] uppercase">
              Unified Commerce Engine
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-[#071321]">
              What SokoPoint POS Covers
            </h2>
            <p className="text-gray-600 text-lg">
              Built for high-volume supermarket lanes, mini-marts, and bulk cash-and-carry wholesale depots.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full">
            <div className="bg-white p-8 lg:p-10 rounded-3xl border border-gray-100 shadow-lg flex flex-col justify-between hover:border-[#0052FF] transition-all group">
              <div className="space-y-5">
                <div className="w-14 h-14 rounded-2xl bg-[#eef5ff] text-[#0052FF] flex items-center justify-center border border-[#d6e6ff] group-hover:scale-110 transition-transform">
                  <Zap className="w-7 h-7" />
                </div>
                <h3 className="text-xl lg:text-2xl font-bold text-[#071321]">
                  Lightning-Fast Checkout Tills
                </h3>
                <p className="text-gray-600 text-base leading-relaxed">
                  Scan barcodes in milliseconds and settle carts with M-Pesa STK Push, cash, card, split tenders, or approved B2B customer credit—complete with instant 80mm thermal receipts.
                </p>
              </div>
            </div>

            <div className="bg-white p-8 lg:p-10 rounded-3xl border border-gray-100 shadow-lg flex flex-col justify-between hover:border-[#00a896] transition-all group">
              <div className="space-y-5">
                <div className="w-14 h-14 rounded-2xl bg-[#e6fbf8] text-[#00a896] flex items-center justify-center border border-[#b8f2ea] group-hover:scale-110 transition-transform">
                  <Boxes className="w-7 h-7" />
                </div>
                <h3 className="text-xl lg:text-2xl font-bold text-[#071321]">
                  Multi-Warehouse &amp; SKU Control
                </h3>
                <p className="text-gray-600 text-base leading-relaxed">
                  Track stock levels across branches and central depots in real time. Manage carton-to-piece unit conversions, supplier purchase orders, shrinkage logs, and automated par-level reorder alerts.
                </p>
              </div>
            </div>

            <div className="bg-white p-8 lg:p-10 rounded-3xl border border-gray-100 shadow-lg flex flex-col justify-between hover:border-[#0052FF] transition-all group">
              <div className="space-y-5">
                <div className="w-14 h-14 rounded-2xl bg-[#eef5ff] text-[#0052FF] flex items-center justify-center border border-[#d6e6ff] group-hover:scale-110 transition-transform">
                  <BarChart3 className="w-7 h-7" />
                </div>
                <h3 className="text-xl lg:text-2xl font-bold text-[#071321]">
                  Executive Telemetry &amp; Audit Ledger
                </h3>
                <p className="text-gray-600 text-base leading-relaxed">
                  Monitor gross margin per SKU, blind cashier shift variance, treasury AR/AP clearing, and an immutable append-only audit trail across every branch.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="w-full px-6 lg:px-16 py-24 bg-white border-t border-gray-100">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#eef5ff] text-[#0052FF] text-sm font-bold border border-[#d6e6ff]">
              <Store className="w-4 h-4" />
              <span>About SokoPoint POS</span>
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#071321] tracking-tight leading-tight">
              Powering Kenyan Retail Chains &amp; Wholesale Distributors
            </h2>
            <p className="text-gray-700 text-base lg:text-lg leading-relaxed">
              Engineered by <strong className="text-[#071321]">Mavora Technologies Ltd</strong> in Kilimani, Nairobi, SokoPoint POS eliminates stock shrinkage, manual ledger errors, and slow checkout queues. Every tenant operates in a strictly isolated cloud workspace with real-time branch synchronization.
            </p>
          </div>

          <div className="bg-gradient-to-br from-[#eef5ff] to-[#e6fbf8] p-8 lg:p-12 rounded-3xl border border-[#d6e6ff] shadow-lg space-y-6">
            <h3 className="text-2xl font-bold text-[#071321]">Why Retail &amp; Wholesale Leaders Choose Us</h3>
            <ul className="space-y-5 text-base text-gray-700">
              <li className="flex items-start gap-3.5">
                <span className="w-6 h-6 rounded-full bg-[#00a896] text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5" />
                </span>
                <span>Dual retail &amp; wholesale pricing tiers with bulk volume discounts and B2B quotations.</span>
              </li>
              <li className="flex items-start gap-3.5">
                <span className="w-6 h-6 rounded-full bg-[#00a896] text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5" />
                </span>
                <span>KRA eTIMS &amp; VAT (16%) ready tax invoices, cash shift drift alerts, and general ledger journals.</span>
              </li>
              <li className="flex items-start gap-3.5">
                <span className="w-6 h-6 rounded-full bg-[#00a896] text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5" />
                </span>
                <span>Role-based access control for Cashiers, Branch Managers, Storekeepers, and Accountants.</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="w-full px-6 lg:px-16 py-24 bg-[#f8f9fc] border-t border-gray-100">
        <div className="w-full max-w-5xl mx-auto text-center space-y-12">
          <div className="space-y-4">
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#071321] tracking-tight">
              Get in Touch with Mavora Technologies
            </h2>
            <p className="text-gray-600 text-lg max-w-2xl mx-auto">
              Ready to modernize your supermarket, mini-mart, or wholesale depot? Reach our Kilimani team for onboarding, hardware procurement, or custom ERP deployment.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 lg:gap-8 w-full pt-2">
            <a
              href="tel:+254795707823"
              className="bg-white hover:border-[#0052FF] border border-gray-200 p-8 rounded-3xl flex flex-col items-center justify-center text-center transition-all shadow-md group"
            >
              <div className="w-14 h-14 rounded-2xl bg-[#eef5ff] text-[#0052FF] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Phone className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-1">
                Call / WhatsApp Sales
              </span>
              <span className="text-lg lg:text-xl font-extrabold text-[#071321]">
                +254 (0) 795 707 823
              </span>
            </a>

            <a
              href="mailto:info@mavoratechnologies.com"
              className="bg-white hover:border-[#0052FF] border border-gray-200 p-8 rounded-3xl flex flex-col items-center justify-center text-center transition-all shadow-md group"
            >
              <div className="w-14 h-14 rounded-2xl bg-[#e6fbf8] text-[#00a896] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Mail className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-1">
                Email Enterprise Support
              </span>
              <span className="text-lg lg:text-xl font-extrabold text-[#071321] break-all">
                info@mavoratechnologies.com
              </span>
            </a>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}