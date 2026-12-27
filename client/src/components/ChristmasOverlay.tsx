import { useEffect, useRef } from 'react';
import { CHRISTMAS_THEME_ENABLED } from '@/config/seasonalTheme';

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  opacity: number;
  swayOffset: number;
  swayAmp: number;
  isStar: boolean;
  rotation: number;
  rotSpeed: number;
}

const GARLAND_BULBS = [
  { x: 6, y: 18, color: '#fbbf24', delay: '0s' },
  { x: 14, y: 26, color: '#ef4444', delay: '0.4s' },
  { x: 22, y: 19, color: '#34d399', delay: '0.8s' },
  { x: 30, y: 12, color: '#f8fafc', delay: '1.2s' },
  { x: 38, y: 21, color: '#fbbf24', delay: '0.3s' },
  { x: 46, y: 27, color: '#ef4444', delay: '0.9s' },
  { x: 54, y: 20, color: '#f8fafc', delay: '1.5s' },
  { x: 62, y: 13, color: '#34d399', delay: '0.2s' },
  { x: 70, y: 22, color: '#fbbf24', delay: '1.1s' },
  { x: 78, y: 27, color: '#ef4444', delay: '0.6s' },
  { x: 86, y: 19, color: '#f8fafc', delay: '1.3s' },
  { x: 94, y: 14, color: '#fbbf24', delay: '0.5s' },
];

/**
 * Corner pine bough, holly berries, frosted snow tips & swaying ornaments.
 * Mirrored horizontally for the top-right corner.
 */
