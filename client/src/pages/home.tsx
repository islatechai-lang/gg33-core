import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Navigation } from '@/components/Navigation';
import { StarField } from '@/components/StarField';
import { ProfileSetup, ProfileData } from '@/components/ProfileSetup';
import { LoadingScreen } from '@/components/LoadingScreen';
import { AppLoadingScreen } from '@/components/AppLoadingScreen';
import { ProfileOverview } from '@/components/ProfileOverview';
import { PersonalityInsights } from '@/components/PersonalityInsights';
import { DailyEnergy } from '@/components/DailyEnergy';
import { ExternalLink, Loader2, ArrowRight, Gift, Crown } from 'lucide-react';
import { useRouter } from 'next/router';
import { CHRISTMAS_THEME_ENABLED, CHRISTMAS_PROMO } from '@/config/seasonalTheme';
import { parseUTCDate } from '@shared/dateUtils';
import { useAuth } from '@/context/AuthContext';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

interface MembershipInfo {
  hasMembership: boolean;
  membershipId: string | null;
  status: string | null;
  manageUrl: string | null;
}

interface WhopUserData {
  profilePictureUrl: string | null;
  username: string;
  name: string | null;
}

export default function Home() {
  const { toast } = useToast();
  const router = useRouter();
  const { dbUser, needsOnboarding, refreshDbUser } = useAuth();
  
  const [isCalculating, setIsCalculating] = useState(false);
  const [pendingProfile, setPendingProfile] = useState<ProfileData | null>(null);
  const [isVerifyingPayment, setIsVerifyingPayment] = useState(false);

  // Check for checkout redirects (status=success & payment_id=...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get('status');
    const paymentId = params.get('payment_id');

    if (status === 'success' && dbUser) {
      const verifyPayment = async () => {
        setIsVerifyingPayment(true);
        toast({
          title: 'Activating GG33 Pro',
          description: 'Please wait a moment while we unlock all Pro access...',
        });

        try {
          const res = await apiRequest('POST', '/api/upgrade-to-pro', {
            paymentId: paymentId || 'whop_checkout_success',
            odisId: dbUser.odisId,
          });

          const data = await res.json();
          if (data.success) {
            toast({
              title: 'Welcome to GG33 Pro!',
              description: 'You now have full access to Cues Database, Explore, and CoreChats!',
            });
            await refreshDbUser();
            await Promise.all([
              queryClient.invalidateQueries({ queryKey: ['/api/me'] }),
              queryClient.invalidateQueries({ queryKey: ['/api/membership'] }),
              queryClient.invalidateQueries({ queryKey: ['/api/profile', dbUser.odisId] }),
            ]);
          } else {
            toast({
              variant: 'destructive',
              title: 'Verification Failed',
              description: data.error || 'Could not verify your payment with Whop.',
            });
          }
        } catch (error: any) {
          console.error('[VerifyPayment] Error:', error);
          toast({
            variant: 'destructive',
            title: 'Verification Error',
            description: 'Could not connect to verify payment. You can verify manually in the Get Pro modal.',
          });
        } finally {
          setIsVerifyingPayment(false);
          // Clear query params from address bar
          window.history.replaceState({}, document.title, window.location.pathname);
        }
      };

      verifyPayment();
    }
  }, [dbUser]);

  const profile: ProfileData | null = dbUser ? {
    odisId: dbUser.odisId,
    fullName: dbUser.fullName,
    birthDate: parseUTCDate(dbUser.birthDate),
    birthTime: dbUser.birthTime || '12:00',
    birthLocation: dbUser.birthLocation || 'Unknown',
  } : null;

  const whopUser: WhopUserData | null = dbUser ? {
    profilePictureUrl: (dbUser as any).whopProfilePictureUrl || null,
    username: (dbUser as any).whopUsername || dbUser.fullName,
    name: dbUser.fullName || null,
  } : null;

  const { data: membership } = useQuery<MembershipInfo>({
    queryKey: ['/api/membership'],
    staleTime: 0,
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    enabled: !!dbUser,
  });

  const isPro = dbUser?.isPro ?? membership?.hasMembership ?? false;

  const handleProfileComplete = (profileData: ProfileData) => {
    setPendingProfile(profileData);
    setIsCalculating(true);
  };

  const handleCalculationComplete = async () => {
    setPendingProfile(null);
    setIsCalculating(false);
    await refreshDbUser();
  };

  if (isVerifyingPayment) {
    return <AppLoadingScreen message="Verifying your Pro upgrade..." subMessage="GG33 Pro Activation" />;
  }

  if (isCalculating) {
    return (
      <>
        <StarField />
        <LoadingScreen onComplete={handleCalculationComplete} profile={pendingProfile || undefined} />
      </>
    );
  }

  if (needsOnboarding || !profile) {
    return (
      <>
        <StarField />
        <ProfileSetup onComplete={handleProfileComplete} />
      </>
    );
  }

  return (
    <>
      <StarField />
      <Navigation />

      <main className="pt-5 sm:pt-6 lg:pt-20 pb-28 lg:pb-16 px-4 min-h-screen" data-testid="dashboard">
        <div className="w-full max-w-6xl mx-auto space-y-6">
          {!isPro && (
            <button
              type="button"
              onClick={() => router.push('/upgrade')}
              className={`w-full text-left rounded-2xl p-4 sm:px-6 sm:py-4 border transition-all duration-200 flex items-center justify-between gap-4 cursor-pointer group active:scale-[0.99] ${
                CHRISTMAS_THEME_ENABLED
                  ? 'bg-gradient-to-r from-red-950/60 via-zinc-950/90 to-emerald-950/50 border-red-400/30 hover:border-amber-400/50 shadow-lg'
                  : 'bg-gradient-to-r from-amber-500/10 via-zinc-950/90 to-zinc-950 border-amber-500/25 hover:border-amber-400/50 shadow-lg'
              }`}
              data-testid="banner-home-upgrade"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 border ${
                    CHRISTMAS_THEME_ENABLED
                      ? 'bg-red-500/15 border-red-400/30 text-amber-300'
                      : 'bg-amber-500/15 border-amber-400/30 text-amber-400'
                  }`}
                >
                  {CHRISTMAS_THEME_ENABLED ? (
                    <Gift className="w-5 h-5" />
                  ) : (
                    <Crown className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm sm:text-base font-bold text-white truncate">
                      {CHRISTMAS_THEME_ENABLED
                        ? `${CHRISTMAS_PROMO.badge}: ${CHRISTMAS_PROMO.discountLabel} GG33 Pro`
                        : 'Upgrade to GG33 Pro'}
                    </span>
                    <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 uppercase">
                      {CHRISTMAS_THEME_ENABLED ? 'Limited Time' : '3-Day Free Trial'}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 truncate mt-0.5">
                    {CHRISTMAS_THEME_ENABLED
                      ? 'Unlock CoreChats AI, Birth Chart & 22,000+ cues at half price.'
                      : 'Unlock CoreChats AI, full Birth Chart, Compatibility & 22,000+ cues.'}
                  </p>
                </div>
              </div>

              <div
                className={`flex-shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition-transform group-hover:translate-x-0.5 ${
                  CHRISTMAS_THEME_ENABLED
                    ? 'bg-gradient-to-r from-red-600 to-amber-500 text-white'
                    : 'bg-gradient-to-r from-amber-400 to-amber-500 text-zinc-950'
                }`}
              >
                <span>{CHRISTMAS_THEME_ENABLED ? 'Claim 50%' : 'Upgrade'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>
          )}

          <ProfileOverview profile={profile} whopUser={whopUser} isPro={isPro} />

          <div className="grid lg:grid-cols-2 gap-6 items-stretch">
            <PersonalityInsights profile={profile} />
            <DailyEnergy profile={profile} isPro={isPro} />
          </div>
        </div>
      </main>
    </>
  );
}
