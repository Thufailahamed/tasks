'use client';

import { useEffect, useRef } from 'react';

export default function InteractiveBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    let mouseX = -1000;
    let mouseY = -1000;
    let active = false;

    const spacing = 28;
    const pad = 32;
    const maxDist = 140;
    const maxRepel = 14;

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const handleMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      active = true;
      document.documentElement.style.setProperty('--mouse-x', `${mouseX}px`);
      document.documentElement.style.setProperty('--mouse-y', `${mouseY}px`);
    };

    const handleMouseLeave = () => {
      active = false;
      mouseX = -1000;
      mouseY = -1000;
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      // Soft cursor glow on white
      if (active) {
        const glow = ctx.createRadialGradient(mouseX, mouseY, 0, mouseX, mouseY, 220);
        glow.addColorStop(0, 'rgba(33, 108, 55, 0.07)');
        glow.addColorStop(0.45, 'rgba(33, 108, 55, 0.03)');
        glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);
      }

      const cols = Math.ceil((width + pad * 2) / spacing);
      const rows = Math.ceil((height + pad * 2) / spacing);

      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          const originalX = c * spacing - pad;
          const originalY = r * spacing - pad;

          let drawX = originalX;
          let drawY = originalY;
          let size = 1.35;
          let color = 'rgba(28, 25, 23, 0.14)';

          if (active) {
            const dx = originalX - mouseX;
            const dy = originalY - mouseY;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < maxDist) {
              const force = (maxDist - dist) / maxDist;
              const repelDist = force * maxRepel;
              const angle = Math.atan2(dy, dx);
              drawX += Math.cos(angle) * repelDist;
              drawY += Math.sin(angle) * repelDist;
              size = 1.35 + force * 2.2;
              const alpha = 0.14 + force * 0.55;
              const green = Math.round(28 + (33 - 28) * force);
              const g = Math.round(25 + (108 - 25) * force);
              const b = Math.round(23 + (55 - 23) * force);
              color = `rgba(${green}, ${g}, ${b}, ${alpha})`;
            }
          }

          ctx.beginPath();
          ctx.arc(drawX, drawY, size, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
        }
      }

      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        pointerEvents: 'none',
        zIndex: 0,
        display: 'block',
        background: '#ffffff',
      }}
    />
  );
}
