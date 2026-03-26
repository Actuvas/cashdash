"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useEffect, useRef } from "react";
import {
  Wallet,
  BarChart3,
  PieChart,
  Target,
  TrendingDown,
  Activity,
  Shield,
  RefreshCw,
  Zap,
  ArrowRight,
  Check,
  Star,
  ChevronRight,
  Sparkles,
  Lock,
  Eye,
} from "lucide-react";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Feature {
  icon: React.ElementType;
  name: string;
  description: string;
  color: string;
  iconBg: string;
}

interface ComparisonRow {
  feature: string;
  cashdash: boolean;
  rocket: boolean;
  ynab: boolean;
  monarch: boolean;
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const FEATURES: Feature[] = [
  {
    icon: BarChart3,
    name: "Smart Dashboard",
    description: "See your complete financial picture at a glance with real-time charts and summaries.",
    color: "text-[#7C3AED]",
    iconBg: "bg-[#7C3AED1A]",
  },
  {
    icon: PieChart,
    name: "Budget Tracking",
    description: "Set budgets by category and never overspend again with live progress indicators.",
    color: "text-[#F59E0B]",
    iconBg: "bg-[#F59E0B1A]",
  },
  {
    icon: RefreshCw,
    name: "Subscription Manager",
    description: "Track every subscription and kill the ones draining you before they hit again.",
    color: "text-[#10B981]",
    iconBg: "bg-[#10B9811A]",
  },
  {
    icon: Target,
    name: "Savings Goals",
    description: "Set goals, track milestones, and watch your savings compound over time.",
    color: "text-[#3B82F6]",
    iconBg: "bg-[#3B82F61A]",
  },
  {
    icon: TrendingDown,
    name: "Debt Destroyer",
    description: "Snowball or avalanche your way to debt freedom with structured payoff plans.",
    color: "text-[#F43F5E]",
    iconBg: "bg-[#F43F5E1A]",
  },
  {
    icon: Activity,
    name: "Cash Flow Forecast",
    description: "Predict your financial future with smart projections based on your real patterns.",
    color: "text-[#A855F7]",
    iconBg: "bg-[#A855F71A]",
  },
  {
    icon: Zap,
    name: "Analytics Engine",
    description: "Deep spending insights that actually change behavior and surface hidden leaks.",
    color: "text-[#F59E0B]",
    iconBg: "bg-[#F59E0B1A]",
  },
  {
    icon: Shield,
    name: "Financial Health Score",
    description: "Know exactly where you stand with one clear number updated every day.",
    color: "text-[#10B981]",
    iconBg: "bg-[#10B9811A]",
  },
  {
    icon: Lock,
    name: "Privacy First",
    description: "All data stays on your device. Zero tracking, zero ads, zero compromises.",
    color: "text-[#3B82F6]",
    iconBg: "bg-[#3B82F61A]",
  },
];

const COMPARISON_ROWS: ComparisonRow[] = [
  { feature: "Completely Free", cashdash: true, rocket: false, ynab: false, monarch: false },
  { feature: "No Data Tracking", cashdash: true, rocket: false, ynab: false, monarch: false },
  { feature: "Debt Payoff Planner", cashdash: true, rocket: true, ynab: false, monarch: true },
  { feature: "Cash Flow Forecast", cashdash: true, rocket: false, ynab: false, monarch: true },
  { feature: "Financial Health Score", cashdash: true, rocket: false, ynab: false, monarch: false },
  { feature: "Works Offline", cashdash: true, rocket: false, ynab: false, monarch: false },
  { feature: "Open Source", cashdash: true, rocket: false, ynab: false, monarch: false },
];

const PRICING_FEATURES: string[] = [
  "Smart Dashboard + Real-Time Charts",
  "Budget Tracking Across All Categories",
  "Subscription Manager",
  "Savings Goals with Milestone Tracking",
  "Debt Destroyer (Snowball + Avalanche)",
  "Cash Flow Forecasting",
  "Analytics Engine",
  "Financial Health Score",
  "100% Private - Data Stays on Device",
  "No Ads. No Upsells. No Premium Tier.",
];

// ---------------------------------------------------------------------------
// Hooks
// ---------------------------------------------------------------------------

function useScrollReveal() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, visible };
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function Navbar() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
      style={{
        background: scrolled
          ? "rgba(10, 10, 26, 0.85)"
          : "rgba(10, 10, 26, 0.4)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        borderBottom: scrolled
          ? "1px solid rgba(42, 42, 74, 0.6)"
          : "1px solid transparent",
      }}
    >
      <div className="max-w-7xl mx-auto px-6 flex items-center justify-between h-16">
        {/* Logo */}
        <div className="flex items-center gap-2.5">
          <Image
            src="/images/logo-icon.jpeg"
            alt="CashDash"
            width={32}
            height={32}
            className="rounded-lg"
          />
          <span
            className="text-lg font-bold tracking-tight gradient-text"
          >
            CashDash
          </span>
        </div>

        {/* Nav links */}
        <div className="hidden md:flex items-center gap-8">
          <a
            href="#features"
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Features
          </a>
          <a
            href="#pricing"
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Pricing
          </a>
        </div>

        {/* CTA */}
        <Link
          href="/transactions"
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white transition-all duration-200 hover:scale-105 hover:shadow-lg"
          style={{
            background: "linear-gradient(135deg, #7C3AED, #6D28D9)",
            boxShadow: "0 0 20px rgba(124, 58, 237, 0.25)",
          }}
        >
          Open Dashboard
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </nav>
  );
}

