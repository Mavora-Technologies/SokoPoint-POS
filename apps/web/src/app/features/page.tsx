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
  ScanLine,
  Layers,
  CheckCircle2,
  TrendingUp,
  ShieldCheck,
  Truck,
  Zap,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

type ModuleKey =
  | 'pos'
  | 'wholesale'
  | 'mpesa'
  | 'inventory'
  | 'branches'
  | 'analytics';

interface CoreModule {
  key: ModuleKey;
  icon: typeof MonitorSmartphone;
  badge: string;
  title: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
}

const CORE_MODULES: CoreModule[] = [
  {
    key: 'pos',
    icon: MonitorSmartphone,
    badge: 'Checkout Lane',
    title: 'High-Speed Touch & Barcode POS',
    description:
      'Sub-second barcode scanning, customizable quick-sell product grids, held-cart suspension, and resilient checkout engineered for peak supermarket rush hours.',
    imageSrc: '/features/pos-checkout.jpg',
    imageAlt: 'High-speed barcode scanning and checkout lane workflow in SokoPoint POS',
  },
  {
    key: 'wholesale',
    icon: Tags,
    badge: 'B2B & Bulk',
    title: 'Wholesale Tier Pricing & B2B Quotes',
    description:
      'Switch seamlessly between retail shelf prices and bulk carton/tier pricing. Convert wholesale quotations into tax invoices and manage approved trade credit limits.',
    imageSrc: '/features/wholesale-tiers.jpg',
    imageAlt: 'Wholesale carton pricing tiers and B2B quotation workflow',
  },
  {
    key: 'mpesa',
    icon: Smartphone,
    badge: 'Payments',
    title: 'M-Pesa Daraja & Multi-Tender Clearing',
    description:
      'Native M-Pesa STK Push, Till/Paybill reconciliation, card terminals, and split-tender payments verified directly on the cashier screen.',
    imageSrc: '/features/mpesa-clearing.jpg',
    imageAlt: 'M-Pesa STK Push and split-tender payment reconciliation',
  },
  {
    key: 'inventory',
    icon: Boxes,
    badge: 'Supply Chain',
    title: 'Real-Time Inventory & Supplier Procurement',
    description:
      'Automatic stock deduction on every sale, supplier purchase orders, goods received notes (GRN), shrinkage write-offs, and automated par-level reorder warnings.',
    imageSrc: '/features/inventory-procurement.jpg',
    imageAlt: 'Real-time warehouse stock levels and supplier procurement loop',
  },
  {
    key: 'branches',
    icon: Building2,
    badge: 'Multi-Site',
    title: 'Multi-Branch & Depot Topology',
    description:
      'Control multiple supermarkets, express outlets, and central warehouses from one HQ dashboard—with inter-branch stock transfers and isolated branch reporting.',
    imageSrc: '/features/multi-branch.jpg',
    imageAlt: 'Multi-branch supermarket and central warehouse network map',
  },
  {
    key: 'analytics',
    icon: BarChart3,
    badge: 'Intelligence',
    title: 'Gross Margin, AI Copilot & Audit Logs',
    description:
      'Track SKU profitability matrices (Stars, Plowhorses, Puzzles, Dogs), blind cashier till variance, KRA eTIMS VAT exports, and full system audit trails.',
    imageSrc: '/features/analytics-audit.jpg',
    imageAlt: 'SKU gross margin analytics and immutable audit log stream',
  },
];

