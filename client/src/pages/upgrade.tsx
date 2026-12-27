import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { StarField } from '@/components/StarField';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { CHRISTMAS_THEME_ENABLED, CHRISTMAS_PROMO } from '@/config/seasonalTheme';
import {
  Crown,
  Check,
  ArrowLeft,
  ShieldCheck,
  Loader2,
  Compass,
  HeartHandshake,
  Database,
  MessageSquare,
  BookOpen,
  Sun,
  Hash,
  Orbit,
  Snowflake,
  Gift,
} from 'lucide-react';

export const MONTHLY_PLAN_ID = CHRISTMAS_THEME_ENABLED
  ? CHRISTMAS_PROMO.monthlyPlanId
  : process.env.NEXT_PUBLIC_WHOP_PLAN_ID || 'plan_7qAMgNloxfoE3';
export const YEARLY_PLAN_ID = CHRISTMAS_THEME_ENABLED
  ? CHRISTMAS_PROMO.yearlyPlanId
  : process.env.NEXT_PUBLIC_WHOP_YEARLY_PLAN_ID || 'plan_2HnIpxEpoxN6M';

export const MONTHLY_PRICE = CHRISTMAS_THEME_ENABLED
  ? CHRISTMAS_PROMO.monthlyPrice
  : 17.88;
export const YEARLY_PRICE = CHRISTMAS_THEME_ENABLED
  ? CHRISTMAS_PROMO.yearlyPrice
  : 119.88;

const benefits = [
  {
    icon: Orbit,
    label: 'Astrology Birth Chart',
    description: 'Interactive natal wheel, aspect chords & soul blueprint',
  },
  {
    icon: HeartHandshake,
    label: 'Compatibility Analysis',
    description: 'Deep relationship dynamics & partner matching',
  },
  {
    icon: Database,
    label: '22,000+ Cues Database',
    description: 'Comprehensive GG33 numerology & cue library',
  },
  {
    icon: Compass,
    label: 'All Explore Modules',
    description: 'Every advanced numerology & timing calculator',
  },
  {
    icon: MessageSquare,
    label: 'CoreChats AI',
    description: '24/7 personalized AI guidance & chart readings',
  },
  {
    icon: BookOpen,
    label: 'All Courses',
    description: 'Complete esoteric & numerology learning library',
  },
  {
    icon: Hash,
    label: 'Core & Name Numbers',
    description: 'Full life path, destiny & expression breakdowns',
  },
  {
    icon: Sun,
    label: 'Daily Energy Readings',
    description: 'Personalized daily frequencies & alignment',
  },
];

