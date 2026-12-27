import { useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/router';
import { ArrowLeft, Lock, ExternalLink } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { useAuth } from '@/context/AuthContext';
import { StarField } from '@/components/StarField';
import { PaymentLoadingSpinner } from '@/components/PaymentLoadingSpinner';
import { CHRISTMAS_THEME_ENABLED, CHRISTMAS_PROMO } from '@/config/seasonalTheme';

const DEFAULT_PLAN_ID = CHRISTMAS_THEME_ENABLED
  ? CHRISTMAS_PROMO.monthlyPlanId
  : process.env.NEXT_PUBLIC_WHOP_PLAN_ID || 'plan_7qAMgNloxfoE3';

// Dynamically import WhopElementsCheckout so that it only loads in browser
const WhopElementsCheckout = dynamic(
  () => import('@/components/WhopElementsCheckout'),
  {
    ssr: false,
    loading: () => <PaymentLoadingSpinner text="Preparing secure checkout" />,
  }
);

export default function CheckoutPage() {
  const router = useRouter();
  const { dbUser, refreshDbUser, loading: authLoading } = useAuth();

  const queryPlanId =
    typeof router.query.planId === 'string' && router.query.planId.startsWith('plan_')
      ? router.query.planId
      : DEFAULT_PLAN_ID;
  const isYearly = router.query.billing === 'yearly';
  const planTitle = isYearly ? 'GG33 Pro Yearly' : 'GG33 Pro Monthly';
  const billingLabel = isYearly
    ? `$${(CHRISTMAS_THEME_ENABLED ? CHRISTMAS_PROMO.yearlyPrice : 119.88).toFixed(2)} / year`
    : `$${(CHRISTMAS_THEME_ENABLED ? CHRISTMAS_PROMO.monthlyPrice : 17.88).toFixed(2)} / month`;
  const directCheckoutUrl = `https://whop.com/checkout/${queryPlanId}`;

  useEffect(() => {
    if (!authLoading && !dbUser) {
      router.replace('/login');
      return;
    }
  }, [dbUser, authLoading, router]);

  const handleComplete = async (paymentId?: string) => {
    try {
      await apiRequest('POST', '/api/upgrade-to-pro', {
        paymentId: paymentId || 'whop_checkout_success',
        odisId: dbUser?.odisId,
      });
      await refreshDbUser();
    } catch (e) {
      console.error('Error activating pro:', e);
    } finally {
      router.push('/?status=success');
    }
  };

  return (
    <div className="min-h-screen bg-[#050507] text-zinc-100 flex flex-col relative selection:bg-amber-500/30">
      <StarField />

      <main className="flex-1 max-w-xl w-full mx-auto px-4 py-6 sm:px-6 sm:py-10 relative z-10 flex flex-col justify-center">
        {/* Clean Minimal Back Link */}
        <div className="mb-5">
          <button
            onClick={() => router.back()}
            className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-400 hover:text-zinc-100 transition-colors group cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
            <span>Back</span>
          </button>
        </div>

        {/* Focused Distraction-Free Checkout Card */}
        <div className="bg-zinc-950/90 border border-zinc-800/90 rounded-3xl p-5 sm:p-7 shadow-[0_20px_70px_rgba(0,0,0,0.8)] space-y-5">
          {/* Clean Summary Header (No bulky icon box) */}
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-zinc-800/80">
            <div>
              <h1 className="text-base sm:text-lg font-bold text-zinc-100">
                {planTitle}
              </h1>
              <p className="text-xs text-zinc-400 mt-0.5">
                {CHRISTMAS_THEME_ENABLED
                  ? isYearly
                    ? 'Christmas Sale • 50% Off Yearly'
                    : 'Christmas Sale • 50% Off • 3-day free trial'
                  : isYearly
                    ? 'Billed annually • Save 44%'
                    : '3-day free trial • Cancel anytime'}
              </p>
            </div>
            <div className="text-right flex-shrink-0">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-300 border border-amber-500/25">
                {billingLabel}
              </span>
            </div>
          </div>

          {/* Embedded Whop Element */}
          <div className="rounded-2xl overflow-hidden border border-zinc-800/80 bg-zinc-900/30 min-h-[400px]">
            <WhopElementsCheckout
              planId={queryPlanId}
              onComplete={handleComplete}
            />
          </div>

          {/* Minimal Trust + Direct Link Fallback */}
          <div className="pt-2 flex flex-col items-center gap-2.5 text-center">
            <div className="inline-flex items-center gap-1.5 text-[11px] text-zinc-500">
              <Lock className="w-3 h-3 text-emerald-400" />
              <span>Encrypted checkout powered by Whop</span>
            </div>
            <a
              href={directCheckoutUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-amber-400 transition-colors underline underline-offset-2"
            >
              <span>Form not loading? Pay directly on Whop</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