function CreativeModuleArtwork({ moduleKey }: { moduleKey: ModuleKey }) {
  switch (moduleKey) {
    case 'pos':
      return (
        <div className="w-full h-full bg-gradient-to-br from-[#041F56] via-[#072B73] to-[#0554F4] p-4 flex flex-col justify-between text-white relative overflow-hidden">
          <div className="flex items-center justify-between text-[10px] font-mono text-sky-200">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/10">
              <ScanLine className="w-3 h-3 text-[#38BDF8]" /> LASER + QR SCAN
            </span>
            <span className="text-emerald-300 font-semibold">&lt; 120ms</span>
          </div>
          <div className="grid grid-cols-3 gap-2 my-auto py-2">
            <div className="col-span-2 bg-white/10 border border-white/15 rounded-lg p-2.5 space-y-1.5">
              <div className="h-2 w-20 rounded bg-sky-300/80" />
              <div className="h-1.5 w-full rounded bg-white/20" />
              <div className="h-1.5 w-3/4 rounded bg-white/20" />
              <div className="pt-1 flex items-center justify-between text-[10px] font-mono">
                <span className="text-sky-200">Cart #1048</span>
                <span className="text-white font-bold">HOLD / SPLIT</span>
              </div>
            </div>
            <div className="bg-[#38BDF8]/20 border border-[#38BDF8]/40 rounded-lg p-2.5 flex flex-col items-center justify-center text-center">
              <Zap className="w-5 h-5 text-[#38BDF8] mb-1" />
              <span className="text-[10px] font-bold">Instant Till</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {[28, 12, 22, 8, 26, 14, 20, 10, 30].map((w, idx) => (
              <span
                key={idx}
                style={{ width: `${w}%` }}
                className="h-1.5 rounded-full bg-white/40"
              />
            ))}
          </div>
        </div>
      );

    case 'wholesale':
      return (
        <div className="w-full h-full bg-gradient-to-br from-[#EFF6FF] via-white to-[#E0F2FE] p-4 flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0554F4] bg-blue-100 px-2.5 py-0.5 rounded-full">
              Volume Tiers
            </span>
            <span className="text-[10px] font-mono text-slate-500">QUOTE &rarr; INV</span>
          </div>
          <div className="grid grid-cols-3 gap-2 items-end pt-2">
            <div className="bg-white border border-blue-100 rounded-xl p-2 shadow-2xs">
              <p className="text-[9px] font-bold text-slate-400">1–9 CTNS</p>
              <p className="text-xs font-extrabold text-[#041F56] mt-0.5">Retail</p>
              <div className="mt-1.5 h-1.5 w-2/3 rounded bg-blue-200" />
            </div>
            <div className="bg-white border-2 border-[#0554F4] rounded-xl p-2.5 shadow-sm">
              <p className="text-[9px] font-extrabold text-[#0554F4]">10–49 CTNS</p>
              <p className="text-xs font-extrabold text-[#041F56] mt-0.5">Tier B -8%</p>
              <div className="mt-1.5 h-1.5 w-4/5 rounded bg-[#0554F4]/60" />
            </div>
            <div className="bg-[#041F56] text-white rounded-xl p-2 shadow-sm">
              <p className="text-[9px] font-bold text-sky-300">50+ CTNS</p>
              <p className="text-xs font-extrabold mt-0.5">Depot -15%</p>
              <div className="mt-1.5 h-1.5 w-full rounded bg-[#38BDF8]" />
            </div>
          </div>
          <div className="flex items-center justify-between text-[10px] font-semibold text-[#041F56] pt-1">
            <span className="inline-flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-[#0554F4]" /> B2B Credit Terms Ready
            </span>
            <span className="text-[#0554F4]">Auto-Invoice</span>
          </div>
        </div>
      );

    case 'mpesa':
      return (
        <div className="w-full h-full bg-gradient-to-tr from-[#041F56] via-[#0554F4] to-[#0EA5E9] p-4 flex flex-col justify-between text-white relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] font-bold tracking-wide">
              DARAJA STK &amp; TILL
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-mono bg-emerald-400/20 text-emerald-200 px-2 py-0.5 rounded-full">
              <CheckCircle2 className="w-3 h-3" /> VERIFIED
            </span>
          </div>
          <div className="bg-white/12 backdrop-blur-xs border border-white/20 rounded-xl p-3 flex items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="text-[10px] uppercase tracking-wider text-sky-200 font-bold">
                Instant Callback Match
              </p>
              <p className="text-sm font-extrabold tracking-tight">
                M-Pesa + Cash + Card
              </p>
              <p className="text-[10px] font-mono text-white/80">
                Receipt &amp; Paybill Auto-Cleared
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-white text-[#0554F4] flex items-center justify-center shrink-0 shadow-md">
              <Smartphone className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-center justify-between text-[10px] text-sky-100 font-medium">
            <span>Zero Manual Receipt Typing</span>
            <span>Real-Time Till Sync</span>
          </div>
        </div>
      );

    case 'inventory':
      return (
        <div className="w-full h-full bg-gradient-to-br from-[#F8FAFC] via-[#EFF6FF] to-sky-100/70 p-4 flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between text-[10px] font-bold text-[#041F56]">
            <span className="inline-flex items-center gap-1">
              <Truck className="w-3.5 h-3.5 text-[#0554F4]" /> PO &rarr; GRN &rarr; STOCK
            </span>
            <span className="px-2 py-0.5 rounded bg-blue-600/10 text-[#0554F4] font-mono">
              PAR AUTO-ALERT
            </span>
          </div>
          <div className="space-y-2 my-auto">
            <div className="bg-white rounded-lg p-2 border border-blue-100 flex items-center justify-between text-[11px]">
              <span className="font-bold text-[#041F56]">Central Depot Stock</span>
              <span className="font-mono text-xs font-extrabold text-[#0554F4]">Live Sync</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[10px]">
              <div className="bg-white rounded-lg p-2 border border-blue-100">
                <span className="text-slate-400 block">Goods Received</span>
                <span className="font-bold text-[#041F56]">Batch &amp; Expiry</span>
              </div>
              <div className="bg-white rounded-lg p-2 border border-blue-100">
                <span className="text-slate-400 block">Shrinkage Control</span>
                <span className="font-bold text-[#041F56]">Audit Write-Offs</span>
              </div>
            </div>
          </div>
          <div className="w-full bg-blue-100 h-1.5 rounded-full overflow-hidden">
            <div className="bg-[#0554F4] h-full w-4/5 rounded-full" />
          </div>
        </div>
      );

    case 'branches':
      return (
        <div className="w-full h-full bg-gradient-to-br from-[#041F56] to-[#0B3B91] p-4 flex flex-col justify-between text-white relative overflow-hidden">
          <div className="flex items-center justify-between text-[10px] font-bold text-sky-200">
            <span>HQ COMMAND</span>
            <span className="font-mono text-[#38BDF8]">ISOLATED TENANT</span>
          </div>
          <div className="grid grid-cols-3 gap-2 items-center my-auto text-center">
            <div className="bg-white/10 border border-white/15 rounded-lg p-2">
              <p className="text-[10px] font-bold">Branch A</p>
              <p className="text-[9px] text-sky-200 mt-0.5">Supermarket</p>
            </div>
            <div className="bg-[#0554F4] border border-sky-300/50 rounded-xl p-2.5 shadow-md">
              <Building2 className="w-4 h-4 mx-auto text-white mb-0.5" />
              <p className="text-[10px] font-extrabold">HQ &amp; Depot</p>
            </div>
            <div className="bg-white/10 border border-white/15 rounded-lg p-2">
              <p className="text-[10px] font-bold">Branch B</p>
              <p className="text-[9px] text-sky-200 mt-0.5">Express / Bulk</p>
            </div>
          </div>
          <div className="text-center text-[10px] font-medium text-sky-200">
            Inter-branch transfers &amp; branch-level P&amp;L
          </div>
        </div>
      );

    case 'analytics':
    default:
      return (
        <div className="w-full h-full bg-gradient-to-br from-white via-[#F4F7FB] to-blue-50 p-4 flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#041F56]">
              <TrendingUp className="w-3.5 h-3.5 text-[#0554F4]" /> SKU Margin &amp; eTIMS
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#0554F4]">
              <ShieldCheck className="w-3.5 h-3.5" /> Audit Trail
            </span>
          </div>
          <div className="flex items-end gap-2 h-20 pt-2 px-1">
            {[42, 68, 54, 88, 76, 96, 82].map((height, idx) => (
              <div
                key={idx}
                style={{ height: `${height}%` }}
                className={`flex-1 rounded-t-md ${
                  idx === 5
                    ? 'bg-[#0554F4]'
                    : idx === 3
                    ? 'bg-[#0EA5E9]'
                    : 'bg-blue-200/80'
                }`}
              />
            ))}
          </div>
          <div className="flex items-center justify-between text-[10px] font-semibold text-slate-600">
            <span>Stars &bull; Plowhorses &bull; Puzzles &bull; Dogs</span>
            <span className="font-mono text-[#041F56]">VAT 16%</span>
          </div>
        </div>
      );
  }
}

function ModuleVisual({
  moduleKey,
  src,
  alt,
}: {
  moduleKey: ModuleKey;
  src: string;
  alt: string;
}) {
  const [hasImageError, setHasImageError] = useState(false);

  return (
    <div className="relative w-full aspect-[16/9] rounded-xl sm:rounded-2xl overflow-hidden bg-[#F4F7FB] border border-blue-100 mb-5 shrink-0">
      {!hasImageError ? (
        <img
          src={src}
          alt={alt}
          className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
          onError={() => setHasImageError(true)}
        />
      ) : (
        <CreativeModuleArtwork moduleKey={moduleKey} />
      )}
    </div>
  );
}

function FeaturesHeroShowcase() {
  const [hasCustomHeroImage, setHasCustomHeroImage] = useState(true);

  return (
    <div className="rounded-2xl sm:rounded-3xl p-2.5 sm:p-3.5 bg-white border border-blue-200/90 shadow-xl shadow-blue-950/10">
      <div className="relative aspect-[16/10] w-full rounded-xl sm:rounded-2xl overflow-hidden bg-gradient-to-br from-[#041F56] via-[#072B73] to-[#0554F4]">
        {hasCustomHeroImage ? (
          <img
            src="/features/features-hero.jpg"
            alt="SokoPoint POS unified retail, wholesale, inventory, and M-Pesa platform architecture"
            className="w-full h-full object-cover object-center block"
            onError={() => setHasCustomHeroImage(false)}
          />
        ) : (
          <div className="w-full h-full p-4 sm:p-6 flex flex-col justify-between text-white">
            <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
              <span className="px-2.5 py-1 rounded-full bg-white/12 text-sky-200 border border-white/15">
                SOKOPOINT SUITE MAP
              </span>
              <span className="text-emerald-300 font-semibold">MULTI-BRANCH SYNC</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3 my-auto">
              <div className="bg-white/10 border border-white/15 rounded-xl p-3">
                <p className="text-[10px] uppercase tracking-wider text-sky-200 font-bold">
                  01 &bull; Checkout
                </p>
                <p className="text-xs sm:text-sm font-extrabold mt-0.5">
                  Barcode POS
                </p>
              </div>
              <div className="bg-white/10 border border-white/15 rounded-xl p-3">
                <p className="text-[10px] uppercase tracking-wider text-sky-200 font-bold">
                  02 &bull; Bulk B2B
                </p>
                <p className="text-xs sm:text-sm font-extrabold mt-0.5">
                  Wholesale Tiers
                </p>
              </div>
              <div className="bg-white/10 border border-white/15 rounded-xl p-3">
                <p className="text-[10px] uppercase tracking-wider text-sky-200 font-bold">
                  03 &bull; Payments
                </p>
                <p className="text-xs sm:text-sm font-extrabold mt-0.5">
                  M-Pesa Daraja
                </p>
              </div>
              <div className="bg-white/10 border border-white/15 rounded-xl p-3">
                <p className="text-[10px] uppercase tracking-wider text-sky-200 font-bold">
                  04 &bull; Supply Chain
                </p>
                <p className="text-xs sm:text-sm font-extrabold mt-0.5">
                  POs &amp; Inventory
                </p>
              </div>
              <div className="bg-white/10 border border-white/15 rounded-xl p-3">
                <p className="text-[10px] uppercase tracking-wider text-sky-200 font-bold">
                  05 &bull; Outlets
                </p>
                <p className="text-xs sm:text-sm font-extrabold mt-0.5">
                  Branch Transfers
                </p>
              </div>
              <div className="bg-[#38BDF8]/20 border border-[#38BDF8]/40 rounded-xl p-3">
                <p className="text-[10px] uppercase tracking-wider text-sky-200 font-bold">
                  06 &bull; Governance
                </p>
                <p className="text-xs sm:text-sm font-extrabold mt-0.5">
                  Margin &amp; Audit
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-sky-100">
              <span>Kilimani, Nairobi &bull; Built by Mavora Technologies</span>
              <span className="font-mono text-[#38BDF8]">KRA eTIMS READY</span>
            </div>
          </div>
        )}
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
  );
}

export default function FeaturesPage() {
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

          {/* Right Column: Distinct Features Hero Visual */}
          <div className="lg:col-span-5 w-full min-w-0">
            <FeaturesHeroShowcase />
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
                    moduleKey={mod.key}
                    src={mod.imageSrc}
                    alt={mod.imageAlt}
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