function CornerGarland({ side }: { side: 'left' | 'right' }) {
  const isRight = side === 'right';
  return (
    <div
      className={`fixed top-0 ${isRight ? 'right-0' : 'left-0'} z-40 pointer-events-none select-none w-36 h-36 sm:w-52 sm:h-52 lg:w-64 lg:h-64`}
      aria-hidden="true"
      style={isRight ? { transform: 'scaleX(-1)' } : undefined}
    >
      <svg
        viewBox="0 0 240 240"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full drop-shadow-[0_6px_18px_rgba(0,0,0,0.65)]"
      >
        <defs>
          <radialGradient id={`ornRed-${side}`} cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#fca5a5" />
            <stop offset="35%" stopColor="#dc2626" />
            <stop offset="100%" stopColor="#7f1d1d" />
          </radialGradient>
          <radialGradient id={`ornGold-${side}`} cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#fef3c7" />
            <stop offset="40%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#92400e" />
          </radialGradient>
          <linearGradient id={`pineDark-${side}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#065f46" />
            <stop offset="60%" stopColor="#064e3b" />
            <stop offset="100%" stopColor="#022c22" />
          </linearGradient>
          <linearGradient id={`pineLight-${side}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#047857" stopOpacity="0.95" />
          </linearGradient>
        </defs>

        {/* Hanging Ornament 1 (Gold bauble) */}
        <g className="origin-[68px_36px] animate-[christmasSway_4.2s_ease-in-out_infinite]">
          <line x1="68" y1="32" x2="68" y2="96" stroke="#fbbf24" strokeWidth="1" strokeOpacity="0.7" />
          <rect x="64" y="94" width="8" height="5" rx="1.5" fill="#d97706" />
          <circle cx="68" cy="112" r="14" fill={`url(#ornGold-${side})`} />
          <circle cx="63" cy="107" r="3.5" fill="#fffbeb" fillOpacity="0.55" />
        </g>

        {/* Hanging Ornament 2 (Ruby bauble) */}
        <g className="origin-[122px_20px] animate-[christmasSway_5s_ease-in-out_infinite_reverse]">
          <line x1="122" y1="16" x2="122" y2="66" stroke="#fbbf24" strokeWidth="1" strokeOpacity="0.65" />
          <rect x="118.5" y="64" width="7" height="4.5" rx="1.2" fill="#f59e0b" />
          <circle cx="122" cy="80" r="12" fill={`url(#ornRed-${side})`} />
          <circle cx="117.5" cy="75.5" r="3" fill="#ffe4e6" fillOpacity="0.5" />
        </g>

        {/* Hanging Sparkle Star */}
        <g className="origin-[32px_78px] animate-[christmasSway_3.8s_ease-in-out_infinite]">
          <line x1="32" y1="74" x2="32" y2="128" stroke="#fde68a" strokeWidth="0.9" strokeOpacity="0.6" />
          <path
            d="M32 126 L34.5 133 L41.5 135.5 L34.5 138 L32 145 L29.5 138 L22.5 135.5 L29.5 133 Z"
            fill="#fde68a"
            style={{ filter: 'drop-shadow(0 0 6px rgba(251,191,36,0.9))' }}
          />
        </g>

        {/* Back Pine Boughs */}
        <path d="M-10 -10 C40 6 95 16 175 10 C130 28 70 46 -10 72 Z" fill={`url(#pineDark-${side})`} />
        <path d="M-10 -10 C8 40 16 95 12 162 C30 116 44 66 74 -10 Z" fill={`url(#pineDark-${side})`} />

        {/* Layered Pine Sprigs */}
        <path d="M-6 28 Q35 20 82 34 Q42 46 -6 56 Z" fill={`url(#pineLight-${side})`} fillOpacity="0.72" />
        <path d="M22 -6 Q55 24 98 30 Q62 42 18 14 Z" fill={`url(#pineLight-${side})`} fillOpacity="0.68" />
        <path d="M-6 78 Q24 62 44 96 Q24 106 -6 118 Z" fill={`url(#pineLight-${side})`} fillOpacity="0.62" />
        <path d="M68 -6 Q106 8 148 6 Q116 24 72 22 Z" fill={`url(#pineLight-${side})`} fillOpacity="0.65" />

        {/* Frosted Snow Dusting on Top Pine Edge */}
        <path d="M0 12 Q32 4 64 14 Q98 6 138 10" stroke="#f8fafc" strokeWidth="3" strokeLinecap="round" strokeOpacity="0.5" />
        <path d="M12 0 Q6 36 16 68 Q8 96 12 126" stroke="#f8fafc" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.45" />
        <circle cx="48" cy="18" r="2.2" fill="#f8fafc" fillOpacity="0.75" />
        <circle cx="96" cy="12" r="2" fill="#f8fafc" fillOpacity="0.7" />
        <circle cx="24" cy="48" r="2.1" fill="#f8fafc" fillOpacity="0.7" />
        <circle cx="14" cy="92" r="1.8" fill="#f8fafc" fillOpacity="0.65" />

        {/* Crimson Holly Berry Clusters */}
        <g>
          <circle cx="42" cy="30" r="6" fill="#dc2626" />
          <circle cx="51" cy="24" r="5.5" fill="#b91c1c" />
          <circle cx="52" cy="34" r="5.5" fill="#ef4444" />
          <circle cx="40" cy="28" r="1.6" fill="#fee2e2" fillOpacity="0.7" />
          <circle cx="49" cy="22" r="1.4" fill="#fee2e2" fillOpacity="0.65" />
          <circle cx="50" cy="32" r="1.4" fill="#fee2e2" fillOpacity="0.7" />
        </g>
        <g>
          <circle cx="92" cy="18" r="5" fill="#dc2626" />
          <circle cx="100" cy="14" r="4.5" fill="#ef4444" />
          <circle cx="99" cy="22" r="4.5" fill="#b91c1c" />
          <circle cx="90.5" cy="16.5" r="1.3" fill="#fee2e2" fillOpacity="0.7" />
        </g>
        <g>
          <circle cx="20" cy="70" r="5" fill="#dc2626" />
          <circle cx="28" cy="65" r="4.5" fill="#ef4444" />
          <circle cx="26" cy="74" r="4.5" fill="#b91c1c" />
          <circle cx="18.5" cy="68.5" r="1.3" fill="#fee2e2" fillOpacity="0.7" />
        </g>
      </svg>
    </div>
  );
}

/**
 * Delicate frosted corner crystalline accent for bottom corners.
 */
function BottomCornerFrost({ side }: { side: 'left' | 'right' }) {
  const isRight = side === 'right';
  return (
    <div
      className={`fixed bottom-0 ${isRight ? 'right-0' : 'left-0'} z-20 pointer-events-none select-none w-28 h-28 sm:w-40 sm:h-40 opacity-55`}
      aria-hidden="true"
      style={isRight ? { transform: 'scaleX(-1)' } : undefined}
    >
      <svg viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
        <defs>
          <radialGradient id={`frostCorner-${side}`} cx="0%" cy="100%" r="90%">
            <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.22" />
            <stop offset="50%" stopColor="#bae6fd" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#bae6fd" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="160" height="160" fill={`url(#frostCorner-${side})`} />
        <g stroke="#e0f2fe" strokeOpacity="0.32" strokeWidth="1" strokeLinecap="round">
          <path d="M22 138 L22 114 M22 138 L46 138 M22 138 L40 120" />
          <path d="M16 122 L22 127 L28 122" />
          <path d="M36 144 L31 138 L36 132" />
          <path d="M58 148 L66 140 M62 144 L68 144 M62 144 L62 138" />
        </g>
      </svg>
    </div>
  );
}

/**
 * Global snowy Christmas atmosphere overlay.
 * Controlled solely by CHRISTMAS_THEME_ENABLED in client/src/config/seasonalTheme.ts
 */
export function ChristmasOverlay() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!CHRISTMAS_THEME_ENABLED) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    const isMobile = width < 768;
    const count = isMobile ? 48 : 95;
    const flakes: Snowflake[] = Array.from({ length: count }, (_, idx) => {
      const layer = idx % 3; // 0: distant dust, 1: mid crisp, 2: soft bokeh
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        radius: layer === 0 ? Math.random() * 1.1 + 0.5 : layer === 1 ? Math.random() * 1.8 + 1.2 : Math.random() * 2.8 + 2,
        speedY: layer === 0 ? Math.random() * 0.4 + 0.2 : layer === 1 ? Math.random() * 0.8 + 0.45 : Math.random() * 1.25 + 0.7,
        speedX: (Math.random() - 0.5) * 0.35,
        opacity: layer === 0 ? Math.random() * 0.3 + 0.15 : layer === 1 ? Math.random() * 0.45 + 0.3 : Math.random() * 0.35 + 0.18,
        swayOffset: Math.random() * Math.PI * 2,
        swayAmp: layer === 2 ? 0.55 : 0.25,
        isStar: layer === 1 && Math.random() < 0.22,
        rotation: Math.random() * Math.PI,
        rotSpeed: (Math.random() - 0.5) * 0.02,
      };
    });

    const drawCrystalFlake = (x: number, y: number, r: number, rot: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 0.9;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-r * 1.5, 0);
        ctx.lineTo(r * 1.5, 0);
        ctx.stroke();
        ctx.rotate(Math.PI / 3);
      }
      ctx.restore();
    };

    let animationId: number;
    let lastDraw = 0;
    const fpsInterval = 1000 / 30;

    const draw = (now: number) => {
      animationId = requestAnimationFrame(draw);
      if (document.hidden) return;

      const elapsed = now - lastDraw;
      if (elapsed < fpsInterval) return;
      lastDraw = now - (elapsed % fpsInterval);

      ctx.clearRect(0, 0, width, height);
      const t = now * 0.001;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.speedY;
        f.x += f.speedX + Math.sin(t * 0.75 + f.swayOffset) * f.swayAmp;
        f.rotation += f.rotSpeed;

        if (f.y > height + 10) {
          f.y = -10;
          f.x = Math.random() * width;
        }
        if (f.x > width + 10) f.x = -10;
        else if (f.x < -10) f.x = width + 10;

        ctx.globalAlpha = f.opacity;
        if (f.isStar) {
          drawCrystalFlake(f.x, f.y, f.radius, f.rotation);
        } else {
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    animationId = requestAnimationFrame(draw);

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationId);
    };
  }, []);

  if (!CHRISTMAS_THEME_ENABLED) return null;

  return (
    <>
      <style jsx global>{`
        @keyframes christmasSway {
          0%, 100% {
            transform: rotate(-3.2deg);
          }
          50% {
            transform: rotate(3.2deg);
          }
        }
        @keyframes christmasTwinkle {
          0%, 100% {
            opacity: 0.45;
            transform: scale(0.92);
          }
          50% {
            opacity: 1;
            transform: scale(1.18);
          }
        }
      `}</style>

      {/* Rich festive ambient holiday vignette (obsidian + subtle crimson/emerald/snow glow) */}
      <div
        className="fixed inset-0 pointer-events-none z-0"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(ellipse 90% 38% at 50% -6%, rgba(220, 38, 38, 0.13), transparent 65%), radial-gradient(ellipse 60% 36% at 0% 0%, rgba(16, 185, 129, 0.11), transparent 65%), radial-gradient(ellipse 60% 36% at 100% 0%, rgba(16, 185, 129, 0.11), transparent 65%), radial-gradient(ellipse 70% 25% at 50% 100%, rgba(224, 242, 254, 0.06), transparent 70%)',
        }}
      />

      {/* Draped Fairy-Light Garland along the top edge */}
      <div
        className="fixed top-0 inset-x-0 z-40 h-10 pointer-events-none overflow-hidden"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 100 36"
          preserveAspectRatio="none"
          className="w-full h-full"
        >
          <path
            d="M0 10 Q14 30 30 12 Q46 32 62 13 Q78 32 94 14 Q98 20 100 16"
            fill="none"
            stroke="#1f2937"
            strokeWidth="0.6"
            strokeOpacity="0.85"
          />
          {GARLAND_BULBS.map((b, i) => (
            <g key={i}>
              <circle
                cx={b.x}
                cy={b.y}
                r="2.4"
                fill={b.color}
                fillOpacity="0.24"
                style={{
                  transformOrigin: `${b.x}px ${b.y}px`,
                  animation: `christmasTwinkle 2.6s ease-in-out infinite`,
                  animationDelay: b.delay,
                }}
              />
              <circle
                cx={b.x}
                cy={b.y}
                r="1.1"
                fill={b.color}
                style={{
                  transformOrigin: `${b.x}px ${b.y}px`,
                  animation: `christmasTwinkle 2.6s ease-in-out infinite`,
                  animationDelay: b.delay,
                }}
              />
            </g>
          ))}
        </svg>
      </div>

      {/* Luxury Top Corner Pine Garlands with Holly & Swaying Baubles */}
      <CornerGarland side="left" />
      <CornerGarland side="right" />

      {/* Subtle Bottom Corner Frost Crystals */}
      <BottomCornerFrost side="left" />
      <BottomCornerFrost side="right" />

      {/* Multi-layer Snowfall (bokeh + dust + crystal star flakes) */}
      <canvas
        ref={canvasRef}
        className="fixed inset-0 pointer-events-none z-30"
        aria-hidden="true"
        style={{ opacity: 0.85 }}
      />
    </>
  );
}
