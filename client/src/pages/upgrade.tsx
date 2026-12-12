import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { Navigation } from '@/components/Navigation';
import { StarField } from '@/components/StarField';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/use-toast';
import {
  Crown,
  Check,
  Sparkles,
  ArrowLeft,
  ArrowRight,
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
} from 'lucide-react';

export const MONTHLY_PLAN_ID =
  process.env.NEXT_PUBLIC_WHOP_PLAN_ID || 'plan_7qAMgNloxfoE3';
export const YEARLY_PLAN_ID =
  process.env.NEXT_PUBLIC_WHOP_YEARLY_PLAN_ID || '';

export const MONTHLY_PRICE = 17.88;
export const YEARLY_PRICE = 119.88; // $9.99/mo equivalent (~44% off $214.56/yr)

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
  const { toast } = useToast();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [isNavigating, setIsNavigating] = useState(false);
  const notifiedRef = useRef(false);

  const yearlyAvailable = Boolean(YEARLY_PLAN_ID);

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

    if (billingCycle === 'yearly' && !yearlyAvailable) {
      toast({
        title: 'Yearly Plan Launching Soon',
        description:
          'Annual billing is being finalized. Select Monthly ($17.88/mo with a 3-day free trial) to start right away.',
      });
      setBillingCycle('monthly');
      return;
    }

    setIsNavigating(true);
    const selectedPlanId =
      billingCycle === 'yearly' && YEARLY_PLAN_ID ? YEARLY_PLAN_ID : MONTHLY_PLAN_ID;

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
    <div className="min-h-screen bg-[#050507] text-zinc-100 flex flex-col relative overflow-x-hidden selection:bg-amber-500/30">
      <StarField />
      <Navigation />

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 pt-4 pb-28 lg:pt-24 lg:pb-16 sm:px-6 relative z-10 space-y-8">
        {/* Top Back Button */}
        <div>
          <button
            onClick={() => router.back()}
            className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-400 hover:text-zinc-100 transition-colors group cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
            <span>Back</span>
          </button>
        </div>

        {/* Luxury Hero Card */}
        <section className="relative rounded-3xl overflow-hidden border border-amber-500/25 bg-zinc-950/80 shadow-[0_20px_70px_rgba(0,0,0,0.75)]">
          {/* Hero Artwork */}
          <div className="relative h-56 sm:h-72 w-full overflow-hidden bg-[#050507]">
            <img
              src="/images/pro-upgrade-hero.jpg"
              alt="GG33 Pro Celestial Sacred Geometry"
              className="w-full h-full object-cover object-center opacity-95 scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-zinc-950" />
            <div className="absolute inset-0 bg-gradient-to-r from-zinc-950/70 via-transparent to-zinc-950/70" />

            {/* Floating Pro Badge */}
            <div className="absolute top-4 left-4 sm:top-6 sm:left-6 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/70 backdrop-blur-md border border-amber-500/30 shadow-lg">
              <Crown className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-[11px] font-bold tracking-widest uppercase text-amber-300">
                GG33 Pro Membership
              </span>
            </div>
          </div>

          {/* Hero Copy + Pricing Selector */}
          <div className="px-5 pb-7 pt-2 sm:px-10 sm:pb-10 space-y-7 -mt-6 relative z-10">
            <div className="text-center max-w-xl mx-auto space-y-2.5">
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight bg-gradient-to-b from-white via-zinc-100 to-amber-200/90 bg-clip-text text-transparent">
                Unlock Your Full Cosmic Blueprint
              </h1>
              <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
                Get unlimited access to CoreChats AI, full natal &amp; compatibility
                charts, 22,000+ cues, and daily personalized energy readings.
              </p>
            </div>

            {/* Plan Cards: Monthly & Yearly */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl mx-auto">
              {/* Monthly Card */}
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`text-left relative rounded-2xl p-5 transition-all duration-200 border cursor-pointer ${
                  billingCycle === 'monthly'
                    ? 'bg-gradient-to-b from-amber-500/15 via-zinc-900/90 to-zinc-950 border-amber-400/70 shadow-[0_0_30px_rgba(245,158,11,0.18)]'
                    : 'bg-zinc-900/50 border-zinc-800/90 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Monthly
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    3-Day Free Trial
                  </span>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl font-black text-white">
                    ${MONTHLY_PRICE.toFixed(2)}
                  </span>
                  <span className="text-xs text-zinc-400 font-medium">/ month</span>
                </div>
                <p className="text-xs text-zinc-400 mt-2">
                  Flexible month-to-month access. Cancel anytime.
                </p>
              </button>

              {/* Yearly Card */}
              <button
                type="button"
                onClick={() => setBillingCycle('yearly')}
                className={`text-left relative rounded-2xl p-5 transition-all duration-200 border cursor-pointer ${
                  billingCycle === 'yearly'
                    ? 'bg-gradient-to-b from-amber-500/15 via-zinc-900/90 to-zinc-950 border-amber-400/70 shadow-[0_0_30px_rgba(245,158,11,0.18)]'
                    : 'bg-zinc-900/50 border-zinc-800/90 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Yearly
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    Save 44%
                  </span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black text-white">$9.99</span>
                  <span className="text-xs text-zinc-400 font-medium">/ month</span>
                  <span className="text-xs text-zinc-500 line-through ml-1">
                    ${MONTHLY_PRICE.toFixed(2)}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-2">
                  Billed at <span className="text-zinc-200 font-semibold">${YEARLY_PRICE.toFixed(2)}/year</span>
                  {!yearlyAvailable && ' • Coming Soon'}
                </p>
              </button>
            </div>

            {/* Primary CTA */}
            <div className="max-w-2xl mx-auto space-y-4">
              <Button
                onClick={handleProceedToCheckout}
                disabled={isNavigating}
                className="w-full h-14 sm:h-16 py-4 px-6 text-base sm:text-lg font-black tracking-wide bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:from-amber-300 hover:via-amber-400 hover:to-amber-500 text-zinc-950 shadow-[0_4px_28px_rgba(245,158,11,0.35)] hover:shadow-[0_6px_34px_rgba(245,158,11,0.5)] rounded-2xl flex items-center justify-center gap-3 transition-all duration-200 transform hover:-translate-y-0.5 active:scale-[0.98] border-none cursor-pointer disabled:opacity-90"
              >
                {isNavigating ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin text-zinc-950" />
                    <span>Opening Secure Checkout...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5 text-zinc-950 fill-zinc-950/20" />
                    <span>
                      {billingCycle === 'yearly'
                        ? `Continue with Yearly — $${YEARLY_PRICE.toFixed(2)}/yr`
                        : `Start 3-Day Free Trial — $${MONTHLY_PRICE.toFixed(2)}/mo`}
                    </span>
                    <ArrowRight className="w-5 h-5 stroke-[2.5]" />
                  </>
                )}
              </Button>

              <div className="flex items-center justify-center gap-3 text-xs text-zinc-400 flex-wrap text-center">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span>30-Day Money-Back Guarantee</span>
                </div>
                <span className="text-zinc-700">•</span>
                <span>Cancel Anytime</span>
                <span className="text-zinc-700">•</span>
                <span>Secured by Whop</span>
              </div>
            </div>
          </div>
        </section>

        {/* Everything Included Bento Grid */}
        <section className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-extrabold text-zinc-400 uppercase tracking-widest">
              Everything Included in Pro
            </h2>
            <span className="text-xs text-amber-400/90 font-semibold">
              8 Full Modules Unlocked
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {benefits.map((benefit) => {
              const Icon = benefit.icon;
              return (
                <div
                  key={benefit.label}
                  className="flex items-start gap-3.5 p-4 rounded-2xl bg-zinc-950/75 border border-zinc-800/80 backdrop-blur-sm hover:border-amber-500/30 transition-colors"
                >
                  <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Icon className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-semibold text-zinc-100">
                        {benefit.label}
                      </span>
                      <Check className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                    </div>
                    <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                      {benefit.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
