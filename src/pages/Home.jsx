import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  LayoutGrid,
  FileCheck2,
  FileSearch,
  HelpCircle,
  IndianRupee,
  Info,
  Layers,
  MapPin,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UserPlus,
  Briefcase,
  Users,
  Globe,
  Star,
  ChevronRight,
  BookOpen,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import SchemeCard from '../components/SchemeCard';
import { DEMO_PLATFORM_STATS, DEMO_SCHEMES } from '../data/schemes';
import { useGsapReveal, useGsapStagger, useGsapHeroEntry, useGsapCounter } from '../hooks/useGsapReveal';
import entrepreneurBannerImg from '../assets/entrepreneur-support-banner.png';
import entrepreneurCentreImg from '../assets/entrepreneur-support-centre.png';

function AnimatedStatValue({ value, className, style }) {
  const counterRef = useGsapCounter(value, 1.3);
  return (
    <p ref={counterRef} className={className} style={style}>
      {value}
    </p>
  );
}

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Register Your Profile',
    description:
      'Create a free account and share basic personal and regional details needed for scheme matching—never sensitive bank or ID numbers.',
    icon: UserPlus,
    color: '#123B63',
  },
  {
    step: '02',
    title: 'Provide Business Details',
    description:
      'Enter your business sector, stage, registration status, and financial assistance requirements.',
    icon: Briefcase,
    color: '#1B5E91',
  },
  {
    step: '03',
    title: 'Check Eligibility',
    description:
      'Our AI-assisted engine cross-references your profile against government scheme criteria to generate eligibility indicators.',
    icon: CheckCircle2,
    color: '#F28C28',
  },
  {
    step: '04',
    title: 'Discover Suitable Schemes',
    description:
      'Review personalized scheme recommendations with benefit summaries, document checklists, and guidance to official government portals.',
    icon: FileCheck2,
    color: '#138808',
  },
];

const CATEGORY_SHORTCUTS = [
  { label: 'Startup Support', icon: Sparkles, query: 'startup', category: 'Startup Support' },
  { label: 'Business Loans', icon: IndianRupee, query: 'loan', category: 'Business Loans' },
  { label: 'Women Entrepreneurs', icon: Users, query: 'women', category: 'Women Entrepreneurs' },
  { label: 'SC/ST Entrepreneurs', icon: ShieldCheck, query: 'sc', category: 'SC/ST Entrepreneurs' },
  { label: 'MSME Support', icon: Briefcase, query: 'msme', category: 'MSME Support' },
  { label: 'Agriculture', icon: Layers, query: 'agriculture', category: 'Agriculture' },
];

const SERVICE_TILES = [
  {
    icon: Compass,
    title: 'Scheme Finder',
    description: 'Browse all government schemes filtered by sector, region and assistance type.',
    to: '/recommendations',
  },
  {
    icon: CheckCircle2,
    title: 'Eligibility Checker',
    description: 'Quickly check if you qualify for a government scheme based on your profile.',
    to: '/recommendations',
  },
  {
    icon: FileSearch,
    title: 'Document Checklist',
    description: 'Get a structured list of documents required to apply for each scheme.',
    to: '/recommendations',
  },
  {
    icon: FileCheck2,
    title: 'Application Guidance',
    description: 'Step-by-step guidance to prepare and submit your scheme application correctly.',
    to: '/recommendations',
  },
  {
    icon: Sparkles,
    title: 'AI Scheme Assistant',
    description: 'Ask questions about any scheme and get instant AI-powered answers.',
    to: '/assistant',
  },
];

