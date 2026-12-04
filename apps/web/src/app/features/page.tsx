'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  MonitorSmartphone,
  Tags,
  Smartphone,
  Boxes,
  Building2,
  BarChart3,
  ArrowRight,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

interface CoreModule {
  icon: typeof MonitorSmartphone;
  badge: string;
  title: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
  fallbackSrc: string;
}

const CORE_MODULES: CoreModule[] = [
  {
    icon: MonitorSmartphone,
    badge: 'Checkout Lane',
    title: 'High-Speed Touch & Barcode POS',
    description:
      'Sub-second barcode scanning, customizable quick-sell product grids, held-cart suspension, and resilient checkout engineered for peak supermarket rush hours.',
    imageSrc: '/features/pos-checkout.jpg',
    imageAlt: 'SokoPoint POS touchscreen checkout lane with barcode scanner',
    fallbackSrc: '/sokopoint-pos-hero.jpg',
  },
  {
    icon: Tags,
    badge: 'B2B & Bulk',
    title: 'Wholesale Tier Pricing & B2B Quotes',
    description:
      'Switch seamlessly between retail shelf prices and bulk carton/tier pricing. Convert wholesale quotations into tax invoices and manage approved trade credit limits.',
    imageSrc: '/features/wholesale-tiers.jpg',
    imageAlt: 'Wholesale distribution pricing and B2B invoice management in SokoPoint POS',
    fallbackSrc: '/sokopoint-pos-hero.jpg',
  },
  {
    icon: Smartphone,
    badge: 'Payments',
    title: 'M-Pesa Daraja & Multi-Tender Clearing',
    description:
      'Native M-Pesa STK Push, Till/Paybill reconciliation, card terminals, and split-tender payments verified directly on the cashier screen.',
    imageSrc: '/features/mpesa-clearing.jpg',
    imageAlt: 'M-Pesa payment terminal and multi-tender clearing for Kenyan retail',
    fallbackSrc: '/sokopoint-pos-hero.jpg',
  },
  {
    icon: Boxes,
    badge: 'Supply Chain',
    title: 'Real-Time Inventory & Supplier Procurement',
    description:
      'Automatic stock deduction on every sale, supplier purchase orders, goods received notes (GRN), shrinkage write-offs, and automated par-level reorder warnings.',
    imageSrc: '/features/inventory-procurement.jpg',
    imageAlt: 'Supermarket warehouse stock levels and supplier procurement workflow',
    fallbackSrc: '/sokopoint-pos-hero.jpg',
  },
  {
    icon: Building2,
    badge: 'Multi-Site',
    title: 'Multi-Branch & Depot Topology',
    description:
      'Control multiple supermarkets, express outlets, and central warehouses from one HQ dashboard—with inter-branch stock transfers and isolated branch reporting.',
    imageSrc: '/features/multi-branch.jpg',
    imageAlt: 'Multi-branch supermarket and central warehouse synchronization',
    fallbackSrc: '/sokopoint-pos-hero.jpg',
  },
  {
    icon: BarChart3,
    badge: 'Intelligence',
    title: 'Gross Margin, AI Copilot & Audit Logs',
    description:
      'Track SKU profitability matrices (Stars, Plowhorses, Puzzles, Dogs), blind cashier till variance, KRA eTIMS VAT exports, and full system audit trails.',
    imageSrc: '/features/analytics-audit.jpg',
    imageAlt: 'Executive analytics dashboard, gross margin metrics, and security audit trail',
    fallbackSrc: '/sokopoint-pos-hero.jpg',
  },
];

