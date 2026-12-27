import { useEffect, useRef } from 'react';
import { CHRISTMAS_THEME_ENABLED } from '@/config/seasonalTheme';
import { InteractiveSnowBank } from '@/components/InteractiveSnowBank';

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

      {/* Interactive snowbank & buildable 3-tier snowman */}
      <InteractiveSnowBank />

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
