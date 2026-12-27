import { useEffect, useRef } from 'react';
import { CHRISTMAS_THEME_ENABLED } from '@/config/seasonalTheme';

interface SnowBody {
  id: number;
  x: number;
  tier: 1 | 2 | 3;
  vy: number;
  yOffset: number; // bounce offset above rest
  pop: number; // 0..1 scale-in progress
  wobble: number; // damped sway angle
  wobbleVel: number;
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
 * True physics interactive snowbank along the top edge of the mobile bottom nav
 * (or bottom edge on desktop):
 * - Glide side-to-side along the snow: snow indents, ripples & kicks up snow puffs.
 * - Release without lifting: nothing spawns, snow softly settles back.
 * - Hold & lift upward (~22px+): pulls a snowball right out of the snow!
 * - Drop near/on another snowball or snowman:
 *     1 + 1 -> 2-tier Snowman (red scarf, eyes, carrot nose)
 *     2 + 1 -> 3-tier Deluxe Snowman (buttons, stick arms, gold-banded top hat)
 *     3 + 1 -> POOF! Breaks & scatters into flying snow particles!
 */
export function InteractiveSnowBank() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hitStripRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!CHRISTMAS_THEME_ENABLED) return;

    const canvas = canvasRef.current;
    const hitStrip = hitStripRef.current;
    if (!canvas || !hitStrip) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const CANVAS_H = 148;
    const BASE_SNOW_H = 16; // rest height of the snowbank from bottom of canvas
    let width = window.innerWidth;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    // 1D spring-wave grid for snowbank surface
    let numCols = Math.max(40, Math.round(width / 10));
    let heights = new Float32Array(numCols);
    let velocities = new Float32Array(numCols);

    const initSurface = () => {
      width = window.innerWidth;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(CANVAS_H * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${CANVAS_H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      numCols = Math.max(40, Math.round(width / 10));
      heights = new Float32Array(numCols);
      velocities = new Float32Array(numCols);
    };

    initSurface();
    window.addEventListener('resize', initSurface, { passive: true });

    let nextId = 1;
    const bodies: SnowBody[] = [];
    const puffs: PuffParticle[] = [];

    // Active pointer interaction state
    let pointerActive = false;
    let pointerId: number | null = null;
    let lastX = 0;
    let downY = 0;
    let liftedBall: { x: number; y: number; r: number } | null = null;
    const LIFT_THRESHOLD = 22;

    const getRestOffset = (x: number) => {
      // Gentle organic snowdrift undulation across the full width
      return (
        Math.sin(x * 0.011) * 3.5 +
        Math.sin(x * 0.029 + 1.4) * 2.1 +
        Math.cos(x * 0.005) * 1.8
      );
    };

    const getSurfaceY = (x: number) => {
      const clamped = Math.max(0, Math.min(width - 1, x));
      const idx = Math.floor((clamped / width) * (numCols - 1));
      const baseH = BASE_SNOW_H + getRestOffset(clamped) + heights[idx];
      return CANVAS_H - Math.max(4, baseH);
    };

    const spawnPuffs = (x: number, y: number, count: number, spread = 2.6, upBias = 1.6) => {
      for (let i = 0; i < count; i++) {
        puffs.push({
          x: x + (Math.random() - 0.5) * 12,
          y: y + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * spread * 2,
          vy: -(Math.random() * upBias + 0.6),
          r: Math.random() * 2.6 + 1.2,
          life: 1,
        });
      }
    };

    const spawnBurst = (x: number, y: number) => {
      for (let i = 0; i < 32; i++) {
        const angle = (Math.PI * 2 * i) / 32 + (Math.random() - 0.5) * 0.25;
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

    const disturbSnow = (x: number, dx: number, strength = 1) => {
      const centerIdx = Math.round((x / width) * (numCols - 1));
      const radius = 3;
      for (let i = -radius; i <= radius; i++) {
        const idx = centerIdx + i;
        if (idx < 0 || idx >= numCols) continue;
        const falloff = 1 - Math.abs(i) / (radius + 1);
        // Indent right under finger, push subtle wave ahead of movement
        velocities[idx] -= 1.85 * falloff * strength;
        const aheadIdx = idx + (dx > 0 ? 2 : -2);
        if (aheadIdx >= 0 && aheadIdx < numCols && Math.abs(dx) > 0.5) {
          velocities[aheadIdx] += Math.min(2.6, Math.abs(dx) * 0.16) * falloff;
        }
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
      const groundY = getSurfaceY(b.x) + 4;
      const scale = 0.2 + 0.8 * b.pop;
      ctx.save();
      ctx.translate(b.x, groundY + b.yOffset);
      ctx.rotate(b.wobble);
      ctx.scale(scale, scale);

      if (b.tier === 1) {
        drawSnowball(0, -15, 16);
      } else if (b.tier === 2) {
        // Bottom ball
        drawSnowball(0, -16, 17);
        // Coal buttons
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
        // Eyes
        ctx.fillStyle = '#18181b';
        ctx.beginPath();
        ctx.arc(-4.2, -46.8, 1.6, 0, Math.PI * 2);
        ctx.arc(4.2, -46.8, 1.6, 0, Math.PI * 2);
        ctx.fill();
        // Rosy cheeks
        ctx.fillStyle = 'rgba(252,165,165,0.5)';
        ctx.beginPath();
        ctx.arc(-7.2, -42.5, 1.8, 0, Math.PI * 2);
        ctx.arc(7.2, -42.5, 1.8, 0, Math.PI * 2);
        ctx.fill();
        // Carrot nose
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(0, -43.5);
        ctx.lineTo(10.5, -42);
        ctx.lineTo(0, -40.5);
        ctx.closePath();
        ctx.fill();
      } else {
        // Tier 3: Full deluxe snowman!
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
        // Cheeks
        ctx.fillStyle = 'rgba(252,165,165,0.5)';
        ctx.beginPath();
        ctx.arc(-6.4, -62.5, 1.6, 0, Math.PI * 2);
        ctx.arc(6.4, -62.5, 1.6, 0, Math.PI * 2);
        ctx.fill();
        // Carrot nose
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

      disturbSnow(x, 0, 1.2);
      spawnPuffs(x, getSurfaceY(x), 4, 1.8, 1.4);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!pointerActive || e.pointerId !== pointerId) return;

      const rect = canvas.getBoundingClientRect();
      const x = Math.max(18, Math.min(width - 18, e.clientX - rect.left));
      const y = Math.max(18, Math.min(CANVAS_H - 6, e.clientY - rect.top));
      const dx = x - lastX;
      lastX = x;

      // If still down inside snow, glide/ripple the snow!
      const liftDist = downY - y;
      if (liftDist < LIFT_THRESHOLD && !liftedBall) {
        disturbSnow(x, dx, Math.min(1.8, 0.8 + Math.abs(dx) * 0.05));
        if (Math.abs(dx) > 1.5) {
          spawnPuffs(x, getSurfaceY(x), 1, 1.4, 1.1);
        }
      } else {
        // User lifted up! Roll & hold a snowball following their finger/cursor
        if (!liftedBall) {
          spawnPuffs(x, getSurfaceY(x), 6, 2.2, 2);
        }
        liftedBall = { x, y, r: 15.5 };
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!pointerActive || e.pointerId !== pointerId) return;

      // Release without lifting -> NOTHING spawns, snow just settles softly!
      if (liftedBall) {
        const dropX = liftedBall.x;
        const dropY = liftedBall.y;

        // Check if dropped near an existing snowball / snowman to combine!
        const nearby = bodies.find((b) => Math.abs(b.x - dropX) < 38);

        if (!nearby) {
          bodies.push({
            id: nextId++,
            x: dropX,
            tier: 1,
            vy: -2.2,
            yOffset: Math.min(-4, dropY - getSurfaceY(dropX)),
            pop: 0.6,
            wobble: 0,
            wobbleVel: (Math.random() - 0.5) * 0.08,
          });
          disturbSnow(dropX, 0, 1.3);
          spawnPuffs(dropX, getSurfaceY(dropX), 6, 2.1, 1.4);
        } else if (nearby.tier < 3) {
          // Combine! 1 -> 2-tier Snowman, 2 -> 3-tier Deluxe Snowman
          nearby.tier = (nearby.tier + 1) as 2 | 3;
          nearby.pop = 0.72;
          nearby.wobbleVel += (dropX > nearby.x ? 1 : -1) * 0.14;
          spawnPuffs(nearby.x, getSurfaceY(nearby.x) - nearby.tier * 18, 9, 2.5, 2.2);
        } else {
          // More than 3 snowballs -> BREAK & SCATTER!
          spawnBurst(nearby.x, getSurfaceY(nearby.x) - 42);
          disturbSnow(nearby.x, 0, 2.0);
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

      // 1. Update 1D snowbank spring waves
      const tension = 0.045;
      const damping = 0.86;
      const spread = 0.22;

      for (let i = 0; i < numCols; i++) {
        const force = -tension * heights[i];
        velocities[i] = (velocities[i] + force) * damping;
        heights[i] += velocities[i];
        heights[i] = Math.max(-10, Math.min(12, heights[i]));
      }

      // Propagate gentle ripple to neighbors
      for (let i = 0; i < numCols; i++) {
        if (i > 0) velocities[i - 1] += spread * (heights[i] - heights[i - 1]) * 0.3;
        if (i < numCols - 1) velocities[i + 1] += spread * (heights[i] - heights[i + 1]) * 0.3;
      }

      // 2. Clear canvas
      ctx.clearRect(0, 0, width, CANVAS_H);

      // 3. Draw snow bodies (behind front rim of snowbank)
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        b.pop = Math.min(1, b.pop + 0.08);
        if (b.yOffset < 0 || b.vy < 0) {
          b.vy += 0.48;
          b.yOffset += b.vy;
          if (b.yOffset >= 0) {
            b.yOffset = 0;
            if (Math.abs(b.vy) > 1.8) {
              b.vy = -b.vy * 0.28;
              b.wobbleVel += (Math.random() - 0.5) * 0.06;
            } else {
              b.vy = 0;
            }
          }
        }
        // Damped wobble spring
        b.wobbleVel += -b.wobble * 0.14;
        b.wobbleVel *= 0.84;
        b.wobble += b.wobbleVel;

        drawSnowBody(b);
      }

      // 4. Draw full-width interactive snowbank foreground
      const grad = ctx.createLinearGradient(0, CANVAS_H - BASE_SNOW_H - 8, 0, CANVAS_H);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
      grad.addColorStop(0.55, 'rgba(226, 232, 240, 0.92)');
      grad.addColorStop(1, 'rgba(203, 213, 225, 0.85)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, CANVAS_H);
      for (let i = 0; i < numCols; i++) {
        const x = (i / (numCols - 1)) * width;
        const y = CANVAS_H - Math.max(4, BASE_SNOW_H + getRestOffset(x) + heights[i]);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, CANVAS_H);
      ctx.closePath();
      ctx.fill();

      // 5. Draw currently lifted snowball following user's finger/cursor
      if (liftedBall) {
        drawSnowball(liftedBall.x, liftedBall.y, liftedBall.r);
      }

      // 6. Update & draw snow puff / scatter particles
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
  }, []);

  if (!CHRISTMAS_THEME_ENABLED) return null;

  return (
    <>
      {/* Full-height visual canvas (never blocks clicks above the snowbank) */}
      <canvas
        ref={canvasRef}
        className="fixed bottom-[calc(4rem+env(safe-area-inset-bottom,0px))] lg:bottom-0 left-0 right-0 z-40 pointer-events-none select-none"
        aria-hidden="true"
      />
      {/* Thin interactive hit-strip hugging only the snowbank itself */}
      <div
        ref={hitStripRef}
        className="fixed bottom-[calc(4rem+env(safe-area-inset-bottom,0px))] lg:bottom-0 left-0 right-0 h-8 z-50 cursor-grab active:cursor-grabbing select-none"
        style={{ touchAction: 'none' }}
        aria-label="Interactive snowbank — glide to push snow, or hold and lift up to roll a snowball and build a snowman"
      />
    </>
  );
}
