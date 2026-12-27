import { useState, useCallback, useEffect, useRef } from 'react';
import { CHRISTMAS_THEME_ENABLED } from '@/config/seasonalTheme';

interface ScatterParticle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
}

/**
 * Interactive snow bank & buildable snowman (Claude-style winter easter egg).
 * - Click/tap the snow mound to build:
 *   1 = Snowball
 *   2 = 2-tier Snowman (combines with scarf, eyes & carrot nose)
 *   3 = 3-tier Deluxe Snowman (full body, buttons, arms & gold-banded top hat)
 *   4 = Breaks & scatters into flying snow particles, resetting cleanly!
 */
export function InteractiveSnowBank() {
  const [count, setCount] = useState(0); // 0..3 snowballs stacked
  const [wobble, setWobble] = useState(false);
  const [hintSeen, setHintSeen] = useState(false);
  const [particles, setParticles] = useState<ScatterParticle[]>([]);
  const rafRef = useRef<number | null>(null);

  const triggerScatter = useCallback(() => {
    const burst: ScatterParticle[] = Array.from({ length: 28 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 28 + (Math.random() - 0.5) * 0.3;
      const speed = Math.random() * 4.2 + 1.8;
      return {
        id: Date.now() + i,
        x: 44 + (Math.random() - 0.5) * 14,
        y: 62 + (Math.random() - 0.5) * 30,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.6,
        r: Math.random() * 4.5 + 2.2,
        life: 1,
      };
    });
    setParticles(burst);
  }, []);

  useEffect(() => {
    if (particles.length === 0) return;

    const step = () => {
      setParticles((prev) => {
        const next = prev
          .map((p) => ({
            ...p,
            x: p.x + p.vx,
            y: p.y + p.vy,
            vy: p.vy + 0.18, // gentle gravity
            life: p.life - 0.032,
          }))
          .filter((p) => p.life > 0);
        return next;
      });
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [particles.length > 0]);

  const handleSnowClick = () => {
    setHintSeen(true);
    setWobble(true);
    setTimeout(() => setWobble(false), 380);

    if (count < 3) {
      setCount((c) => c + 1);
    } else {
      triggerScatter();
      setCount(0);
    }
  };

  if (!CHRISTMAS_THEME_ENABLED) return null;

  return (
    <>
      <style jsx global>{`
        @keyframes snowBallPop {
          0% {
            transform: scale(0.35) translateY(10px);
            opacity: 0;
          }
          65% {
            transform: scale(1.08) translateY(-2px);
            opacity: 1;
          }
          100% {
            transform: scale(1) translateY(0);
            opacity: 1;
          }
        }
        @keyframes snowWobble {
          0%, 100% { transform: rotate(0deg); }
          25% { transform: rotate(-6deg); }
          55% { transform: rotate(5deg); }
          80% { transform: rotate(-2deg); }
        }
        .snow-pop {
          transform-origin: center bottom;
          animation: snowBallPop 0.34s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .snow-wobble {
          transform-origin: center bottom;
          animation: snowWobble 0.38s ease-in-out;
        }
      `}</style>

      {/* Subtle frosted snowbank hugging the top of the mobile bottom nav (or bottom edge on desktop) */}
      <div
        className="fixed bottom-[calc(4rem+env(safe-area-inset-bottom,0px))] lg:bottom-0 left-0 right-0 z-40 pointer-events-none select-none"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 1000 22"
          preserveAspectRatio="none"
          className="w-full h-3 sm:h-4 block"
        >
          <defs>
            <linearGradient id="snowBankGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
              <stop offset="65%" stopColor="#e2e8f0" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#cbd5e1" stopOpacity="0.72" />
            </linearGradient>
          </defs>
          <path
            d="M0 22 L0 12 Q60 4 125 11 Q210 18 310 9 Q400 2 490 12 Q585 19 680 8 Q770 1 855 11 Q930 16 1000 8 L1000 22 Z"
            fill="url(#snowBankGrad)"
          />
        </svg>
      </div>

      {/* Interactive Snowball / Snowman Builder perched right on the snowbank */}
      <div className="fixed bottom-[calc(4rem+env(safe-area-inset-bottom,0px)-2px)] lg:bottom-0 right-3 lg:left-6 lg:right-auto z-50 pointer-events-auto">
        <button
          type="button"
          onClick={handleSnowClick}
          title={
            count === 0
              ? 'Tap to roll a snowball'
              : count < 3
                ? 'Tap to add a snowball'
                : 'Tap to scatter!'
          }
          aria-label={
            count === 0
              ? 'Roll a snowball'
              : count === 1
                ? 'Add a second snowball to make a snowman'
                : count === 2
                  ? 'Add a third snowball to complete the snowman'
                  : 'Break and scatter the snowman'
          }
          className="relative w-[88px] h-[112px] flex items-end justify-center cursor-pointer focus:outline-none group"
        >
          {/* Subtle floating hint pill before first tap */}
          {!hintSeen && count === 0 && particles.length === 0 && (
            <span className="pointer-events-none absolute bottom-9 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded-full text-[9px] font-semibold tracking-wide bg-zinc-900/85 text-slate-200 border border-white/15 shadow-md animate-pulse">
              Tap snow
            </span>
          )}

          <svg
            viewBox="0 0 88 112"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={`w-[88px] h-[112px] overflow-visible ${wobble ? 'snow-wobble' : ''}`}
          >
            <defs>
              <radialGradient id="sbGrad" cx="36%" cy="32%" r="68%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="68%" stopColor="#eef2f6" />
                <stop offset="100%" stopColor="#cbd5e1" />
              </radialGradient>
            </defs>

            {/* Interactive snow mound base (always visible so users can tap it) */}
            <ellipse
              cx="44"
              cy="106"
              rx="28"
              ry="7"
              fill="url(#sbGrad)"
              className="transition-transform duration-200 group-hover:scale-105 origin-[44px_106px]"
            />

            {/* Scatter burst particles when breaking past 3 snowballs */}
            {particles.map((p) => (
              <circle
                key={p.id}
                cx={p.x}
                cy={p.y}
                r={p.r}
                fill="#f8fafc"
                fillOpacity={p.life}
              />
            ))}

            {/* 1 snowball: crisp round snowball sitting on the snow */}
            {count === 1 && (
              <g className="snow-pop">
                <circle cx="44" cy="89" r="17" fill="url(#sbGrad)" />
                <circle cx="38" cy="83" r="4" fill="#ffffff" fillOpacity="0.85" />
              </g>
            )}

            {/* 2 snowballs: combined into a cute 2-tier snowman */}
            {count === 2 && (
              <g>
                {/* Bottom ball */}
                <circle cx="44" cy="87" r="19" fill="url(#sbGrad)" />
                <circle cx="44" cy="82" r="2" fill="#18181b" />
                <circle cx="44" cy="90" r="2" fill="#18181b" />

                {/* Top head ball popping in */}
                <g className="snow-pop">
                  {/* Scarf */}
                  <rect x="30" y="65" width="28" height="6" rx="3" fill="#dc2626" />
                  <rect x="49" y="68" width="5.5" height="14" rx="2.5" fill="#b91c1c" transform="rotate(8 49 68)" />
                  {/* Head */}
                  <circle cx="44" cy="54" r="13.5" fill="url(#sbGrad)" />
                  {/* Eyes */}
                  <circle cx="39.5" cy="51" r="1.7" fill="#18181b" />
                  <circle cx="48.5" cy="51" r="1.7" fill="#18181b" />
                  {/* Carrot nose */}
                  <path d="M44 54.5 L55 56 L44 57.8 Z" fill="#f97316" />
                  {/* Rosy cheeks */}
                  <circle cx="36.5" cy="56" r="2" fill="#fca5a5" fillOpacity="0.55" />
                  <circle cx="51.5" cy="56" r="2" fill="#fca5a5" fillOpacity="0.55" />
                </g>
              </g>
            )}

            {/* 3 snowballs: full deluxe 3-tier snowman with top hat & stick arms */}
            {count === 3 && (
              <g>
                {/* Bottom ball */}
                <circle cx="44" cy="87" r="19" fill="url(#sbGrad)" />

                {/* Stick arms */}
                <path
                  d="M29 63 L14 52 M18 55 L15 48 M18 55 L11 56"
                  stroke="#78350f"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <path
                  d="M59 63 L74 52 M70 55 L73 48 M70 55 L77 56"
                  stroke="#78350f"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />

                {/* Middle torso ball */}
                <circle cx="44" cy="61" r="15" fill="url(#sbGrad)" />
                <circle cx="44" cy="56" r="2" fill="#18181b" />
                <circle cx="44" cy="63" r="2" fill="#18181b" />
                <circle cx="44" cy="70" r="2" fill="#18181b" />

                {/* Top head + scarf + gold-banded top hat */}
                <g className="snow-pop">
                  {/* Scarf */}
                  <rect x="31" y="42" width="26" height="5.5" rx="2.75" fill="#dc2626" />
                  <rect x="48" y="45" width="5.5" height="14" rx="2.5" fill="#b91c1c" transform="rotate(10 48 45)" />
                  {/* Head */}
                  <circle cx="44" cy="33" r="12" fill="url(#sbGrad)" />
                  {/* Eyes */}
                  <circle cx="39.8" cy="30.5" r="1.6" fill="#18181b" />
                  <circle cx="48.2" cy="30.5" r="1.6" fill="#18181b" />
                  {/* Carrot nose */}
                  <path d="M44 33.5 L55 34.8 L44 36.5 Z" fill="#f97316" />
                  {/* Rosy cheeks */}
                  <circle cx="37" cy="35" r="1.8" fill="#fca5a5" fillOpacity="0.55" />
                  <circle cx="51" cy="35" r="1.8" fill="#fca5a5" fillOpacity="0.55" />
                  {/* Sleek top hat with gold band */}
                  <rect x="30" y="21" width="28" height="3.2" rx="1.6" fill="#18181b" />
                  <rect x="34.5" y="8" width="19" height="14" rx="2.2" fill="#18181b" />
                  <rect x="34.5" y="18.2" width="19" height="2.6" fill="#f59e0b" />
                </g>
              </g>
            )}
          </svg>
        </button>
      </div>
    </>
  );
}
