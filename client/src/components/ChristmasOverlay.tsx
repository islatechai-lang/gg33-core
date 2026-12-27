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
}

/**
 * Clean, cozy, minimalist snowy Christmas atmosphere.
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
    const count = isMobile ? 42 : 85;
    const flakes: Snowflake[] = Array.from({ length: count }, (_, idx) => {
      const layer = idx % 3;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        radius:
          layer === 0
            ? Math.random() * 1 + 0.5
            : layer === 1
              ? Math.random() * 1.8 + 1
              : Math.random() * 2.6 + 1.8,
        speedY:
          layer === 0
            ? Math.random() * 0.35 + 0.2
            : layer === 1
              ? Math.random() * 0.7 + 0.4
              : Math.random() * 1.1 + 0.65,
        speedX: (Math.random() - 0.5) * 0.28,
        opacity:
          layer === 0
            ? Math.random() * 0.25 + 0.12
            : layer === 1
              ? Math.random() * 0.4 + 0.25
              : Math.random() * 0.3 + 0.18,
        swayOffset: Math.random() * Math.PI * 2,
        swayAmp: layer === 2 ? 0.5 : 0.22,
      };
    });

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
      ctx.fillStyle = '#f8fafc';
      const t = now * 0.001;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.speedY;
        f.x += f.speedX + Math.sin(t * 0.65 + f.swayOffset) * f.swayAmp;

        if (f.y > height + 8) {
          f.y = -8;
          f.x = Math.random() * width;
        }
        if (f.x > width + 8) f.x = -8;
        else if (f.x < -8) f.x = width + 8;

        ctx.globalAlpha = f.opacity;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fill();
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
      {/* Clean soft winter sky vignette */}
      <div
        className="fixed inset-0 pointer-events-none z-0"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(ellipse 80% 35% at 50% -8%, rgba(226, 232, 240, 0.10), transparent 70%), radial-gradient(ellipse 55% 25% at 50% 105%, rgba(241, 245, 249, 0.06), transparent 70%)',
        }}
      />

      {/* Minimalist cute snowman sitting quietly in bottom-left corner (desktop) */}
      <div
        className="hidden lg:block fixed bottom-3 left-5 z-20 pointer-events-none select-none opacity-85"
        aria-hidden="true"
      >
        <svg
          width="68"
          height="84"
          viewBox="0 0 80 98"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="drop-shadow-[0_4px_14px_rgba(255,255,255,0.12)]"
        >
          {/* Soft snow mound base */}
          <ellipse cx="40" cy="91" rx="34" ry="6" fill="#e2e8f0" fillOpacity="0.3" />
          {/* Body */}
          <circle cx="40" cy="68" r="20" fill="#f1f5f9" />
          <circle cx="34" cy="62" r="6" fill="#ffffff" fillOpacity="0.6" />
          {/* Buttons */}
          <circle cx="40" cy="62" r="2" fill="#18181b" />
          <circle cx="40" cy="70" r="2" fill="#18181b" />
          <circle cx="40" cy="78" r="2" fill="#18181b" />
          {/* Cozy red scarf */}
          <rect x="26" y="45" width="28" height="6" rx="3" fill="#dc2626" />
          <rect x="44" y="48" width="6" height="15" rx="2.5" fill="#b91c1c" transform="rotate(8 44 48)" />
          {/* Head */}
          <circle cx="40" cy="34" r="13" fill="#f8fafc" />
          {/* Eyes */}
          <circle cx="35.5" cy="31" r="1.6" fill="#18181b" />
          <circle cx="44.5" cy="31" r="1.6" fill="#18181b" />
          {/* Carrot nose */}
          <path d="M40 34.5 L49 36 L40 37.8 Z" fill="#f97316" />
          {/* Subtle rosy cheeks */}
          <circle cx="32.5" cy="35.5" r="2" fill="#fca5a5" fillOpacity="0.45" />
          <circle cx="47.5" cy="35.5" r="2" fill="#fca5a5" fillOpacity="0.45" />
          {/* Sleek top hat with gold band */}
          <rect x="25" y="21" width="30" height="3.5" rx="1.75" fill="#18181b" />
          <rect x="30" y="7" width="20" height="15" rx="2.5" fill="#18181b" />
          <rect x="30" y="18" width="20" height="2.8" fill="#f59e0b" />
        </svg>
      </div>

      {/* Gentle, clean falling snow */}
      <canvas
        ref={canvasRef}
        className="fixed inset-0 pointer-events-none z-30"
        aria-hidden="true"
        style={{ opacity: 0.72 }}
      />
    </>
  );
}
