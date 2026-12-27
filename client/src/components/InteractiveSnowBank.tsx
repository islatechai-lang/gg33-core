import { useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { CHRISTMAS_THEME_ENABLED } from '@/config/seasonalTheme';

interface SnowBody {
  id: number;
  x: number;
  tier: 1 | 2 | 3;
  vy: number;
  yOffset: number;
  pop: number;
  wobble: number;
  wobbleVel: number;
  scaleFactor: number;
}

interface PuffParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
}

/**
 * Thick, plowable, powdery interactive snowbank along the bottom nav (mobile)
 * or bottom edge (desktop) with pre-built snowmen (2 on left, 3 on right):
 * - Glide side-to-side: physically SCOOPS snow from where you slide and PILES it
 *   up ahead of your finger — real snow behavior, no watery ripples.
 * - Hold & lift upward (~22px+): scoops a real divot out of the snowbank and
 *   pulls a snowball out of that exact spot.
 * - Release without lifting: leaves your sculpted groove & pile right where you pushed it.
 * - Drop near a snowball or snowman:
 *     1 + 1 -> 2-tier Snowman (red scarf, eyes, carrot nose)
 *     2 + 1 -> 3-tier Deluxe Snowman (buttons, stick arms, gold-banded top hat)
 *     3 + 1 -> Breaks & scatters into flying snow particles, adding snow back to the bank!
 */