function HeroBadge({ children }: { children: React.ReactNode }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium"
      style={{
        background: "rgba(124, 58, 237, 0.12)",
        border: "1px solid rgba(124, 58, 237, 0.25)",
        color: "#A855F7",
      }}
    >
      {children}
    </span>
  );
}

function HeroSection() {
  return (
    <section className="relative min-h-screen flex flex-col items-center justify-center pt-16 overflow-hidden">
      {/* Gradient mesh background */}
      <div
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(circle at 25% 45%, rgba(124, 58, 237, 0.18) 0%, transparent 55%), radial-gradient(circle at 75% 45%, rgba(59, 130, 246, 0.12) 0%, transparent 55%), radial-gradient(circle at 50% 80%, rgba(16, 185, 129, 0.06) 0%, transparent 40%)",
        }}
      />

      {/* Grid overlay */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.03]"
        aria-hidden="true"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />

      <div className="relative z-10 max-w-5xl mx-auto px-6 text-center animate-fade-in">
        {/* Floating badge */}
        <div className="flex justify-center mb-8">
          <div
            className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium"
            style={{
              background: "rgba(16, 185, 129, 0.1)",
              border: "1px solid rgba(16, 185, 129, 0.25)",
              color: "#10B981",
            }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Free forever. No strings attached.
            <ChevronRight className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* Headline */}
        <h1 className="text-6xl sm:text-7xl lg:text-8xl font-black tracking-tight leading-none mb-6">
          <span className="block text-foreground">Your Money,</span>
          <span className="block gradient-text mt-2">Zero Mystery.</span>
        </h1>

        {/* Subheadline */}
        <p className="max-w-2xl mx-auto text-lg sm:text-xl text-muted-foreground leading-relaxed mb-10">
          Track spending, crush budgets, and build real wealth. The only finance app
          that actually puts you in control.
        </p>

        {/* CTA row */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-14">
          <Link
            href="/transactions"
            className="flex items-center gap-2.5 px-8 py-4 rounded-xl text-base font-bold text-white transition-all duration-200 hover:scale-105"
            style={{
              background: "linear-gradient(135deg, #7C3AED, #6D28D9)",
              boxShadow: "0 4px 32px rgba(124, 58, 237, 0.4)",
            }}
          >
            Get Started Free
            <ArrowRight className="w-4 h-4" />
          </Link>
          <a
            href="#features"
            className="flex items-center gap-2.5 px-8 py-4 rounded-xl text-base font-semibold text-foreground transition-all duration-200 hover:bg-white/5"
            style={{
              border: "1px solid rgba(255,255,255,0.12)",
            }}
          >
            See Features
            <Eye className="w-4 h-4 text-muted-foreground" />
          </a>
        </div>

        {/* Floating stats */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <HeroBadge>
            <BarChart3 className="w-3 h-3" />
            10+ Features
          </HeroBadge>
          <HeroBadge>
            <Star className="w-3 h-3" />
            100% Free
          </HeroBadge>
          <HeroBadge>
            <Shield className="w-3 h-3" />
            Zero Tracking
          </HeroBadge>
        </div>

        {/* Hero dashboard image */}
        <div className="mt-16 relative mx-auto max-w-4xl">
          <div className="absolute -inset-4 rounded-2xl bg-gradient-to-r from-purple-500/20 via-blue-500/10 to-emerald-500/20 blur-2xl" />
          <Image
            src="/images/hero-dashboard.jpeg"
            alt="CashDash financial dashboard preview"
            width={1920}
            height={1080}
            className="relative rounded-xl border border-border/50 shadow-2xl"
            priority
          />
        </div>
      </div>

      {/* Bottom fade */}
      <div
        className="absolute bottom-0 left-0 right-0 h-32 pointer-events-none"
        aria-hidden="true"
        style={{
          background:
            "linear-gradient(to bottom, transparent, var(--color-background))",
        }}
      />
    </section>
  );
}