export default function UpgradePage() {
  const router = useRouter();
  const { dbUser } = useAuth();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [isNavigating, setIsNavigating] = useState(false);
  const notifiedRef = useRef(false);

  useEffect(() => {
    router.prefetch('/checkout');

    if (!notifiedRef.current) {
      notifiedRef.current = true;
      const payload = {
        userId: dbUser?.firebaseUid || null,
        username: dbUser?.fullName || 'Guest Visitor',
        odisId: dbUser?.odisId || null,
        fullName: dbUser?.fullName || 'Guest Visitor',
        email: dbUser?.email || 'Guest User (Not logged in)',
      };

      fetch('/api/notify-upgrade-click', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).catch((err) => {
        console.error('Failed to send notification email:', err);
      });
    }
  }, [router, dbUser]);

  const handleProceedToCheckout = () => {
    if (isNavigating) return;
    setIsNavigating(true);

    const selectedPlanId =
      billingCycle === 'yearly' ? YEARLY_PLAN_ID : MONTHLY_PLAN_ID;

    setTimeout(() => {
      router
        .push({
          pathname: '/checkout',
          query: {
            planId: selectedPlanId,
            billing: billingCycle,
          },
        })
        .finally(() => {
          setIsNavigating(false);
        });
    }, 300);
  };

  return (
    <div className="min-h-screen bg-[#050507] text-zinc-100 flex flex-col relative overflow-x-clip selection:bg-amber-500/30">
      <StarField />

      <main className="flex-1 w-full max-w-2xl mx-auto px-4 pt-6 pb-3 sm:px-6 sm:pt-10 sm:pb-4 relative z-10 space-y-6">
        {/* Top Bar: Back on Left, GG33 Pro Tag on Right */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => router.back()}
            className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-400 hover:text-zinc-100 transition-colors group cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
            <span>Back</span>
          </button>

          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border ${
              CHRISTMAS_THEME_ENABLED
                ? 'bg-red-500/15 border-red-400/35 text-red-200'
                : 'bg-amber-500/10 border-amber-500/25 text-amber-300'
            }`}
          >
            {CHRISTMAS_THEME_ENABLED ? (
              <Gift className="w-3.5 h-3.5 text-amber-300" />
            ) : (
              <Crown className="w-3.5 h-3.5 text-amber-400" />
            )}
            <span className="text-[11px] font-bold tracking-widest uppercase">
              {CHRISTMAS_THEME_ENABLED ? CHRISTMAS_PROMO.badge : 'GG33 Pro'}
            </span>
          </div>
        </div>

        {/* Luxury Hero & Plan Selector */}
        <section
          className={`relative rounded-3xl border bg-zinc-950/90 shadow-[0_24px_80px_rgba(0,0,0,0.85)] ${
            CHRISTMAS_THEME_ENABLED
              ? 'border-red-500/30 shadow-[0_24px_80px_rgba(127,29,29,0.22)] mt-10'
              : 'border-amber-500/20'
          }`}
        >
          {/* Centered 2 Snowmen (3-tier & 2-tier) perched on top of the upgrade card */}
          {CHRISTMAS_THEME_ENABLED && (
            <div
              className="pointer-events-none select-none absolute -top-[58px] left-1/2 -translate-x-1/2 z-20 flex items-end justify-center"
              aria-hidden="true"
            >
              <svg
                width="136"
                height="64"
                viewBox="0 0 136 64"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="drop-shadow-[0_4px_12px_rgba(255,255,255,0.14)]"
              >
                <defs>
                  <radialGradient id="upgSnowGrad" cx="35%" cy="30%" r="68%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="70%" stopColor="#edf2f7" />
                    <stop offset="100%" stopColor="#cbd5e1" />
                  </radialGradient>
                </defs>

                {/* Soft snow mound base */}
                <path
                  d="M6 64 Q36 52 68 55 Q100 50 130 64 Z"
                  fill="url(#upgSnowGrad)"
                />

                {/* Left Snowman: 3-tier Deluxe */}
                <g transform="translate(42, 60) scale(0.62)">
                  <circle cx="0" cy="-16" r="17" fill="url(#upgSnowGrad)" />
                  <path
                    d="M-13 -39 L-27 -49 M-23 -46 L-26 -53 M-23 -46 L-30 -45 M13 -39 L27 -49 M23 -46 L26 -53 M23 -46 L30 -45"
                    stroke="#78350f"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                  <circle cx="0" cy="-40" r="14" fill="url(#upgSnowGrad)" />
                  <circle cx="0" cy="-45" r="1.9" fill="#18181b" />
                  <circle cx="0" cy="-38" r="1.9" fill="#18181b" />
                  <circle cx="0" cy="-31" r="1.9" fill="#18181b" />
                  <rect x="-12" y="-55" width="24" height="5" rx="2.5" fill="#dc2626" />
                  <rect x="4" y="-52" width="4.8" height="13" rx="2.2" fill="#b91c1c" transform="rotate(10 6 -52)" />
                  <circle cx="0" cy="-64" r="11.2" fill="url(#upgSnowGrad)" />
                  <circle cx="-3.8" cy="-66.5" r="1.6" fill="#18181b" />
                  <circle cx="3.8" cy="-66.5" r="1.6" fill="#18181b" />
                  <circle cx="-6.4" cy="-62.5" r="1.7" fill="#fca5a5" fillOpacity="0.55" />
                  <circle cx="6.4" cy="-62.5" r="1.7" fill="#fca5a5" fillOpacity="0.55" />
                  <path d="M0 -63.5 L10 -62 L0 -60.5 Z" fill="#f97316" />
                  <rect x="-13" y="-76" width="26" height="3.2" rx="1.6" fill="#18181b" />
                  <rect x="-8.8" y="-88" width="17.6" height="13" rx="2.2" fill="#18181b" />
                  <rect x="-8.8" y="-78.6" width="17.6" height="2.4" fill="#f59e0b" />
                </g>

                {/* Right Snowman: 2-tier */}
                <g transform="translate(94, 60) scale(0.68)">
                  <circle cx="0" cy="-16" r="17" fill="url(#upgSnowGrad)" />
                  <circle cx="0" cy="-21" r="1.9" fill="#18181b" />
                  <circle cx="0" cy="-13" r="1.9" fill="#18181b" />
                  <rect x="-13" y="-34" width="26" height="5.5" rx="2.75" fill="#dc2626" />
                  <rect x="4.5" y="-30" width="5" height="13" rx="2.2" fill="#b91c1c" transform="rotate(8 7 -30)" />
                  <circle cx="0" cy="-44" r="12.5" fill="url(#upgSnowGrad)" />
                  <circle cx="-4.2" cy="-46.8" r="1.7" fill="#18181b" />
                  <circle cx="4.2" cy="-46.8" r="1.7" fill="#18181b" />
                  <circle cx="-7.2" cy="-42.5" r="1.9" fill="#fca5a5" fillOpacity="0.55" />
                  <circle cx="7.2" cy="-42.5" r="1.9" fill="#fca5a5" fillOpacity="0.55" />
                  <path d="M0 -43.5 L10.5 -42 L0 -40.5 Z" fill="#f97316" />
                </g>
              </svg>
            </div>
          )}

          {/* Limited-Time Christmas Sale Banner */}
          {CHRISTMAS_THEME_ENABLED && (
            <div className="relative rounded-t-3xl bg-gradient-to-r from-red-700/95 via-red-600/95 to-emerald-700/95 border-b border-amber-300/30 px-4 py-2.5 flex items-center justify-center gap-2 text-center overflow-hidden">
              {/* Subtle frosted snow-cap drift along the top edge */}
              <div
                className="pointer-events-none absolute top-0 inset-x-0 h-1.5 opacity-85"
                style={{
                  background:
                    'radial-gradient(ellipse 14% 100% at 8% 0%, #f8fafc 60%, transparent 70%), radial-gradient(ellipse 18% 100% at 28% 0%, #f8fafc 65%, transparent 75%), radial-gradient(ellipse 15% 100% at 52% 0%, #f8fafc 65%, transparent 75%), radial-gradient(ellipse 19% 100% at 76% 0%, #f8fafc 65%, transparent 75%), radial-gradient(ellipse 14% 100% at 94% 0%, #f8fafc 60%, transparent 70%)',
                }}
              />
              <Snowflake className="w-3.5 h-3.5 text-white/95 animate-spin" style={{ animationDuration: '8s' }} />
              <span className="text-[11px] sm:text-xs font-extrabold tracking-wide text-white uppercase drop-shadow-sm">
                {CHRISTMAS_PROMO.discountLabel} • {CHRISTMAS_PROMO.tagline}
              </span>
              <Snowflake className="w-3.5 h-3.5 text-white/95 animate-spin" style={{ animationDuration: '8s' }} />
            </div>
          )}

          {/* Clean Centered Celestial Artwork */}
          <div className="relative h-48 sm:h-64 w-full overflow-hidden bg-[#050507]">
            <img
              src="/images/pro-upgrade-hero.jpg"
              alt="GG33 Pro Celestial Sacred Geometry"
              className="w-full h-full object-cover object-center opacity-95"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-zinc-950" />
            <div className="absolute inset-0 bg-gradient-to-r from-zinc-950/60 via-transparent to-zinc-950/60" />
          </div>

          {/* Copy + Stacked Plan Selector */}
          <div className="px-5 pb-7 pt-2 sm:px-8 sm:pb-8 space-y-6 -mt-6 relative z-10">
            <div className="text-center max-w-md mx-auto space-y-2">
              <h1
                className={`text-2xl sm:text-3xl font-extrabold tracking-tight bg-clip-text text-transparent ${
                  CHRISTMAS_THEME_ENABLED
                    ? 'bg-gradient-to-b from-white via-amber-100 to-amber-300'
                    : 'bg-gradient-to-b from-white via-zinc-100 to-amber-200/90'
                }`}
              >
                {CHRISTMAS_THEME_ENABLED
                  ? CHRISTMAS_PROMO.headline
                  : 'Unlock Your Full Cosmic Blueprint'}
              </h1>
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                {CHRISTMAS_THEME_ENABLED
                  ? CHRISTMAS_PROMO.subheadline
                  : 'Unlimited access to CoreChats AI, full natal & compatibility charts, 22,000+ cues, and daily personalized readings.'}
              </p>
            </div>

            {/* Stacked Plan Cards: Yearly on Top, Monthly Underneath */}
            <div className="space-y-3">
              {/* Yearly Card (Top) */}
              <button
                type="button"
                onClick={() => setBillingCycle('yearly')}
                className={`w-full text-left relative rounded-2xl p-4 sm:p-5 transition-all duration-200 border cursor-pointer ${
                  billingCycle === 'yearly'
                    ? CHRISTMAS_THEME_ENABLED
                      ? 'bg-gradient-to-r from-red-600/20 via-zinc-900/95 to-emerald-600/15 border-amber-400/80 shadow-[0_0_28px_rgba(245,158,11,0.18)]'
                      : 'bg-gradient-to-r from-amber-500/15 via-zinc-900/95 to-zinc-950 border-amber-400/75 shadow-[0_0_28px_rgba(245,158,11,0.16)]'
                    : 'bg-zinc-900/45 border-zinc-800/90 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-zinc-100">
                        Yearly Access
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          CHRISTMAS_THEME_ENABLED
                            ? 'bg-red-500/20 text-red-300 border-red-400/40'
                            : 'bg-amber-500/20 text-amber-300 border-amber-500/35'
                        }`}
                      >
                        {CHRISTMAS_THEME_ENABLED ? '50% OFF • Best Value' : 'Save 44%'}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400">
                      {CHRISTMAS_THEME_ENABLED
                        ? 'Only $5.00/mo equivalent • Billed annually'
                        : 'Only $9.99/mo equivalent • Billed annually'}
                    </p>
                  </div>

                  <div className="text-right flex-shrink-0">
                    {CHRISTMAS_THEME_ENABLED && (
                      <div className="text-[11px] text-zinc-500 line-through font-medium">
                        ${CHRISTMAS_PROMO.yearlyOriginal.toFixed(2)}/yr
                      </div>
                    )}
                    <div className="flex items-baseline justify-end gap-1">
                      <span className="text-2xl sm:text-3xl font-black text-white">
                        ${YEARLY_PRICE.toFixed(2)}
                      </span>
                      <span className="text-xs text-zinc-400 font-medium">/yr</span>
                    </div>
                  </div>
                </div>
              </button>

              {/* Monthly Card (Underneath) */}
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`w-full text-left relative rounded-2xl p-4 sm:p-5 transition-all duration-200 border cursor-pointer ${
                  billingCycle === 'monthly'
                    ? CHRISTMAS_THEME_ENABLED
                      ? 'bg-gradient-to-r from-red-600/20 via-zinc-900/95 to-emerald-600/15 border-amber-400/80 shadow-[0_0_28px_rgba(245,158,11,0.18)]'
                      : 'bg-gradient-to-r from-amber-500/15 via-zinc-900/95 to-zinc-950 border-amber-400/75 shadow-[0_0_28px_rgba(245,158,11,0.16)]'
                    : 'bg-zinc-900/45 border-zinc-800/90 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-zinc-100">
                        Monthly Access
                      </span>
                      {CHRISTMAS_THEME_ENABLED && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-500/20 text-red-300 border border-red-400/40">
                          50% OFF
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                        3-Day Free Trial
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400">
                      Flexible month-to-month • Cancel anytime
                    </p>
                  </div>

                  <div className="text-right flex-shrink-0">
                    {CHRISTMAS_THEME_ENABLED && (
                      <div className="text-[11px] text-zinc-500 line-through font-medium">
                        ${CHRISTMAS_PROMO.monthlyOriginal.toFixed(2)}/mo
                      </div>
                    )}
                    <div className="flex items-baseline justify-end gap-1">
                      <span className="text-2xl sm:text-3xl font-black text-white">
                        ${MONTHLY_PRICE.toFixed(2)}
                      </span>
                      <span className="text-xs text-zinc-400 font-medium">/mo</span>
                    </div>
                  </div>
                </div>
              </button>
            </div>
          </div>
        </section>

        {/* Clean Unified "Everything Included" Panel */}
        <section className="rounded-3xl bg-zinc-950/85 border border-zinc-800/80 overflow-hidden shadow-xl">
          <div className="px-5 py-4 sm:px-7 sm:py-5 border-b border-zinc-800/80 flex items-center justify-between">
            <h2 className="text-xs font-extrabold text-zinc-300 uppercase tracking-widest">
              Everything Included in Pro
            </h2>
            <span className="text-[11px] font-semibold text-amber-400">
              8 Modules
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:gap-px bg-zinc-800/40">
            {benefits.map((benefit) => {
              const Icon = benefit.icon;
              return (
                <div
                  key={benefit.label}
                  className="flex items-center gap-3.5 px-5 py-3.5 sm:px-6 sm:py-4 bg-zinc-950/95"
                >
                  <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center flex-shrink-0">
                    <Icon className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs sm:text-sm font-semibold text-zinc-100 truncate">
                      {benefit.label}
                    </div>
                    <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                      {benefit.description}
                    </p>
                  </div>
                  <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Sticky Always-Visible Bottom CTA Bar (never overlays bottom content) */}
      <div className="sticky bottom-0 z-40 w-full bg-[#050507]/95 backdrop-blur-xl border-t border-zinc-800/80 px-4 pt-3 pb-4 sm:py-4 shadow-[0_-12px_40px_rgba(0,0,0,0.85)]">
        <div className="max-w-2xl mx-auto space-y-2.5">
          <Button
            onClick={handleProceedToCheckout}
            disabled={isNavigating}
            className={`w-full h-14 sm:h-16 py-4 px-6 text-lg sm:text-xl font-black tracking-tight rounded-2xl flex items-center justify-center transition-all duration-200 active:scale-[0.98] border-none cursor-pointer disabled:opacity-90 ${
              CHRISTMAS_THEME_ENABLED
                ? 'bg-gradient-to-r from-red-600 via-red-500 to-amber-500 hover:from-red-500 hover:via-red-400 hover:to-amber-400 text-white shadow-[0_4px_28px_rgba(220,38,38,0.42)] hover:shadow-[0_6px_34px_rgba(220,38,38,0.6)]'
                : 'bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:from-amber-300 hover:via-amber-400 hover:to-amber-500 text-zinc-950 shadow-[0_4px_28px_rgba(245,158,11,0.38)] hover:shadow-[0_6px_34px_rgba(245,158,11,0.55)]'
            }`}
          >
            {isNavigating ? (
              <span className="inline-flex items-center gap-2.5">
                <Loader2 className={`w-5 h-5 animate-spin ${CHRISTMAS_THEME_ENABLED ? 'text-white' : 'text-zinc-950'}`} />
                <span>Opening Secure Checkout...</span>
              </span>
            ) : (
              <span>
                {billingCycle === 'yearly'
                  ? CHRISTMAS_THEME_ENABLED
                    ? 'Claim 50% Off Yearly'
                    : 'Get Yearly Pro'
                  : 'Start 3-Day Free Trial'}
              </span>
            )}
          </Button>

          <div className="flex items-center justify-center gap-2.5 text-[11px] text-zinc-400 flex-wrap text-center">
            <div className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
              <span>30-Day Money-Back Guarantee</span>
            </div>
            <span className="text-zinc-700">•</span>
            <span>Cancel Anytime</span>
          </div>
        </div>
      </div>
    </div>
  );
}