export function InteractiveSnowBank() {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hitStripRef = useRef<HTMLDivElement>(null);
  const isHiddenRoute =
    router.pathname === '/upgrade' || router.pathname === '/checkout';

  useEffect(() => {
    if (!CHRISTMAS_THEME_ENABLED || isHiddenRoute) return;

    const canvas = canvasRef.current;
    const hitStrip = hitStripRef.current;
    if (!canvas || !hitStrip) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const CANVAS_H = 160;
    const BASE_SNOW_H = 26; // thick, plush snowbank depth
    const MIN_SNOW_H = 6;
    const MAX_SNOW_H = 52;
    let width = window.innerWidth;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Persistent snow volume per column (no watery oscillation!)
    let numCols = Math.max(48, Math.round(width / 8));
    let snowHeight = new Float32Array(numCols);
    let nextId = 1;
    const bodies: SnowBody[] = [];
    const puffs: PuffParticle[] = [];

    const getOrganicBase = (x: number) => {
      return (
        Math.sin(x * 0.011) * 4.2 +
        Math.sin(x * 0.027 + 1.2) * 2.4 +
        Math.cos(x * 0.0045) * 2.2
      );
    };

    const seedSnowmen = () => {
      bodies.length = 0;
      const isMobile = width < 640;
      const sf = isMobile ? 0.68 : 0.94;

      // 1 snowman on the left
      const leftPlacements: Array<{ ratio: number; tier: 2 | 3 }> = isMobile
        ? [{ ratio: 0.11, tier: 3 }]
        : [{ ratio: 0.075, tier: 3 }];

      // 2 snowmen on the right
      const rightPlacements: Array<{ ratio: number; tier: 2 | 3 }> = isMobile
        ? [
            { ratio: 0.78, tier: 2 },
            { ratio: 0.91, tier: 3 },
          ]
        : [
            { ratio: 0.84, tier: 2 },
            { ratio: 0.925, tier: 3 },
          ];

      [...leftPlacements, ...rightPlacements].forEach((p) => {
        bodies.push({
          id: nextId++,
          x: Math.round(width * p.ratio),
          tier: p.tier,
          vy: 0,
          yOffset: 0,
          pop: 1,
          wobble: 0,
          wobbleVel: 0,
          scaleFactor: sf,
        });
      });
    };

    const initSurface = () => {
      width = window.innerWidth;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(CANVAS_H * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${CANVAS_H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      numCols = Math.max(48, Math.round(width / 8));
      snowHeight = new Float32Array(numCols);
      for (let i = 0; i < numCols; i++) {
        const x = (i / (numCols - 1)) * width;
        snowHeight[i] = BASE_SNOW_H + getOrganicBase(x);
      }

      seedSnowmen();
    };

    initSurface();
    window.addEventListener('resize', initSurface, { passive: true });

    const clampSnow = (v: number) => Math.max(MIN_SNOW_H, Math.min(MAX_SNOW_H, v));

    const getColIndex = (x: number) => {
      const clamped = Math.max(0, Math.min(width - 1, x));
      return Math.round((clamped / width) * (numCols - 1));
    };

    const getSurfaceY = (x: number) => {
      const idx = getColIndex(x);
      return CANVAS_H - snowHeight[idx];
    };

    /**
     * Add or remove real snow volume at x using a smooth bell curve.
     */
    const modifySnow = (x: number, amount: number, radiusCols = 4) => {
      const center = getColIndex(x);
      for (let i = -radiusCols; i <= radiusCols; i++) {
        const idx = center + i;
        if (idx < 0 || idx >= numCols) continue;
        const t = i / (radiusCols + 1);
        const weight = Math.cos(t * Math.PI * 0.5);
        snowHeight[idx] = clampSnow(snowHeight[idx] + amount * weight * weight);
      }
    };

    /**
     * Plow / move real snow from behind the finger to ahead of the finger.
     */
    const plowSnow = (fromX: number, toX: number) => {
      const dx = toX - fromX;
      if (Math.abs(dx) < 0.8) return;

      const dir = dx > 0 ? 1 : -1;
      const moveAmt = Math.min(2.6, Math.abs(dx) * 0.24);
      const fromIdx = getColIndex(fromX);

      // Measure how much snow is actually available to push
      const available = Math.max(0, snowHeight[fromIdx] - MIN_SNOW_H);
      const scooped = Math.min(moveAmt, available * 0.5);
      if (scooped <= 0.05) return;

      // Scoop from where the finger just was
      modifySnow(fromX, -scooped, 3);
      // Pile it up right in front of the direction of movement
      modifySnow(toX + dir * 20, scooped * 0.96, 4);
    };

    /**
     * Very gentle repose settling so extreme vertical cliffs soften like real powdery snow
     * (never oscillates like water!).
     */
    const settleSnow = () => {
      const maxSlope = 2.6;
      for (let i = 0; i < numCols - 1; i++) {
        const diff = snowHeight[i] - snowHeight[i + 1];
        if (Math.abs(diff) > maxSlope) {
          const transfer = (diff - Math.sign(diff) * maxSlope) * 0.14;
          snowHeight[i] -= transfer;
          snowHeight[i + 1] += transfer;
        }
      }
    };

    const spawnPuffs = (x: number, y: number, count: number, spread = 2.4, upBias = 1.4) => {
      for (let i = 0; i < count; i++) {
        puffs.push({
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * spread * 2,
          vy: -(Math.random() * upBias + 0.5),
          r: Math.random() * 2.8 + 1.2,
          life: 1,
        });
      }
    };

    const spawnBurst = (x: number, y: number) => {
      for (let i = 0; i < 34; i++) {
        const angle = (Math.PI * 2 * i) / 34 + (Math.random() - 0.5) * 0.25;
        const spd = Math.random() * 4.4 + 1.6;
        puffs.push({
          x: x + (Math.random() - 0.5) * 12,
          y: y + (Math.random() - 0.5) * 16,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - 2.3,
          r: Math.random() * 4 + 1.8,
          life: 1,
        });
      }
    };

    const drawSnowball = (x: number, y: number, r: number) => {
      const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.32, r * 0.12, x, y, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.68, '#edf2f7');
      grad.addColorStop(1, '#cbd5e1');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawSnowBody = (b: SnowBody) => {
      const groundY = getSurfaceY(b.x) + 5;
      const scale = (0.2 + 0.8 * b.pop) * b.scaleFactor;
      ctx.save();
      ctx.translate(b.x, groundY + b.yOffset);
      ctx.rotate(b.wobble);
      ctx.scale(scale, scale);

      if (b.tier === 1) {
        drawSnowball(0, -15, 16);
      } else if (b.tier === 2) {
        drawSnowball(0, -16, 17);
        ctx.fillStyle = '#18181b';
        ctx.beginPath();
        ctx.arc(0, -21, 1.9, 0, Math.PI * 2);
        ctx.arc(0, -13, 1.9, 0, Math.PI * 2);
        ctx.fill();
        // Cozy red scarf
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.roundRect(-13, -34, 26, 5.5, 2.75);
        ctx.fill();
        ctx.save();
        ctx.translate(7, -30);
        ctx.rotate(0.16);
        ctx.fillStyle = '#b91c1c';
        ctx.beginPath();
        ctx.roundRect(-2.5, 0, 5, 13, 2.2);
        ctx.fill();
        ctx.restore();
        // Head
        drawSnowball(0, -44, 12.5);
        ctx.fillStyle = '#18181b';
        ctx.beginPath();
        ctx.arc(-4.2, -46.8, 1.6, 0, Math.PI * 2);
        ctx.arc(4.2, -46.8, 1.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(252,165,165,0.5)';
        ctx.beginPath();
        ctx.arc(-7.2, -42.5, 1.8, 0, Math.PI * 2);
        ctx.arc(7.2, -42.5, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(0, -43.5);
        ctx.lineTo(10.5, -42);
        ctx.lineTo(0, -40.5);
        ctx.closePath();
        ctx.fill();
      } else {
        drawSnowball(0, -16, 17);
        // Stick arms
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2.3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-13, -39);
        ctx.lineTo(-27, -49);
        ctx.moveTo(-23, -46);
        ctx.lineTo(-26, -53);
        ctx.moveTo(-23, -46);
        ctx.lineTo(-30, -45);
        ctx.moveTo(13, -39);
        ctx.lineTo(27, -49);
        ctx.moveTo(23, -46);
        ctx.lineTo(26, -53);
        ctx.moveTo(23, -46);
        ctx.lineTo(30, -45);
        ctx.stroke();

        // Middle torso
        drawSnowball(0, -40, 14);
        ctx.fillStyle = '#18181b';
        ctx.beginPath();
        ctx.arc(0, -45, 1.8, 0, Math.PI * 2);
        ctx.arc(0, -38, 1.8, 0, Math.PI * 2);
        ctx.arc(0, -31, 1.8, 0, Math.PI * 2);
        ctx.fill();

        // Red scarf
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.roundRect(-12, -55, 24, 5, 2.5);
        ctx.fill();
        ctx.save();
        ctx.translate(6.5, -51.5);
        ctx.rotate(0.18);
        ctx.fillStyle = '#b91c1c';
        ctx.beginPath();
        ctx.roundRect(-2.3, 0, 4.8, 13, 2.2);
        ctx.fill();
        ctx.restore();

        // Head
        drawSnowball(0, -64, 11.2);
        ctx.fillStyle = '#18181b';
        ctx.beginPath();
        ctx.arc(-3.8, -66.5, 1.5, 0, Math.PI * 2);
        ctx.arc(3.8, -66.5, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(252,165,165,0.5)';
        ctx.beginPath();
        ctx.arc(-6.4, -62.5, 1.6, 0, Math.PI * 2);
        ctx.arc(6.4, -62.5, 1.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(0, -63.5);
        ctx.lineTo(10, -62);
        ctx.lineTo(0, -60.5);
        ctx.closePath();
        ctx.fill();

        // Sleek top hat with gold band
        ctx.fillStyle = '#18181b';
        ctx.beginPath();
        ctx.roundRect(-13, -76, 26, 3.2, 1.6);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(-8.8, -88, 17.6, 13, 2.2);
        ctx.fill();
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(-8.8, -78.6, 17.6, 2.4);
      }

      ctx.restore();
    };

    // Active pointer interaction state
    let pointerActive = false;
    let pointerId: number | null = null;
    let lastX = 0;
    let downY = 0;
    let liftedBall: { x: number; y: number; r: number } | null = null;
    const LIFT_THRESHOLD = 22;

    const handlePointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      pointerActive = true;
      pointerId = e.pointerId;
      lastX = x;
      downY = y;
      liftedBall = null;
      hitStrip.setPointerCapture?.(e.pointerId);

      // Gentle finger press dent into the thick snow
      modifySnow(x, -1.6, 3);
      spawnPuffs(x, getSurfaceY(x), 3, 1.6, 1.2);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!pointerActive || e.pointerId !== pointerId) return;

      const rect = canvas.getBoundingClientRect();
      const x = Math.max(16, Math.min(width - 16, e.clientX - rect.left));
      const y = Math.max(16, Math.min(CANVAS_H - 6, e.clientY - rect.top));
      const prevX = lastX;
      lastX = x;

      const liftDist = downY - y;
      if (liftDist < LIFT_THRESHOLD && !liftedBall) {
        // Slide side-to-side -> PHYSICALLY move/plow snow to where you push it!
        plowSnow(prevX, x);
        if (Math.abs(x - prevX) > 2) {
          spawnPuffs(x, getSurfaceY(x), 1, 1.5, 1.0);
        }
      } else {
        if (!liftedBall) {
          // FIRST moment of lift -> visibly scoop/reduce a real divot from the snowbank!
          modifySnow(x, -8.5, 5);
          spawnPuffs(x, getSurfaceY(x), 7, 2.3, 2.1);
        }
        liftedBall = { x, y, r: 15.5 };
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!pointerActive || e.pointerId !== pointerId) return;

      if (liftedBall) {
        const dropX = liftedBall.x;
        const dropY = liftedBall.y;
        const isMobile = width < 640;
        const sf = isMobile ? 0.62 : 0.92;
        const nearby = bodies.find((b) => Math.abs(b.x - dropX) < (isMobile ? 28 : 38));

        if (!nearby) {
          bodies.push({
            id: nextId++,
            x: dropX,
            tier: 1,
            vy: -2.0,
            yOffset: Math.min(-4, dropY - getSurfaceY(dropX)),
            pop: 0.6,
            wobble: 0,
            wobbleVel: (Math.random() - 0.5) * 0.08,
            scaleFactor: sf,
          });
          // Compress snow slightly under the new snowball
          modifySnow(dropX, 2.5, 4);
          spawnPuffs(dropX, getSurfaceY(dropX), 6, 2.0, 1.4);
        } else if (nearby.tier < 3) {
          nearby.tier = (nearby.tier + 1) as 2 | 3;
          nearby.pop = 0.72;
          nearby.wobbleVel += (dropX > nearby.x ? 1 : -1) * 0.14;
          spawnPuffs(nearby.x, getSurfaceY(nearby.x) - nearby.tier * 16 * nearby.scaleFactor, 9, 2.4, 2.1);
        } else {
          // More than 3 snowballs -> BREAK & SCATTER back into the snowbank!
          spawnBurst(nearby.x, getSurfaceY(nearby.x) - 38 * nearby.scaleFactor);
          modifySnow(nearby.x, 7.5, 6);
          const idx = bodies.indexOf(nearby);
          if (idx !== -1) bodies.splice(idx, 1);
        }
      }

      pointerActive = false;
      pointerId = null;
      liftedBall = null;
    };

    hitStrip.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    let rafId: number;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (document.hidden) return;

      // Very gentle powdery snow settling (no watery oscillation!)
      settleSnow();

      ctx.clearRect(0, 0, width, CANVAS_H);

      // Draw all snowmen/snowballs tucked neatly into the snowbank
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        b.pop = Math.min(1, b.pop + 0.08);
        if (b.yOffset < 0 || b.vy < 0) {
          b.vy += 0.48;
          b.yOffset += b.vy;
          if (b.yOffset >= 0) {
            b.yOffset = 0;
            if (Math.abs(b.vy) > 1.8) {
              b.vy = -b.vy * 0.25;
              b.wobbleVel += (Math.random() - 0.5) * 0.05;
            } else {
              b.vy = 0;
            }
          }
        }
        b.wobbleVel += -b.wobble * 0.14;
        b.wobbleVel *= 0.84;
        b.wobble += b.wobbleVel;

        drawSnowBody(b);
      }

      // Draw thick, plush powdery snowbank
      const grad = ctx.createLinearGradient(0, CANVAS_H - MAX_SNOW_H, 0, CANVAS_H);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.55, '#f1f5f9');
      grad.addColorStop(0.85, '#dbe4ee');
      grad.addColorStop(1, '#c5d1df');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, CANVAS_H);
      for (let i = 0; i < numCols; i++) {
        const x = (i / (numCols - 1)) * width;
        const y = CANVAS_H - snowHeight[i];
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, CANVAS_H);
      ctx.closePath();
      ctx.fill();

      // Subtle powdery snow rim highlight for fluffy thickness
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < numCols; i++) {
        const x = (i / (numCols - 1)) * width;
        const y = CANVAS_H - snowHeight[i] + 0.5;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Draw lifted snowball following user
      if (liftedBall) {
        drawSnowball(liftedBall.x, liftedBall.y, liftedBall.r);
      }

      // Update & draw puffs / scatter particles
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.14;
        p.life -= 0.028;
        if (p.life <= 0) {
          puffs.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = p.life;
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('resize', initSurface);
      hitStrip.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      cancelAnimationFrame(rafId);
    };
  }, [isHiddenRoute]);

  if (!CHRISTMAS_THEME_ENABLED || isHiddenRoute) return null;

  return (
    <>
      {/* Full-height visual canvas (never blocks clicks above the snowbank) */}
      <canvas
        ref={canvasRef}
        className="fixed bottom-[calc(4rem+env(safe-area-inset-bottom,0px))] lg:bottom-0 left-0 right-0 z-40 pointer-events-none select-none"
        aria-hidden="true"
      />
      {/* Thin interactive hit-strip hugging only the thick snowbank */}
      <div
        ref={hitStripRef}
        className="fixed bottom-[calc(4rem+env(safe-area-inset-bottom,0px))] lg:bottom-0 left-0 right-0 h-10 z-50 cursor-grab active:cursor-grabbing select-none"
        style={{ touchAction: 'none' }}
        aria-label="Interactive snowbank — glide to push and pile snow, or hold and lift up to scoop a snowball and build a snowman"
      />
    </>
  );
}