function ModuleVisual({
  src,
  alt,
  fallbackSrc,
}: {
  src: string;
  alt: string;
  fallbackSrc: string;
}) {
  const [imgSrc, setImgSrc] = useState(src);

  return (
    <div className="relative w-full aspect-[16/9] rounded-xl sm:rounded-2xl overflow-hidden bg-[#F4F7FB] border border-blue-100 mb-5 shrink-0">
      <img
        src={imgSrc}
        alt={alt}
        className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
        onError={() => {
          if (imgSrc !== fallbackSrc) {
            setImgSrc(fallbackSrc);
          } else if (imgSrc !== '/SokoPoint POS Logo.png') {
            setImgSrc('/SokoPoint POS Logo.png');
          }
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#041F56]/25 via-transparent to-transparent pointer-events-none" />
    </div>
  );
}

export default function FeaturesPage() {
  const [heroImgSrc, setHeroImgSrc] = useState('/sokopoint-pos-hero.jpg');

  return (
    <div className="min-h-screen w-full max-w-full flex flex-col bg-white font-sans text-slate-900 selection:bg-[#0554F4] selection:text-white overflow-x-hidden">
      <Navbar />

      {/* Edge-to-Edge Hero Section */}
      <main className="w-full flex flex-col justify-center px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 py-12 sm:py-16 lg:py-24 bg-gradient-to-b from-[#EFF6FF] via-[#F4F7FB] to-white relative overflow-x-clip">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-12 left-1/2 -translate-x-1/2 w-[90vw] max-w-[1100px] h-[320px] rounded-full bg-gradient-to-r from-[#0554F4]/12 via-[#0EA5E9]/12 to-[#0554F4]/10 blur-3xl"
        />

        <div className="relative z-10 w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center min-w-0">
          {/* Left Column: Copy & CTAs */}
          <div className="lg:col-span-7 space-y-5 sm:space-y-6 text-center lg:text-left min-w-0">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-100/80 text-[#041F56] text-[11px] sm:text-xs font-bold tracking-widest uppercase border border-blue-200 max-w-full">
              <Sparkles className="w-3.5 h-3.5 text-[#0554F4] shrink-0" />
              <span className="truncate">Platform Capabilities</span>
            </div>

            <h1 className="text-3xl sm:text-5xl xl:text-6xl 2xl:text-[4.25rem] font-extrabold tracking-tight leading-[1.08] text-[#041F56]">
              <span>Engineered for Complete </span>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#0554F4] to-[#0EA5E9]">
                Retail &amp; Wholesale Control
              </span>
            </h1>

            <p className="text-sm sm:text-base lg:text-lg xl:text-xl text-slate-600 max-w-3xl mx-auto lg:mx-0 font-medium leading-relaxed">
              Discover how SokoPoint unifies checkout lanes, bulk wholesale billing, warehouse procurement, M-Pesa collections, and multi-branch accounting into a single cloud platform.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3 sm:gap-4 pt-1">
              <Link
                href="/register"
                className="w-full sm:w-auto px-7 sm:px-8 py-3.5 sm:py-4 text-sm sm:text-base font-bold text-white bg-[#0554F4] hover:bg-[#0441c4] rounded-xl shadow-lg shadow-blue-600/20 inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] whitespace-nowrap"
              >
                <span>Start Free Trial</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Link>
              <Link
                href="/pricing"
                className="w-full sm:w-auto px-7 sm:px-8 py-3.5 sm:py-4 text-sm sm:text-base font-bold text-[#041F56] bg-white border border-blue-200 hover:bg-blue-50/70 rounded-xl shadow-2xs inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap"
              >
                <span>View Pricing Plans</span>
              </Link>
            </div>
          </div>

          {/* Right Column: Live Terminal Visual Preview */}
          <div className="lg:col-span-5 w-full min-w-0">
            <div className="rounded-2xl sm:rounded-3xl p-2 sm:p-3 bg-white border border-blue-200/80 shadow-xl shadow-blue-950/10">
              <div className="relative aspect-[16/10] w-full rounded-xl sm:rounded-2xl overflow-hidden bg-[#041F56]">
                <img
                  src={heroImgSrc}
                  alt="SokoPoint POS checkout terminal and executive operations suite"
                  className="w-full h-full object-cover object-center block"
                  onError={() => {
                    if (heroImgSrc !== '/SokoPoint POS Logo.png') {
                      setHeroImgSrc('/SokoPoint POS Logo.png');
                    }
                  }}
                />
              </div>
              <div className="px-3 py-2.5 flex items-center justify-between gap-2 text-xs text-[#041F56]">
                <span className="font-semibold truncate">
                  Sell Smarter with SokoPoint-POS by Mavora Technologies
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0554F4] shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  6 Core Suites
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Feature Grid Section — Edge-to-Edge */}
      <section className="w-full bg-[#F4F7FB] px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 py-14 sm:py-20 lg:py-24 border-t border-blue-100/80">
        <div className="w-full space-y-10 sm:space-y-12 lg:space-y-14 min-w-0">
          <div className="text-center space-y-3 max-w-4xl mx-auto">
            <span className="text-xs font-extrabold tracking-[0.2em] text-[#0554F4] uppercase">
              Core Modules
            </span>
            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#041F56]">
              Built for the Realities of Kenyan Commerce
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 lg:gap-8 w-full">
            {CORE_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.title}
                  className="bg-white p-5 sm:p-7 lg:p-8 rounded-2xl sm:rounded-3xl shadow-xs border border-blue-100 hover:shadow-xl hover:border-[#0554F4] transition-all flex flex-col group min-w-0"
                >
                  <ModuleVisual
                    src={mod.imageSrc}
                    alt={mod.imageAlt}
                    fallbackSrc={mod.fallbackSrc}
                  />

                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="w-11 h-11 sm:w-12 sm:h-12 bg-blue-50 rounded-xl flex items-center justify-center border border-blue-200 text-[#0554F4] group-hover:bg-[#0554F4] group-hover:text-white transition-all shrink-0">
                      <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-[#0554F4] border border-blue-100 whitespace-nowrap">
                      {mod.badge}
                    </span>
                  </div>

                  <h3 className="text-lg sm:text-xl font-extrabold text-[#041F56] mb-2">
                    {mod.title}
                  </h3>
                  <p className="text-xs sm:text-sm lg:text-[15px] text-slate-600 leading-relaxed font-medium">
                    {mod.description}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Bottom Edge-to-Edge CTA Banner */}
          <div className="w-full bg-white rounded-2xl sm:rounded-3xl p-6 sm:p-10 lg:p-14 shadow-md border border-blue-100 flex flex-col lg:flex-row items-center justify-between gap-6 sm:gap-8 min-w-0">
            <div className="space-y-2.5 max-w-3xl text-center lg:text-left min-w-0">
              <span className="bg-blue-50 text-[#0554F4] border border-blue-200 text-[10px] font-black tracking-widest uppercase px-3 py-1 rounded-full inline-block">
                Get Started Today
              </span>
              <h3 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-[#041F56]">
                Ready to Experience SokoPoint in Action?
              </h3>
              <p className="text-xs sm:text-sm lg:text-base text-slate-600 font-medium leading-relaxed">
                Contact our Kilimani team or schedule a personalized walkthrough to see how SokoPoint streamlines supermarket and wholesale operations.
              </p>
            </div>
            <div className="shrink-0 w-full lg:w-auto">
              <Link
                href="/#contact"
                className="w-full lg:w-auto px-7 sm:px-8 py-3.5 sm:py-4 text-sm sm:text-base font-bold text-white bg-[#0554F4] hover:bg-[#0441c4] rounded-xl shadow-lg shadow-blue-600/20 transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <span>Contact Sales Team</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}