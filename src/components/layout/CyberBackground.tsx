import React, { useEffect, useRef } from 'react';
import { useAcademy } from '../../context/AcademyContext';

export const CyberBackground: React.FC = () => {
  const { reducedMotion } = useAcademy();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);

    const onResize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    // Lightweight 36 energon particles (low CPU/GPU footprint)
    const particles = Array.from({ length: 36 }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -0.15 - Math.random() * 0.35,
      r: 1.2 + Math.random() * 2.2,
      color: i % 5 === 0 ? 'rgba(255, 184, 0, 0.45)' : 'rgba(0, 240, 255, 0.42)'
    }));

    let angle = 0;
    let rafId = 0;
    let lastTs = 0;

    const draw = (ts: number) => {
      rafId = requestAnimationFrame(draw);
      if (document.hidden) return;
      // Throttle background to ~30fps so Three.js WebGL gets priority
      if (ts - lastTs < 32) return;
      lastTs = ts;

      ctx.clearRect(0, 0, w, h);

      // Subtle rotating Cybertronian HUD ring in top-right corner
      angle += 0.003;
      ctx.save();
      ctx.translate(w - 110, 120);
      ctx.rotate(angle);
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.08)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([18, 12]);
      ctx.beginPath();
      ctx.arc(0, 0, 130, 0, Math.PI * 2);
      ctx.stroke();

      ctx.rotate(-angle * 2.2);
      ctx.strokeStyle = 'rgba(255, 184, 0, 0.07)';
      ctx.setLineDash([8, 14]);
      ctx.beginPath();
      ctx.arc(0, 0, 92, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Floating Energon Motes
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) {
          p.y = h + 10;
          p.x = Math.random() * w;
        }
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [reducedMotion]);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="absolute inset-0 cyber-grid-overlay opacity-70" />
      <div
        className="absolute -top-40 -left-40 h-96 w-96 rounded-full blur-3xl opacity-15"
        style={{ background: 'radial-gradient(circle, #00F0FF 0%, transparent 70%)' }}
      />
      <div
        className="absolute bottom-0 right-0 h-96 w-96 rounded-full blur-3xl opacity-10"
        style={{ background: 'radial-gradient(circle, #FFB800 0%, transparent 70%)' }}
      />
      {!reducedMotion && <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />}
    </div>
  );
};