function FeatureCard({ feature, index }: { feature: Feature; index: number }) {
  const Icon = feature.icon;
  return (
    <div
      className="group glass-card rounded-2xl p-6 transition-all duration-300 hover:scale-[1.03] cursor-default"
      style={{
        animationDelay: `${index * 60}ms`,
        borderColor: "rgba(42, 42, 74, 0.5)",
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLDivElement).style.borderColor =
          "rgba(124, 58, 237, 0.35)";
        (e.currentTarget as HTMLDivElement).style.boxShadow =
          "0 0 30px rgba(124, 58, 237, 0.08)";
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLDivElement).style.borderColor =
          "rgba(42, 42, 74, 0.5)";
        (e.currentTarget as HTMLDivElement).style.boxShadow = "none";
      }}
    >
      <div
        className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${feature.iconBg}`}
      >
        <Icon className={`w-5 h-5 ${feature.color}`} />
      </div>
      <h3 className="text-base font-bold text-foreground mb-2">{feature.name}</h3>
      <p className="text-sm text-muted-foreground leading-relaxed">
        {feature.description}
      </p>
    </div>
  );
}

function FeaturesSection() {
  const { ref, visible } = useScrollReveal();

  return (
    <section id="features" className="py-32 px-6">
      <div className="max-w-7xl mx-auto">
        <div
          ref={ref}
          className="transition-all duration-700"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? "translateY(0)" : "translateY(24px)",
          }}
        >
          {/* Header */}
          <div className="text-center mb-16">
            <div
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold mb-6"
              style={{
                background: "rgba(124, 58, 237, 0.1)",
                border: "1px solid rgba(124, 58, 237, 0.2)",
                color: "#A855F7",
              }}
            >
              <Zap className="w-3 h-3" />
              Built Different
            </div>
            <h2 className="text-4xl sm:text-5xl font-black tracking-tight text-foreground mb-4">
              Everything You Need.{" "}
              <span className="gradient-text">Nothing You Don't.</span>
            </h2>
            <p className="max-w-xl mx-auto text-muted-foreground text-lg">
              Nine powerful modules. One clean interface. All free.
            </p>
          </div>

          {/* Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map((feature, i) => (
              <FeatureCard key={feature.name} feature={feature} index={i} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function CheckIcon({ value }: { value: boolean }) {
  if (value) {
    return (
      <div
        className="w-6 h-6 rounded-full flex items-center justify-center mx-auto"
        style={{ background: "rgba(16, 185, 129, 0.15)" }}
      >
        <Check className="w-3.5 h-3.5 text-[#10B981]" />
      </div>
    );
  }
  return (
    <div
      className="w-6 h-6 rounded-full flex items-center justify-center mx-auto"
      style={{ background: "rgba(100, 116, 139, 0.1)" }}
    >
      <span className="text-muted/50 text-xs font-bold leading-none">-</span>
    </div>
  );
}

function ComparisonSection() {
  const { ref, visible } = useScrollReveal();

  const columns = [
    { label: "CashDash", highlight: true },
    { label: "Rocket Money", highlight: false },
    { label: "YNAB", highlight: false },
    { label: "Monarch", highlight: false },
  ] as const;

  return (
    <section className="py-32 px-6">
      <div className="max-w-5xl mx-auto">
        <div
          ref={ref}
          className="transition-all duration-700"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? "translateY(0)" : "translateY(24px)",
          }}
        >
          {/* Header */}
          <div className="text-center mb-16">
            <h2 className="text-4xl sm:text-5xl font-black tracking-tight text-foreground mb-4">
              Why CashDash{" "}
              <span className="gradient-text">Beats the Rest</span>
            </h2>
            <p className="text-muted-foreground text-lg">
              Other apps charge monthly fees to track your own money. We don't.
            </p>
          </div>

          {/* Table */}
          <div
            className="rounded-2xl overflow-hidden"
            style={{ border: "1px solid rgba(42, 42, 74, 0.6)" }}
          >
            {/* Header row */}
            <div
              className="grid"
              style={{ gridTemplateColumns: "1fr repeat(4, minmax(0, 1fr))" }}
            >
              <div
                className="px-6 py-4"
                style={{ borderBottom: "1px solid rgba(42, 42, 74, 0.6)" }}
              />
              {columns.map((col) => (
                <div
                  key={col.label}
                  className="px-4 py-4 text-center"
                  style={{
                    borderBottom: "1px solid rgba(42, 42, 74, 0.6)",
                    borderLeft: "1px solid rgba(42, 42, 74, 0.6)",
                    background: col.highlight
                      ? "rgba(124, 58, 237, 0.06)"
                      : "transparent",
                  }}
                >
                  <span
                    className={`text-sm font-bold ${
                      col.highlight ? "gradient-text" : "text-muted-foreground"
                    }`}
                  >
                    {col.label}
                  </span>
                  {col.highlight && (
                    <div
                      className="mt-1 mx-auto text-[10px] font-semibold px-2 py-0.5 rounded-full w-fit"
                      style={{
                        background: "rgba(124, 58, 237, 0.15)",
                        color: "#A855F7",
                      }}
                    >
                      Best
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Data rows */}
            {COMPARISON_ROWS.map((row, i) => (
              <div
                key={row.feature}
                className="grid"
                style={{ gridTemplateColumns: "1fr repeat(4, minmax(0, 1fr))" }}
              >
                <div
                  className="px-6 py-4 flex items-center"
                  style={{
                    borderBottom:
                      i < COMPARISON_ROWS.length - 1
                        ? "1px solid rgba(42, 42, 74, 0.4)"
                        : "none",
                  }}
                >
                  <span className="text-sm text-foreground font-medium">
                    {row.feature}
                  </span>
                </div>
                {(
                  [
                    row.cashdash,
                    row.rocket,
                    row.ynab,
                    row.monarch,
                  ] as boolean[]
                ).map((val, ci) => (
                  <div
                    key={ci}
                    className="px-4 py-4 flex items-center justify-center"
                    style={{
                      borderBottom:
                        i < COMPARISON_ROWS.length - 1
                          ? "1px solid rgba(42, 42, 74, 0.4)"
                          : "none",
                      borderLeft: "1px solid rgba(42, 42, 74, 0.4)",
                      background:
                        ci === 0 ? "rgba(124, 58, 237, 0.04)" : "transparent",
                    }}
                  >
                    <CheckIcon value={val} />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function PricingSection() {
  const { ref, visible } = useScrollReveal();

  return (
    <section id="pricing" className="py-32 px-6">
      <div className="max-w-2xl mx-auto">
        <div
          ref={ref}
          className="transition-all duration-700"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? "translateY(0)" : "translateY(24px)",
          }}
        >
          {/* Header */}
          <div className="text-center mb-12">
            <h2 className="text-4xl sm:text-5xl font-black tracking-tight text-foreground mb-4">
              Simple{" "}
              <span className="gradient-text">Pricing</span>
            </h2>
            <p className="text-muted-foreground text-lg">
              One plan. Zero cost. Forever.
            </p>
          </div>

          {/* Card */}
          <div
            className="rounded-3xl p-1 relative"
            style={{
              background: "linear-gradient(135deg, #7C3AED40, #3B82F640, #10B98140)",
            }}
          >
            <div
              className="rounded-[22px] p-8 sm:p-10"
              style={{ background: "var(--color-surface)" }}
            >
              {/* Label */}
              <div className="flex items-center justify-between mb-8">
                <div>
                  <div
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold mb-3"
                    style={{
                      background: "rgba(16, 185, 129, 0.12)",
                      color: "#10B981",
                      border: "1px solid rgba(16, 185, 129, 0.2)",
                    }}
                  >
                    <Check className="w-3 h-3" />
                    Forever Free
                  </div>
                  <div className="text-5xl sm:text-6xl font-black gradient-text leading-none">
                    $0
                  </div>
                  <p className="text-muted-foreground text-sm mt-2">
                    No subscriptions. No premium tier. No BS.
                  </p>
                </div>
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center"
                  style={{ background: "linear-gradient(135deg, #7C3AED, #3B82F6)" }}
                >
                  <Wallet className="w-8 h-8 text-white" />
                </div>
              </div>

              {/* Feature list */}
              <ul className="space-y-3 mb-10">
                {PRICING_FEATURES.map((feat) => (
                  <li key={feat} className="flex items-start gap-3">
                    <div
                      className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                      style={{ background: "rgba(16, 185, 129, 0.15)" }}
                    >
                      <Check className="w-3 h-3 text-[#10B981]" />
                    </div>
                    <span className="text-sm text-foreground/90">{feat}</span>
                  </li>
                ))}
              </ul>

              {/* CTA */}
              <Link
                href="/transactions"
                className="w-full flex items-center justify-center gap-2.5 py-4 rounded-xl text-base font-bold text-white transition-all duration-200 hover:scale-[1.02]"
                style={{
                  background: "linear-gradient(135deg, #7C3AED, #6D28D9)",
                  boxShadow: "0 4px 32px rgba(124, 58, 237, 0.35)",
                }}
              >
                Open CashDash Free
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer
      className="py-16 px-6"
      style={{ borderTop: "1px solid rgba(42, 42, 74, 0.5)" }}
    >
      <div className="max-w-7xl mx-auto flex flex-col items-center gap-6 text-center">
        {/* Logo */}
        <div className="flex items-center gap-2.5">
          <Image
            src="/images/logo-icon.jpeg"
            alt="CashDash"
            width={32}
            height={32}
            className="rounded-lg"
          />
          <span className="text-lg font-bold gradient-text">CashDash</span>
        </div>

        {/* Taglines */}
        <p className="text-sm text-muted-foreground max-w-md">
          Built with privacy in mind. Your data never leaves your browser.
        </p>
        <p className="text-xs text-muted/60">
          Made by{" "}
          <span className="text-muted-foreground font-medium">
            ModernGrindTech
          </span>{" "}
          &mdash; {year}
        </p>
      </div>
    </footer>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function LandingPage() {
  return (
    <div
      className="min-h-screen"
      style={{
        background: "var(--color-background)",
        scrollBehavior: "smooth",
      }}
    >
      <Navbar />
      <HeroSection />
      <FeaturesSection />
      <ComparisonSection />
      <PricingSection />
      <Footer />
    </div>
  );
}
