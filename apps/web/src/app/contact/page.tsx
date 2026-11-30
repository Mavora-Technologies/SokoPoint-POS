'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  MapPin,
  Phone,
  Mail,
  Send,
  CheckCircle2,
  Clock,
  Building2,
  ArrowRight,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

export default function ContactPage() {
  const [form, setForm] = useState({
    fullName: '',
    businessName: '',
    email: '',
    phone: '',
    topic: 'demo',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const topicLabels: Record<string, string> = {
      demo: 'Schedule a Live Demo / Walkthrough',
      pricing: 'Pricing & Multi-Branch Licensing',
      hardware: 'POS Hardware & Barcode Scanners',
      etims: 'KRA eTIMS & M-Pesa Daraja Integration',
      support: 'Technical Support',
    };

    const subject = encodeURIComponent(
      `[SokoPoint POS Inquiry] ${topicLabels[form.topic] || 'General Inquiry'} - ${form.businessName}`
    );
    const body = encodeURIComponent(
      `Name: ${form.fullName}\nBusiness: ${form.businessName}\nEmail: ${form.email}\nPhone: ${form.phone}\nTopic: ${topicLabels[form.topic] || form.topic}\n\nMessage:\n${form.message}`
    );

    window.location.href = `mailto:info@mavoratechnologies.com?subject=${subject}&body=${body}`;
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#F4F7FB] font-sans text-slate-900 selection:bg-[#0554F4] selection:text-white overflow-x-hidden">
      <Navbar />

      {/* Edge-to-Edge Header Section */}
      <section className="w-full flex flex-col items-center justify-center text-center px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 pt-16 pb-14 sm:pt-20 sm:pb-16 lg:pt-24 lg:pb-20 bg-gradient-to-b from-[#EFF6FF] to-white border-b border-blue-100/80">
        <div className="space-y-4 sm:space-y-5 max-w-4xl mx-auto">
          <span className="text-xs font-black tracking-[0.2em] text-[#0554F4] uppercase">
            Mavora Technologies Support &amp; Sales
          </span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-[#041F56] tracking-tight leading-[1.1]">
            Get in Touch with{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#0554F4] to-[#0EA5E9]">
              Our Team
            </span>
          </h1>
          <p className="text-slate-600 text-base sm:text-lg font-medium leading-relaxed max-w-3xl mx-auto">
            Have questions about SokoPoint POS, M-Pesa Daraja integration, KRA eTIMS compliance, multi-branch warehouse rollouts, or custom POS hardware bundles? We are here to help your retail or wholesale business scale.
          </p>
        </div>
      </section>

      {/* Edge-to-Edge Contact Content Section */}
      <main className="flex-1 w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 py-12 sm:py-16 lg:py-20">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 items-start">
          {/* Left Column: Contact Info Cards */}
          <div className="lg:col-span-4 space-y-5 sm:space-y-6">
            {/* HQ Address Card */}
            <div className="bg-white p-7 sm:p-8 rounded-3xl shadow-sm border border-blue-100 hover:border-[#0554F4] hover:shadow-md transition-all flex flex-col items-start">
              <div className="w-12 h-12 bg-blue-50 border border-blue-200 rounded-xl flex items-center justify-center mb-5 text-[#0554F4]">
                <MapPin className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-extrabold text-[#041F56] mb-2">HQ Address</h3>
              <p className="text-sm text-[#041F56] font-bold">Mavora Technologies Ltd</p>
              <p className="text-sm text-slate-600 font-medium mt-1">
                Concert House, Wood Avenue,
              </p>
              <p className="text-sm text-slate-600 font-medium">Kilimani, Nairobi, Kenya</p>
            </div>

            {/* Phone Card */}
            <div className="bg-white p-7 sm:p-8 rounded-3xl shadow-sm border border-blue-100 hover:border-[#0554F4] hover:shadow-md transition-all flex flex-col items-start">
              <div className="w-12 h-12 bg-blue-50 border border-blue-200 rounded-xl flex items-center justify-center mb-5 text-[#0554F4]">
                <Phone className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-extrabold text-[#041F56] mb-2">Phone / Call Desk</h3>
              <a
                href="tel:+254795707823"
                className="text-base text-[#0554F4] font-extrabold hover:underline mb-2.5"
              >
                +254 795 707 823
              </a>
              <p className="text-xs text-slate-500 font-medium inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#0EA5E9] shrink-0" />
                Monday &ndash; Friday (8:30 AM &ndash; 5:00 PM EAT)
              </p>
            </div>

            {/* Email Card */}
            <div className="bg-white p-7 sm:p-8 rounded-3xl shadow-sm border border-blue-100 hover:border-[#0554F4] hover:shadow-md transition-all flex flex-col items-start">
              <div className="w-12 h-12 bg-sky-50 border border-sky-200 rounded-xl flex items-center justify-center mb-5 text-[#0EA5E9]">
                <Mail className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-extrabold text-[#041F56] mb-2">Email Us</h3>
              <a
                href="mailto:info@mavoratechnologies.com"
                className="text-sm sm:text-base text-[#0554F4] font-extrabold hover:underline break-all"
              >
                info@mavoratechnologies.com
              </a>
              <p className="text-xs text-slate-500 font-medium mt-2">
                Enterprise onboarding, hardware quotes &amp; technical support.
              </p>
            </div>

            {/* Quick Workspace CTA Card */}
            <div className="bg-[#041F56] p-7 sm:p-8 rounded-3xl shadow-lg border border-blue-900 text-white space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-900/90 text-sky-300 text-[11px] font-bold border border-sky-400/30">
                <Building2 className="w-3.5 h-3.5" /> Ready to Launch?
              </div>
              <h3 className="text-lg font-extrabold leading-snug">
                Set Up Your Store Workspace in Minutes
              </h3>
              <p className="text-xs sm:text-sm text-blue-100/75 leading-relaxed">
                Start with isolated multi-branch inventory, barcode POS checkout, and real-time analytics today.
              </p>
              <Link
                href="/register"
                className="w-full py-3 px-4 rounded-xl bg-[#0554F4] hover:bg-[#0441c4] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-all"
              >
                Start Free Trial <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Right Column: Contact Form */}
          <div className="lg:col-span-8 bg-white p-6 sm:p-8 lg:p-12 rounded-3xl shadow-md border border-blue-100">
            <div className="mb-8">
              <h2 className="text-2xl sm:text-3xl font-black text-[#041F56] mb-2">
                Send Us a Message
              </h2>
              <p className="text-sm sm:text-base text-slate-600 font-medium">
                Fill out the form below and our Kilimani sales or engineering team will respond within 24 hours.
              </p>
            </div>

            {submitted && (
              <div className="mb-6 bg-blue-50 border border-blue-200 text-[#041F56] px-4 py-3.5 rounded-2xl text-xs sm:text-sm font-bold flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-[#0554F4] shrink-0 mt-0.5" />
                <span>
                  Your email draft has been prepared for{' '}
                  <span className="text-[#0554F4]">info@mavoratechnologies.com</span>. You can also call or WhatsApp us directly on{' '}
                  <a href="tel:+254795707823" className="underline text-[#0554F4]">
                    +254 795 707 823
                  </a>
                  .
                </span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
                <div className="space-y-2">
                  <label className="block text-xs sm:text-[13px] font-bold text-[#041F56]">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="e.g. Jane Wanjiku"
                    className="w-full px-4 py-3.5 bg-[#F8FAFC] focus:bg-white border border-blue-100 rounded-xl text-sm text-[#041F56] focus:ring-2 focus:ring-[#0554F4] focus:border-[#0554F4] outline-none transition-all placeholder:text-slate-400"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-xs sm:text-[13px] font-bold text-[#041F56]">
                    Supermarket / Wholesale / Store Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.businessName}
                    onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                    placeholder="e.g. Kilimani Fresh Mart & Wholesale"
                    className="w-full px-4 py-3.5 bg-[#F8FAFC] focus:bg-white border border-blue-100 rounded-xl text-sm text-[#041F56] focus:ring-2 focus:ring-[#0554F4] focus:border-[#0554F4] outline-none transition-all placeholder:text-slate-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
                <div className="space-y-2">
                  <label className="block text-xs sm:text-[13px] font-bold text-[#041F56]">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="info@yourstore.co.ke"
                    className="w-full px-4 py-3.5 bg-[#F8FAFC] focus:bg-white border border-blue-100 rounded-xl text-sm text-[#041F56] focus:ring-2 focus:ring-[#0554F4] focus:border-[#0554F4] outline-none transition-all placeholder:text-slate-400"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-xs sm:text-[13px] font-bold text-[#041F56]">
                    Phone / WhatsApp Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+254 700 000 000"
                    className="w-full px-4 py-3.5 bg-[#F8FAFC] focus:bg-white border border-blue-100 rounded-xl text-sm text-[#041F56] focus:ring-2 focus:ring-[#0554F4] focus:border-[#0554F4] outline-none transition-all placeholder:text-slate-400"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs sm:text-[13px] font-bold text-[#041F56]">
                  How can we help you? *
                </label>
                <select
                  required
                  value={form.topic}
                  onChange={(e) => setForm({ ...form, topic: e.target.value })}
                  className="w-full px-4 py-3.5 bg-[#F8FAFC] focus:bg-white border border-blue-100 rounded-xl text-sm font-medium text-[#041F56] focus:ring-2 focus:ring-[#0554F4] focus:border-[#0554F4] outline-none transition-all"
                >
                  <option value="demo">Schedule a Live Demo / Walkthrough</option>
                  <option value="pricing">Pricing &amp; Multi-Branch Licensing Inquiry</option>
                  <option value="hardware">POS Hardware, Barcode Scanners &amp; Printers</option>
                  <option value="etims">KRA eTIMS &amp; M-Pesa Daraja Integration</option>
                  <option value="support">Technical Support</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-xs sm:text-[13px] font-bold text-[#041F56]">
                  Message / Operational Details *
                </label>
                <textarea
                  rows={6}
                  required
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Tell us about your retail stores, supermarket checkout lanes, wholesale depots, and specific requirements..."
                  className="w-full px-4 py-3.5 bg-[#F8FAFC] focus:bg-white border border-blue-100 rounded-xl text-sm text-[#041F56] focus:ring-2 focus:ring-[#0554F4] focus:border-[#0554F4] outline-none transition-all placeholder:text-slate-400 resize-y"
                />
              </div>

              <button
                type="submit"
                className="w-full py-4 text-sm sm:text-base font-bold text-white bg-[#0554F4] hover:bg-[#0441c4] rounded-xl shadow-lg shadow-blue-600/25 inline-flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Submit Inquiry
              </button>
            </form>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}