export default function Home() {
  const featuredSchemes = DEMO_SCHEMES.filter((s) => s.featured).slice(0, 4);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  // GSAP hooks
  const heroRef = useGsapHeroEntry(['.hero-title', '.hero-desc', '.hero-ctas', '.hero-trust']);
  const statsRef = useGsapStagger(':scope > div', 0.1);
  const schemesRef = useGsapStagger('article', 0.08);
  const stepsRef = useGsapStagger(':scope > div', 0.12);
  const servicesRef = useGsapStagger(':scope > a', 0.08);
  const searchPanelRef = useGsapReveal({ duration: 0.5 });
  const aboutRef = useGsapReveal({ duration: 0.6 });
  const noticeRef = useGsapReveal({ duration: 0.5 });

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/recommendations?q=${encodeURIComponent(searchQuery)}`);
  };

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-[#F5F7FA]">
      <Navbar />

      <main id="main-content">

        {/* ════════════════════════════════════════════════
            HERO SECTION
            ════════════════════════════════════════════════ */}
        <section
          className="hero-gov-showcase relative overflow-hidden bg-[#003470]"
          id="home"
          aria-label="Hero"
        >
          {/* Tricolor bar at top */}
          <div className="tricolor-bar-thick relative z-20" />

          {/* Desktop Full-Width 3:1 Banner Image (clean cover on lg/xl, exact 3:1 on 2xl+) */}
          <div className="relative lg:min-h-[460px] xl:min-h-[480px] 2xl:min-h-0">
            <img
              src={entrepreneurBannerImg}
              alt="Entrepreneur Support Centre with Indian entrepreneurs and UdyamSetu portal preview"
              className="pointer-events-none hidden h-full w-full select-none lg:absolute lg:inset-0 lg:block lg:object-cover lg:object-right 2xl:static 2xl:h-auto 2xl:object-contain"
            />

            {/* Hero Text Overlay on lg+, stacked cleanly on mobile/tablet */}
            <div className="relative z-10 lg:flex lg:min-h-[460px] lg:items-center xl:min-h-[480px] 2xl:absolute 2xl:inset-0 2xl:min-h-0">
              <div className="w-full px-4 pt-5 pb-3 sm:px-6 sm:pt-8 sm:pb-4 lg:px-8 lg:py-8 xl:py-6">
                <div ref={heroRef} className="ml-[2px] max-w-xl lg:max-w-[520px] xl:max-w-[580px] 2xl:max-w-[660px]">
                  {/* Notice Badge */}
                  <div className="hero-title">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#00295A]/60 px-3 py-1 text-[11px] font-medium text-blue-100 backdrop-blur-sm sm:gap-2 sm:px-3.5 sm:py-1.5 sm:text-xs xl:text-[13px]">
                      <Info className="h-3.5 w-3.5 shrink-0 text-[#F28C28]" />
                      Independent Academic Prototype — Not an Official Government Website
                    </span>

                    <h1 className="hero-display-title mt-3 text-[1.75rem] leading-[1.18] font-extrabold tracking-tight text-white sm:mt-4 sm:text-[2.35rem] lg:text-[2.5rem] xl:mt-5 xl:text-[2.9rem] 2xl:text-[3.35rem]">
                      Find the Right
                      <br />
                      <span className="text-[#F59E0B]">Government Schemes</span>
                      <br />
                      for Your Business
                    </h1>
                  </div>

                  <p className="hero-desc mt-2.5 max-w-xl text-[14.5px] leading-relaxed text-blue-100/95 sm:mt-4 sm:text-base lg:text-[15.5px] xl:mt-5 xl:text-[17px] 2xl:text-[18.5px]">
                    Discover financial assistance, subsidies, loans and government support programs
                    designed to help entrepreneurs start and grow their businesses across India.
                  </p>

                  {/* CTA Buttons */}
                  <div className="hero-ctas mt-4 flex flex-col gap-2.5 sm:mt-5 sm:flex-row sm:flex-wrap sm:gap-3.5 lg:mt-6 xl:mt-7">
                    <Link
                      to="/register"
                      className="btn-gov-saffron w-full justify-center px-5 py-2.5 text-sm min-h-[44px] sm:w-auto sm:px-6 sm:py-3 sm:text-base xl:px-7 xl:py-3.5"
                    >
                      <Search className="h-4 w-4 sm:h-5 sm:w-5" />
                      Find Suitable Schemes
                      <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5" />
                    </Link>
                    <Link
                      to="/recommendations"
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-gov border border-white/40 bg-[#00295A]/45 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition-colors duration-150 hover:bg-white/15 sm:w-auto sm:px-6 sm:py-3 sm:text-base xl:px-7 xl:py-3.5"
                    >
                      <LayoutGrid className="h-4 w-4 sm:h-5 sm:w-5" />
                      Explore All Schemes
                    </Link>
                  </div>

                  {/* Trust Indicators */}
                  <div className="hero-trust mt-4 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs font-medium text-blue-100 sm:mt-5 sm:flex-nowrap sm:gap-x-0 sm:text-sm lg:mt-6 xl:mt-7">
                    {[
                      'Free to use',
                      'No login required to explore',
                      'Covers Central & State schemes',
                    ].map((item, idx) => (
                      <span
                        key={item}
                        className={`flex items-center gap-1.5 whitespace-nowrap ${idx > 0 ? 'sm:ml-3.5 sm:border-l sm:border-white/25 sm:pl-3.5 xl:ml-4 xl:pl-4' : ''
                          }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#F28C28] sm:h-4 sm:w-4" />
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Mobile / Tablet Prominent Illustration directly below benefits */}
          <div className="relative z-10 w-full overflow-hidden bg-gradient-to-b from-[#003470] via-[#014794] to-[#00295A] pt-1 lg:hidden">
            <img
              src={entrepreneurCentreImg}
              alt="Indian entrepreneurs in front of the Entrepreneur Support Centre with Indian flag and UdyamSetu scheme-matching panel"
              className="block h-[245px] w-full select-none object-cover object-[82%_bottom] min-[400px]:h-[265px] sm:h-[300px] sm:object-contain sm:object-bottom"
            />
          </div>
        </section>

        {/* ════════════════════════════════════════════════
            SEARCH PANEL
            ════════════════════════════════════════════════ */}
        <section className="border-b border-[#DCE3EA] bg-white py-8 shadow-sm" id="search">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div ref={searchPanelRef}>
              <h2 className="mb-1 text-center text-xl font-bold text-[#123B63]">
                Search Government Schemes
              </h2>
              <p className="mb-6 text-center text-sm text-[#64748B]">
                Search by scheme name, business sector, beneficiary category, or financial benefit
              </p>

              <form onSubmit={handleSearch} className="flex flex-wrap gap-2 sm:flex-nowrap">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#64748B]" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by scheme name, sector, category, or benefit…"
                    className="gov-input py-3 pl-11 text-sm sm:text-base"
                    aria-label="Search government schemes"
                  />
                </div>
                <button type="submit" className="btn-gov-primary px-5 py-3 text-sm sm:text-base">
                  Search
                </button>
                <Link
                  to="/profile"
                  className="btn-gov-outline whitespace-nowrap px-4 py-3 text-sm sm:text-base"
                >
                  <CheckCircle2 className="h-4 w-4 text-[#138808]" />
                  Check My Eligibility
                </Link>
              </form>

              {/* Category Shortcuts */}
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[#64748B]">Quick categories:</span>
                {CATEGORY_SHORTCUTS.map((cat) => {
                  const Icon = cat.icon;
                  return (
                    <button
                      key={cat.label}
                      type="button"
                      onClick={() => navigate(`/recommendations?category=${encodeURIComponent(cat.category)}`)}
                      className="category-pill"
                    >
                      <Icon className="h-3.5 w-3.5 text-[#1B5E91]" />
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════════════
            PLATFORM STATISTICS
            ════════════════════════════════════════════════ */}
        <section className="border-b border-[#DCE3EA] bg-[#123B63] py-10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-3 text-center">
              <span className="inline-flex items-center rounded-gov border border-white/25 bg-white/10 px-3 py-1 text-xs font-medium text-blue-100">
                Platform Overview — Illustrative Demo Data
              </span>
            </div>
            <div ref={statsRef} className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {DEMO_PLATFORM_STATS.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-gov-lg border border-white/15 border-t-2 border-t-[#F28C28] bg-white/10 px-4 py-5 text-center transition-colors duration-200 hover:bg-white/15"
                >
                  <AnimatedStatValue
                    value={stat.value}
                    className="text-2xl font-extrabold text-[#F28C28] sm:text-3xl"
                  />
                  <p className="mt-1.5 text-xs font-medium text-blue-100">{stat.label}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-center text-[11px] text-blue-200/80">
              * Figures shown are illustrative demo data for academic prototype purposes only.
            </p>
          </div>
        </section>

        {/* ════════════════════════════════════════════════
            POPULAR GOVERNMENT SCHEMES
            ════════════════════════════════════════════════ */}
        <section className="py-14" id="schemes">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-2 flex items-center gap-2">
              <span className="badge-demo">Demo Scheme Records — Not Verified Government Data</span>
            </div>

            <div className="gov-section-header mt-3 mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-2xl font-bold text-[#123B63]">Popular Government Schemes</h2>
                <p className="mt-1 text-sm text-[#64748B]">
                  Illustrative scheme information to demonstrate the platform's matching and discovery features.
                </p>
              </div>
              <Link to="/recommendations" className="btn-gov-outline shrink-0">
                View All Schemes
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div ref={schemesRef} className="grid gap-5 md:grid-cols-2">
              {featuredSchemes.map((scheme) => (
                <SchemeCard key={scheme.id} scheme={scheme} variant="landing" />
              ))}
            </div>

            <div className="mt-8 text-center">
              <Link to="/recommendations" className="btn-gov-primary px-8 py-3">
                <Compass className="h-5 w-5" />
                Explore All Government Schemes
                <ArrowRight className="h-5 w-5" />
              </Link>
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════════════
            HOW IT WORKS
            ════════════════════════════════════════════════ */}
        <section className="border-t border-[#DCE3EA] bg-white py-14" id="how-it-works">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="gov-section-header mb-10">
              <h2 className="text-2xl font-bold text-[#123B63]">How It Works</h2>
              <p className="mt-1 text-sm text-[#64748B]">
                Four simple steps to discover government schemes suited to your business.
              </p>
            </div>

            <div ref={stepsRef} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {HOW_IT_WORKS_STEPS.map((item, i) => {
                const Icon = item.icon;
                return (
                  <div key={item.step} className="relative">
                    {/* Step number + connector line */}
                    <div className="mb-4 flex items-center gap-3">
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-gov text-sm font-bold text-white"
                        style={{ backgroundColor: item.color }}
                      >
                        {item.step}
                      </div>
                      {i < HOW_IT_WORKS_STEPS.length - 1 && (
                        <div className="hidden h-px flex-1 bg-[#DCE3EA] lg:block" />
                      )}
                    </div>

                    {/* Step Card */}
                    <div className="rounded-gov-lg border border-[#DCE3EA] bg-[#F5F7FA] p-5">
                      <div
                        className="mb-3 inline-flex rounded-gov p-2.5 text-white"
                        style={{ backgroundColor: item.color }}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="mb-2 text-sm font-bold text-[#123B63]">{item.title}</h3>
                      <p className="text-xs leading-relaxed text-[#64748B]">{item.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-10 text-center">
              <Link to="/register" className="btn-gov-primary px-8 py-3">
                <UserPlus className="h-5 w-5" />
                Register Your Profile — Free
              </Link>
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════════════
            IMPORTANT SERVICES
            ════════════════════════════════════════════════ */}
        <section className="py-14" id="services">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="gov-section-header mb-10">
              <h2 className="text-2xl font-bold text-[#123B63]">Important Services</h2>
              <p className="mt-1 text-sm text-[#64748B]">
                Tools to help you navigate government support programs effectively.
              </p>
            </div>

            <div ref={servicesRef} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {SERVICE_TILES.map((tile) => {
                const Icon = tile.icon;
                return (
                  <Link
                    key={tile.title}
                    to={tile.to}
                    className="service-tile group"
                  >
                    <div className="service-tile-icon">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mb-1.5 text-sm font-bold text-[#123B63]">{tile.title}</h3>
                    <p className="text-xs leading-relaxed text-[#64748B]">{tile.description}</p>
                    <span className="mt-4 flex items-center gap-1 text-xs font-semibold text-[#1B5E91] group-hover:underline">
                      Access Service <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════════════
            ABOUT US
            ════════════════════════════════════════════════ */}
        <section
          className="border-t border-b border-[#DCE3EA] bg-white py-14"
          id="about-us"
          ref={aboutRef}
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
              <div>
                <div className="gov-section-header mb-6">
                  <h2 className="text-2xl font-bold text-[#123B63]">About UdyamSetu</h2>
                  <p className="mt-1 text-xs font-semibold text-[#F28C28]">
                    Connecting Entrepreneurs with Government Opportunities
                  </p>
                </div>
                <p className="text-sm leading-relaxed text-[#64748B]">
                  UdyamSetu is an independent academic prototype that helps marginalized
                  entrepreneurs discover government financial support schemes suited to their
                  business profile.
                </p>
                <p className="mt-4 text-sm leading-relaxed text-[#64748B]">
                  The platform covers central government and state government schemes across
                  sectors including MSME, agriculture, startups, women entrepreneurs, and
                  SC/ST beneficiaries.
                </p>

                <div className="mt-6 space-y-3">
                  {[
                    'AI-driven eligibility matching based on your profile',
                    'Covers 100+ government schemes (demo dataset)',
                    'Multi-step entrepreneur profile for accurate matching',
                    'Document checklist and application guidance',
                  ].map((point) => (
                    <div key={point} className="flex items-start gap-2.5 text-sm text-[#243447]">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#138808]" />
                      <span>{point}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-8 flex flex-wrap gap-3">
                  <Link to="/register" className="btn-gov-primary">
                    <UserPlus className="h-4 w-4" />
                    Get Started Free
                  </Link>
                  <Link to="/recommendations" className="btn-gov-outline">
                    <BookOpen className="h-4 w-4" />
                    Browse Schemes
                  </Link>
                </div>
              </div>

              {/* Info Stats Panel */}
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: 'Government Schemes', value: '100+', color: '#123B63', desc: 'Demo catalog entries' },
                  { label: 'States Covered', value: '28+', color: '#1B5E91', desc: 'All Indian states & UTs' },
                  { label: 'Beneficiary Types', value: '8', color: '#F28C28', desc: 'SC/ST, Women, MSME & more' },
                  { label: 'Free to Use', value: '100%', color: '#138808', desc: 'No registration fee' },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-gov-xl border-l-4 bg-[#F5F7FA] p-5"
                    style={{ borderLeftColor: item.color }}
                  >
                    <AnimatedStatValue
                      value={item.value}
                      className="text-2xl font-extrabold"
                      style={{ color: item.color }}
                    />
                    <p className="mt-1 text-sm font-semibold text-[#243447]">{item.label}</p>
                    <p className="mt-0.5 text-xs text-[#64748B]">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════════════
            GOVERNMENT INFORMATION NOTICE
            ════════════════════════════════════════════════ */}
        <section className="bg-white py-10" ref={noticeRef}>
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="gov-info-banner">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-gov bg-[#1B5E91] text-white">
                <Info className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <p className="font-bold text-[#123B63]">Important Information Notice</p>
                <p className="mt-1.5 text-sm text-[#243447]">
                  Always verify scheme eligibility, benefits and application deadlines through the
                  respective official government department. UdyamSetu is an independent academic
                  prototype and does not represent any government authority.
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  {[
                    { label: 'MyScheme.gov.in', href: 'https://www.myscheme.gov.in' },
                    { label: 'India.gov.in', href: 'https://www.india.gov.in' },
                    { label: 'Udyam Registration', href: 'https://udyamregistration.gov.in' },
                    { label: 'Digital India', href: 'https://www.digitalindia.gov.in' },
                  ].map((link) => (
                    <a
                      key={link.label}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B5E91] underline underline-offset-2 hover:text-[#123B63]"
                    >
                      {link.label} ↗
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════════════
            ANDROID & IOS MOBILE SUPPORT BANNER
            ════════════════════════════════════════════════ */}
        <section
          className="border-t border-b border-[#DCE3EA] bg-[#F5F7FA] py-12"
          id="mobile-support"
          aria-label="UdyamSetu Mobile Support for Android and iOS"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="gov-card overflow-hidden border-t-4 border-t-[#F28C28] bg-white p-6 sm:p-8 lg:p-10">
              <div className="grid items-center gap-8 lg:grid-cols-12">
                {/* Left Content */}
                <div className="lg:col-span-7">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFCC80] bg-[#FFF3E0] px-3 py-1 text-xs font-bold text-[#D97320]">
                    <Smartphone className="h-3.5 w-3.5" />
                    UdyamSetu Mobile App · Coming Soon (Android &amp; iOS)
                  </span>

                  <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#123B63] sm:text-3xl">
                    UdyamSetu Mobile App — Coming Soon
                  </h2>

                  <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#64748B] sm:text-base">
                    Our dedicated native mobile app for <strong>Android (Google Play)</strong> and{' '}
                    <strong>iOS (App Store)</strong> is coming soon. Meanwhile, enjoy the full
                    mobile-responsive UdyamSetu web portal on any smartphone or tablet.
                  </p>

                  <ul className="mt-5 space-y-2.5 text-sm text-[#243447]">
                    {[
                      'Native Android & iOS apps in development with offline scheme bookmarking',
                      'Push alerts for scheme deadlines & new government notifications',
                      'Full mobile web access available today on Android Chrome & iOS Safari',
                    ].map((point) => (
                      <li key={point} className="flex items-start gap-2.5">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#138808]" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Android & iOS Coming Soon Store Badges + Web CTA */}
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <div
                      className="inline-flex items-center gap-3 rounded-gov-lg border border-[#DCE3EA] bg-[#F5F7FA] px-4 py-2.5 text-left"
                      aria-label="Android app coming soon on Google Play"
                    >
                      <Smartphone className="h-6 w-6 shrink-0 text-[#138808]" />
                      <div>
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#D97320]">
                          Coming Soon
                        </span>
                        <span className="block text-xs font-bold text-[#123B63]">
                          Google Play (Android)
                        </span>
                      </div>
                    </div>

                    <div
                      className="inline-flex items-center gap-3 rounded-gov-lg border border-[#DCE3EA] bg-[#F5F7FA] px-4 py-2.5 text-left"
                      aria-label="iOS app coming soon on App Store"
                    >
                      <Smartphone className="h-6 w-6 shrink-0 text-[#1B5E91]" />
                      <div>
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#D97320]">
                          Coming Soon
                        </span>
                        <span className="block text-xs font-bold text-[#123B63]">
                          App Store (iOS)
                        </span>
                      </div>
                    </div>

                    <Link
                      to="/recommendations"
                      className="btn-gov-primary px-4 py-3 text-xs sm:text-sm"
                    >
                      Use Mobile Web Now
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>

                {/* Right Visual: Android & iOS Device Preview Frames */}
                <div className="lg:col-span-5">
                  <div className="flex items-center justify-center gap-4">
                    {/* Android Device Frame */}
                    <div className="w-44 rounded-2xl border-4 border-[#123B63] bg-[#F5F7FA] p-2.5 shadow-lg">
                      <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-[#DCE3EA]" />
                      <div className="rounded-lg bg-[#123B63] p-2.5 text-white">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-[#F28C28]">
                          Android App View
                        </span>
                        <p className="mt-0.5 text-xs font-bold">UdyamSetu</p>
                      </div>
                      <div className="mt-2 space-y-1.5">
                        <div className="rounded border border-[#DCE3EA] bg-white p-2">
                          <span className="inline-block rounded bg-[#E8F5E9] px-1.5 py-0.5 text-[9px] font-bold text-[#138808]">
                            92% Match
                          </span>
                          <p className="mt-1 text-[10px] font-bold text-[#123B63]">PMEGP Subsidy</p>
                          <p className="text-[9px] text-[#64748B]">Up to 35% Margin Money</p>
                        </div>
                        <div className="rounded border border-[#DCE3EA] bg-white p-2">
                          <span className="inline-block rounded bg-[#EAF3FA] px-1.5 py-0.5 text-[9px] font-bold text-[#1B5E91]">
                            Verified
                          </span>
                          <p className="mt-1 text-[10px] font-bold text-[#123B63]">PM MUDRA Loan</p>
                          <p className="text-[9px] text-[#64748B]">Up to ₹20 Lakh</p>
                        </div>
                      </div>
                    </div>

                    {/* iOS Device Frame */}
                    <div className="mt-6 w-44 rounded-[22px] border-4 border-[#243447] bg-[#F5F7FA] p-2.5 shadow-lg">
                      <div className="mx-auto mb-2 h-2 w-12 rounded-full bg-[#243447]" />
                      <div className="rounded-lg bg-[#1B5E91] p-2.5 text-white">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-blue-200">
                          iOS Device View
                        </span>
                        <p className="mt-0.5 text-xs font-bold">Scheme Support</p>
                      </div>
                      <div className="mt-2 space-y-1.5">
                        <div className="rounded border border-[#DCE3EA] bg-white p-2">
                          <span className="inline-block rounded bg-[#FFF3E0] px-1.5 py-0.5 text-[9px] font-bold text-[#D97320]">
                            AI Assistant
                          </span>
                          <p className="mt-1 text-[10px] font-bold text-[#123B63]">Eligibility Check</p>
                          <p className="text-[9px] text-[#64748B]">Instant Gap Analysis</p>
                        </div>
                        <div className="rounded border border-[#DCE3EA] bg-white p-2">
                          <span className="inline-block rounded bg-[#E8F5E9] px-1.5 py-0.5 text-[9px] font-bold text-[#138808]">
                            30+ Schemes
                          </span>
                          <p className="mt-1 text-[10px] font-bold text-[#123B63]">Official Portals</p>
                          <p className="text-[9px] text-[#64748B]">Verified .gov.in Links</p>
                        </div>
                      </div>
                      <div className="mx-auto mt-2.5 h-1 w-12 rounded-full bg-[#DCE3EA]" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════════════
            CTA BANNER
            ════════════════════════════════════════════════ */}
        <section className="hero-gov py-14">
          <div className="tricolor-bar" />
          <div className="mx-auto max-w-4xl px-4 py-10 text-center sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold text-white sm:text-3xl">
              Ready to Discover Your Eligible Schemes?
            </h2>
            <p className="mt-4 text-base text-blue-100">
              Create a free profile and get personalized government scheme recommendations in minutes.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link to="/register" className="btn-gov-saffron px-8 py-3 text-base">
                <UserPlus className="h-5 w-5" />
                Get Started — It's Free
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-gov border-2 border-white/40 px-8 py-3 text-base font-semibold text-white transition-colors hover:bg-white/10"
              >
                Sign In to Your Account
              </Link>
            </div>
            <p className="mt-6 text-xs text-blue-300">
              UdyamSetu is an independent academic prototype. Not an official government website.
            </p>
          </div>
        </section>

      </main>

      <Footer />
    </div>
  );
}
