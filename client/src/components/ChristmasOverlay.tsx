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
}

const FAIRY_LIGHTS = [
  '#f59e0b', // warm gold
  '#ef4444', // christmas red
  '#10b981', // pine emerald
  '#e0f2fe', // icy snow white
  '#fbbf24', // champagne gold
  '#dc2626', // berry red
  '#34d399', // frosted mint
];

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
    const count = isMobile ? 38 : 70;
    const flakes: Snowflake[] = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: Math.random() * 2.2 + 0.8,
      speedY: Math.random() * 0.9 + 0.35,
      speedX: (Math.random() - 0.5) * 0.35,
      opacity: Math.random() * 0.45 + 0.2,
      swayOffset: Math.random() * Math.PI * 2,
    }));

    let animationId: number;
    let lastDraw = 0;
    const fpsInterval = 1000 / 30; // 30 FPS cap for smooth battery-friendly snow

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
        f.x += f.speedX + Math.sin(t * 0.8 + f.swayOffset) * 0.25;

        if (f.y > height + 6) {
          f.y = -6;
          f.x = Math.random() * width;
        }
        if (f.x > width + 6) f.x = -6;
        else if (f.x < -6) f.x = width + 6;

        ctx.globalAlpha = f.opacity;
        ctx.fillStyle = '#f8fafc';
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
      {/* Subtle snowy winter-holiday ambient vignette (zero blur cost) */}
      <div
        className="fixed inset-0 pointer-events-none z-0"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(ellipse 80% 35% at 50% -5%, rgba(220, 38, 38, 0.09), transparent 65%), radial-gradient(ellipse 65% 35% at 15% 10%, rgba(16, 185, 129, 0.07), transparent 65%), radial-gradient(ellipse 60% 35% at 85% 10%, rgba(248, 250, 252, 0.06), transparent 65%)',
        }}
      />

      {/* Delicate twinkling fairy-light string along the very top edge */}
      <div
        className="fixed top-0 inset-x-0 z-50 h-2 pointer-events-none flex items-start justify-around px-2 overflow-hidden"
        aria-hidden="true"
      >
        {Array.from({ length: 18 }).map((_, idx) => {
          const color = FAIRY_LIGHTS[idx % FAIRY_LIGHTS.length];
          return (
            <span
              key={idx}
              className="w-1.5 h-1.5 rounded-full animate-pulse"
              style={{
                backgroundColor: color,
                boxShadow: `0 0 8px ${color}, 0 0 14px ${color}`,
                animationDelay: `${(idx % 6) * 0.28}s`,
                animationDuration: '2.4s',
                opacity: 0.78,
              }}
            />
          );
        })}
      </div>

      {/* Gentle canvas snowfall layer */}
      <canvas
        ref={canvasRef}
        className="fixed inset-0 pointer-events-none z-30"
        aria-hidden="true"
        style={{ opacity: 0.75 }}
      />
    </>
  );
}
