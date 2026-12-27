// =============================================================
// PARTICLE TRAIL - Mouse/touch sparkle trail effect
// Attaches to any container and spawns particles on mouse move
// =============================================================

import { useEffect, useRef, useCallback } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface ParticleTrailProps {
  className?: string;
  colors?: string[];
  particleSize?: number;
  lifetime?: number;
  spread?: number;
  enabled?: boolean;
  onHoverOnly?: boolean;
}

const DEFAULT_COLORS = ['#00d4ff', '#7b2ff7', '#a855f7', '#fbbf24'];

export default function ParticleTrail({
  className = '',
  colors = DEFAULT_COLORS,
  particleSize = 3,
  lifetime = 40,
  spread = 2,
  enabled = true,
  onHoverOnly = true,
}: ParticleTrailProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const animRef = useRef<number>(0);
  const isHovering = useRef(false);
  const lastPos = useRef({ x: 0, y: 0 });

  const spawnParticle = useCallback(
    (x: number, y: number) => {
      if (!enabled) return;
      if (onHoverOnly && !isHovering.current) return;

      // Throttle: only spawn if moved enough
      const dx = x - lastPos.current.x;
      const dy = y - lastPos.current.y;
      if (Math.abs(dx) < 3 && Math.abs(dy) < 3) return;
      lastPos.current = { x, y };

      const count = 1 + Math.floor(Math.random() * 2);
      for (let i = 0; i < count; i++) {
        particlesRef.current.push({
          x: x + (Math.random() - 0.5) * 10,
          y: y + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * spread,
          vy: (Math.random() - 0.5) * spread - 1,
          life: lifetime * (0.5 + Math.random() * 0.5),
          maxLife: lifetime,
          size: particleSize * (0.5 + Math.random() * 0.5),
          color: colors[Math.floor(Math.random() * colors.length)],
        });
      }
      // Cap particles
      if (particlesRef.current.length > 150) {
        particlesRef.current = particlesRef.current.slice(-100);
      }
    },
    [colors, enabled, lifetime, onHoverOnly, particleSize, spread]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (parent) {
        canvas.width = parent.clientWidth;
        canvas.height = parent.clientHeight;
      }
    };
    resize();
    window.addEventListener('resize', resize);

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      particlesRef.current = particlesRef.current.filter((p) => {
        p.life--;
        if (p.life <= 0) return false;

        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.02; // slight gravity
        p.vx *= 0.98;

        const alpha = Math.min(1, p.life / (p.maxLife * 0.3));
 const scale = 0.3 + (p.life / p.maxLife) * 0.7;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, (p.size * scale) / 2, 0, Math.PI * 2);
        ctx.fill();

        return true;
      });

      ctx.globalAlpha = 1;
      animRef.current = requestAnimationFrame(animate);
    };

    animRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', resize);
    };
  }, []);

  // A camada de captura não pode tapar menus nem botões. O rasto segue o
  // ponteiro na janela e só desenha quando ele está sobre o canvas.
  useEffect(() => {
    if (!enabled) return;
    const localPoint = (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const inside = clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
      isHovering.current = inside;
      if (!inside) return null;
      return { x: clientX - rect.left, y: clientY - rect.top };
    };
    const onMouseMove = (e: MouseEvent) => {
      const point = localPoint(e.clientX, e.clientY);
      if (point) spawnParticle(point.x, point.y);
    };
    const onTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (!touch) return;
      const point = localPoint(touch.clientX, touch.clientY);
      if (point) spawnParticle(point.x, point.y);
    };
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, [enabled, spawnParticle]);

  return (
    <canvas
      ref={canvasRef}
      className={`absolute inset-0 pointer-events-none ${className}`}
      aria-hidden="true"
    />
  );
}