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
  Play,
  ExternalLink,
  Smartphone,
  Building2,
  ScanBarcode,
  Printer,
} from 'lucide-react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';

const HERO_PILLS = [
  'Safaricom M-Pesa Daraja',
  'Barcode POS & Wholesale Tiers',
  'Multi-Warehouse & SKU Control',
  'KRA eTIMS & Multi-Branch Sync',
];

const HERO_STRIP_CARDS = [
  {
    title: 'M-Pesa Daraja Integration',
    subtitle: 'Instant STK Push & C2B Till reconciliation',
    icon: Smartphone,
    accent: 'text-[#0554F4] bg-blue-50',
  },
  {
    title: 'Multi-Branch Management',
    subtitle: 'Centralized control with strict outlet isolation',
    icon: Building2,
    accent: 'text-[#0EA5E9] bg-sky-50',
  },
  {
    title: 'Real-Time Inventory & SKUs',
    subtitle: 'Carton-to-piece stock deduction & par alerts',
    icon: Boxes,
    accent: 'text-[#0554F4] bg-blue-50',
  },
  {
    title: 'Barcode & Wholesale Engine',
    subtitle: 'Bulk tier pricing, quotes, POs & stock transfers',
    icon: ScanBarcode,
    accent: 'text-indigo-600 bg-indigo-50',
  },
  {
    title: 'Business Analytics & BI',
    subtitle: 'Live revenue, SKU gross margin & Z-reports',
    icon: BarChart3,
    accent: 'text-[#0554F4] bg-blue-50',
  },
  {
    title: 'POS Hardware Compatibility',
    subtitle: 'Touch terminals, 80mm thermal printers & drawers',
    icon: Printer,
    accent: 'text-[#0EA5E9] bg-sky-50',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen w-full max-w-full bg-white text-slate-900 flex flex-col justify-between font-sans selection:bg-[#0554F4] selection:text-white overflow-x-hidden">
      <Navbar />

      {/* Split-Column Hero + Bottom 6-Card Capability Strip */}
      <main className="w-full flex-1 flex flex-col justify-between relative overflow-x-clip bg-[#041F56]">
        {/* Atmospheric Background Image + Soft Overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <img
            src="/sokopoint-pos-hero.jpg"
            alt=""
            className="w-full h-full object-cover object-center opacity-20 scale-105 blur-[2px]"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-[#041F56]/92 via-[#072B73]/85 to-[#0554F4]/75" />
        </div>

        {/* Main Split Content */}
        <div className="relative z-10 w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 pt-8 sm:pt-12 lg:pt-14 pb-10 lg:pb-12 flex-1 flex items-center">
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 xl:gap-12 items-center min-w-0">
            {/* Left Column: Brand Pill, Headline, Copy, CTAs, 2x2 Highlights */}
            <div className="lg:col-span-6 xl:col-span-6 space-y-5 sm:space-y-6 text-left min-w-0">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/12 backdrop-blur-xs text-sky-200 text-[11px] sm:text-xs font-semibold tracking-wide border border-white/15 max-w-full">
                <span className="h-2 w-2 rounded-full bg-[#38BDF8] shrink-0" />
                <span className="truncate">
                  SOKOPOINT POS &nbsp;|&nbsp; Smart Retail, Supermarket &amp; Wholesale by Mavora Technologies
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl xl:text-[3.5rem] 2xl:text-[4.25rem] font-extrabold tracking-tight leading-[1.08] text-white">
                Complete Retail &amp; Wholesale{' '}
                <span className="text-[#38BDF8]">Management.</span>{' '}
                <span className="block text-white/95 mt-1">
                  All in One Platform.
                </span>
              </h1>

              <p className="text-blue-100/90 text-sm sm:text-base lg:text-[17px] max-w-2xl font-normal leading-relaxed">
                Run your supermarket, retail chain, or wholesale depot smarter with SokoPoint POS. Connect high-speed checkout tills, bulk tier pricing, warehouse inventory, procurement, M-Pesa Daraja settlements, and executive analytics through one unified platform.
              </p>

              {/* CTA Row */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <Link
                  href="/register"
                  className="w-full sm:w-auto px-6 sm:px-7 py-3.5 text-xs sm:text-sm font-bold text-white bg-[#0554F4] hover:bg-[#1663ff] rounded-xl shadow-lg shadow-blue-950/40 inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] whitespace-nowrap"
                >
                  <span>Request a Live Demo</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </Link>
                <Link
                  href="/features"
                  className="w-full sm:w-auto px-6 sm:px-7 py-3.5 text-xs sm:text-sm font-bold text-[#041F56] bg-white hover:bg-blue-50 rounded-xl shadow-xs inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap"
                >
                  <span>Explore the Platform</span>
                </Link>
              </div>

              {/* 2x2 Quick Feature Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 pt-2 text-xs sm:text-[13px] font-medium text-blue-100">
                {HERO_PILLS.map((item) => (
                  <div key={item} className="flex items-center gap-2 min-w-0">
                    <span className="h-2 w-2 rounded-full bg-[#38BDF8] shrink-0" />
                    <span className="truncate">{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Column: Framed POS Terminal Showcase Card */}
            <div className="lg:col-span-6 xl:col-span-6 w-full min-w-0 space-y-3">
              <div className="rounded-2xl bg-[#061838]/95 border border-white/15 shadow-2xl shadow-black/40 overflow-hidden backdrop-blur-md">
                {/* Window Chrome Top Bar */}
                <div className="px-4 py-2.5 bg-[#0A224D] border-b border-white/10 flex items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex items-center gap-1.5 shrink-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                    </span>
                    <span className="font-mono text-blue-200/80 truncate">
                      sokopoint.mavoratechnologies.com &bull; POS &amp; Analytics
                    </span>
                  </div>
                  <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/10 text-blue-100 font-medium shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8]" />
                    Live Terminal
                  </span>
                </div>

                {/* Image Showcase */}
                <div className="relative aspect-[16/10] w-full bg-[#041F56] overflow-hidden group">
                  <img
                    src="/sokopoint-pos-hero.jpg"
                    alt="SokoPoint POS terminal displaying Executive Overview dashboard with barcode scanner and M-Pesa payment terminal"
                    className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#041F56]/75 via-transparent to-transparent" />

                  <Link
                    href="/login"
                    className="absolute inset-0 flex items-center justify-center"
                    aria-label="Sign in to access SokoPoint POS Terminal"
                  >
                    <span className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-[#041F56]/85 hover:bg-[#0554F4] text-white text-xs sm:text-sm font-bold border border-white/20 shadow-lg backdrop-blur-xs transition-all">
                      <Play className="w-4 h-4 fill-current" />
                      <span>Sign In to POS Terminal</span>
                    </span>
                  </Link>

                  <div className="hidden sm:flex items-center gap-2 absolute bottom-3 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-[#041F56]/85 text-blue-100 text-[11px] font-medium border border-white/15 backdrop-blur-xs whitespace-nowrap">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8]" />
                    <span>Turnover &amp; Tax &bull; Stock Valuation &bull; Multi-Branch &bull; Top SKUs</span>
                  </div>
                </div>

                {/* Card Footer Bar */}
                <div className="px-4 py-2.5 bg-[#071D44] flex items-center justify-between gap-2 text-xs text-blue-100">
                  <span className="font-semibold truncate">
                    Sell Smarter with SokoPoint-POS by Mavora Technologies
                  </span>
                  <Link
                    href="/features"
                    className="inline-flex items-center gap-1 text-sky-300 hover:text-white font-semibold shrink-0 whitespace-nowrap"
                  >
                    <span>View Modules</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom 6-Card Feature Strip (Anchored at Bottom of Hero) */}
        <div className="relative z-10 w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 pb-6 sm:pb-8">
          <div className="w-full grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4 min-w-0">
            {HERO_STRIP_CARDS.map(({ title, subtitle, icon: Icon, accent }) => (
              <div
                key={title}
                className="bg-white/95 backdrop-blur-xs rounded-xl p-3.5 sm:p-4 border border-blue-100 shadow-lg shadow-blue-950/15 hover:border-[#0554F4] transition-all flex items-start gap-3 min-w-0"
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${accent}`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0 text-left">
                  <h2 className="text-xs sm:text-[13px] font-bold text-[#041F56] leading-snug">
                    {title}
                  </h2>
                  <p className="text-[11px] text-slate-500 leading-snug mt-0.5 line-clamp-2">
                    {subtitle}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* Core Capabilities Section — Edge-to-Edge */}
      <section
        id="features"
        className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 py-14 sm:py-20 lg:py-24 bg-[#F4F7FB] border-t border-blue-100/80"
      >
        <div className="w-full space-y-10 sm:space-y-12 lg:space-y-14 min-w-0">
          <div className="text-center space-y-3 sm:space-y-4 w-full">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-[0.2em] text-[#0554F4] uppercase">
              <ShieldCheck className="w-4 h-4" />
              <span>Unified Commerce Engine</span>
            </span>
            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#041F56]">
              What SokoPoint POS Covers
            </h2>
            <p className="text-slate-600 text-sm sm:text-base lg:text-lg max-w-4xl mx-auto">
              Built for high-volume supermarket lanes, mini-marts, and bulk cash-and-carry wholesale depots.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6 lg:gap-8 w-full">
            <div className="bg-white p-6 sm:p-8 lg:p-10 rounded-2xl sm:rounded-3xl border border-blue-100 shadow-xs hover:shadow-xl hover:border-[#0554F4] transition-all flex flex-col justify-between group min-w-0">
              <div className="space-y-4 sm:space-y-5">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-blue-50 text-[#0554F4] flex items-center justify-center border border-blue-200 group-hover:bg-[#0554F4] group-hover:text-white transition-all">
                  <Zap className="w-6 h-6 sm:w-7 sm:h-7" />
                </div>
                <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-[#041F56]">
                  Lightning-Fast Checkout Tills
                </h3>
                <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                  Scan barcodes in milliseconds and settle carts with M-Pesa STK Push, cash, card, split tenders, or approved B2B customer credit—complete with instant 80mm thermal receipts.
                </p>
              </div>
            </div>

            <div className="bg-white p-6 sm:p-8 lg:p-10 rounded-2xl sm:rounded-3xl border border-blue-100 shadow-xs hover:shadow-xl hover:border-[#0554F4] transition-all flex flex-col justify-between group min-w-0">
              <div className="space-y-4 sm:space-y-5">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-sky-50 text-[#0EA5E9] flex items-center justify-center border border-sky-200 group-hover:bg-[#0EA5E9] group-hover:text-white transition-all">
                  <Boxes className="w-6 h-6 sm:w-7 sm:h-7" />
                </div>
                <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-[#041F56]">
                  Multi-Warehouse &amp; SKU Control
                </h3>
                <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                  Track stock levels across branches and central depots in real time. Manage carton-to-piece unit conversions, supplier purchase orders, shrinkage logs, and automated par-level reorder alerts.
                </p>
              </div>
            </div>

            <div className="bg-white p-6 sm:p-8 lg:p-10 rounded-2xl sm:rounded-3xl border border-blue-100 shadow-xs hover:shadow-xl hover:border-[#0554F4] transition-all flex flex-col justify-between group min-w-0">
              <div className="space-y-4 sm:space-y-5">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-blue-50 text-[#0554F4] flex items-center justify-center border border-blue-200 group-hover:bg-[#0554F4] group-hover:text-white transition-all">
                  <BarChart3 className="w-6 h-6 sm:w-7 sm:h-7" />
                </div>
                <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-[#041F56]">
                  Executive Telemetry &amp; Audit Ledger
                </h3>
                <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                  Monitor gross margin per SKU, blind cashier shift variance, treasury AR/AP clearing, and an immutable append-only audit trail across every branch.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About Section — Edge-to-Edge */}
      <section
        id="about"
        className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 py-14 sm:py-20 lg:py-24 bg-white border-t border-blue-100/80"
      >
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 items-center min-w-0">
          <div className="lg:col-span-6 space-y-5 sm:space-y-6 min-w-0">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 text-[#0554F4] text-xs sm:text-sm font-bold border border-blue-200">
              <Store className="w-4 h-4 shrink-0" />
              <span>About SokoPoint POS</span>
            </div>
            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-[#041F56] tracking-tight leading-tight">
              Powering Kenyan Retail Chains &amp; Wholesale Distributors
            </h2>
            <p className="text-slate-600 text-sm sm:text-base lg:text-lg leading-relaxed">
              Engineered by <strong className="text-[#041F56]">Mavora Technologies Ltd</strong> in Kilimani, Nairobi, SokoPoint POS eliminates stock shrinkage, manual ledger errors, and slow checkout queues. Every tenant operates in a strictly isolated cloud workspace with real-time branch synchronization.
            </p>
          </div>

          <div className="lg:col-span-6 bg-gradient-to-br from-[#EFF6FF] to-[#E0F2FE] p-6 sm:p-8 lg:p-12 rounded-2xl sm:rounded-3xl border border-blue-200/80 shadow-md space-y-5 sm:space-y-6 min-w-0">
            <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-[#041F56]">
              Why Retail &amp; Wholesale Leaders Choose Us
            </h3>
            <ul className="space-y-4 sm:space-y-5 text-sm sm:text-base text-slate-700 font-medium">
              <li className="flex items-start gap-3.5">
                <span className="w-6 h-6 rounded-full bg-[#0554F4] text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </span>
                <span>
                  Dual retail &amp; wholesale pricing tiers with bulk volume discounts and B2B quotations.
                </span>
              </li>
              <li className="flex items-start gap-3.5">
                <span className="w-6 h-6 rounded-full bg-[#0554F4] text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </span>
                <span>
                  KRA eTIMS &amp; VAT (16%) ready tax invoices, cash shift drift alerts, and general ledger journals.
                </span>
              </li>
              <li className="flex items-start gap-3.5">
                <span className="w-6 h-6 rounded-full bg-[#0554F4] text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </span>
                <span>
                  Role-based access control for Cashiers, Branch Managers, Storekeepers, and Accountants.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Contact Section — Edge-to-Edge */}
      <section
        id="contact"
        className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 py-14 sm:py-20 lg:py-24 bg-[#F4F7FB] border-t border-blue-100/80"
      >
        <div className="w-full space-y-10 sm:space-y-12 text-center min-w-0">
          <div className="space-y-3 sm:space-y-4 max-w-4xl mx-auto">
            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-[#041F56] tracking-tight">
              Get in Touch with Mavora Technologies
            </h2>
            <p className="text-slate-600 text-sm sm:text-base lg:text-lg max-w-3xl mx-auto">
              Ready to modernize your supermarket, mini-mart, or wholesale depot? Reach our Kilimani team for onboarding, hardware procurement, or custom ERP deployment.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 lg:gap-8 w-full min-w-0">
            <a
              href="tel:+254795707823"
              className="bg-white hover:border-[#0554F4] border border-blue-100 p-6 sm:p-8 lg:p-10 rounded-2xl sm:rounded-3xl flex flex-col items-center justify-center text-center transition-all shadow-xs hover:shadow-lg group min-w-0"
            >
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-blue-50 text-[#0554F4] flex items-center justify-center mb-3 sm:mb-4 group-hover:bg-[#0554F4] group-hover:text-white transition-all">
                <Phone className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                Call / WhatsApp Sales
              </span>
              <span className="text-base sm:text-lg lg:text-xl font-bold text-[#041F56]">
                +254 (0) 795 707 823
              </span>
            </a>

            <a
              href="mailto:info@mavoratechnologies.com"
              className="bg-white hover:border-[#0554F4] border border-blue-100 p-6 sm:p-8 lg:p-10 rounded-2xl sm:rounded-3xl flex flex-col items-center justify-center text-center transition-all shadow-xs hover:shadow-lg group min-w-0"
            >
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-sky-50 text-[#0EA5E9] flex items-center justify-center mb-3 sm:mb-4 group-hover:bg-[#0EA5E9] group-hover:text-white transition-all">
                <Mail className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                Email Enterprise Support
              </span>
              <span className="text-base sm:text-lg lg:text-xl font-bold text-[#041F56] break-all">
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