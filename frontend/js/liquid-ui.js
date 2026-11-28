/**
 * CareerBoost Liquid Glass & Interactive Neural Graphics Engine
 * Renders ambient liquid aurora orbs, an interactive 60fps particle/constellation
 * canvas, and cursor-reactive specular glass highlights on all cards.
 */
(() => {
  const initLiquidStage = () => {
    if (document.querySelector('.liquid-bg-stage')) return;

    const stage = document.createElement('div');
    stage.className = 'liquid-bg-stage';
    stage.setAttribute('aria-hidden', 'true');
    stage.innerHTML = `
      <div class="liquid-orb liquid-orb-1"></div>
      <div class="liquid-orb liquid-orb-2"></div>
      <div class="liquid-orb liquid-orb-3"></div>
      <canvas class="liquid-canvas" id="liquidConstellation"></canvas>
    `;
    document.body.prepend(stage);

    const canvas = document.getElementById('liquidConstellation');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const pointer = { x: width * 0.5, y: height * 0.35, active: false };
    const palette = [
      'rgba(127, 245, 212, 0.65)',
      'rgba(140, 224, 255, 0.65)',
      'rgba(203, 184, 255, 0.6)',
      'rgba(255, 201, 163, 0.5)'
    ];

    const count = Math.min(48, Math.max(22, Math.floor((width * height) / 34000)));
    const nodes = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.42,
      vy: (Math.random() - 0.5) * 0.42,
      r: 1.4 + Math.random() * 2.2,
      color: palette[i % palette.length]
    }));

    const resize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', resize, { passive: true });

    window.addEventListener(
      'pointermove',
      (e) => {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.active = true;
      },
      { passive: true }
    );

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const renderFrame = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        if (!prefersReducedMotion) {
          a.x += a.vx;
          a.y += a.vy;
          if (a.x < 0 || a.x > width) a.vx *= -1;
          if (a.y < 0 || a.y > height) a.vy *= -1;
        }

        // Subtle attraction toward cursor for fluid liquid feel
        if (pointer.active && !prefersReducedMotion) {
          const dxp = pointer.x - a.x;
          const dyp = pointer.y - a.y;
          const distP = Math.hypot(dxp, dyp);
          if (distP > 12 && distP < 180) {
            a.x += dxp * 0.0022;
            a.y += dyp * 0.0022;
          }
        }

        // Draw connecting neural lines
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 145) {
            const alpha = (1 - dist / 145) * 0.22;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(140, 224, 255, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 0.85;
            ctx.stroke();
          }
        }

        // Draw luminous glass node
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fillStyle = a.color;
        ctx.fill();
      }

      if (!prefersReducedMotion) {
        requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();
  };

  // Track pointer position across glass cards for live specular reflection
  const initSpecularTracking = () => {
    const selector = '.card, .feat-card, .stat-card, .job-card, .rec-card, .auth-card, .cta-banner, .admin-stat-card';
    document.addEventListener(
      'pointermove',
      (e) => {
        const card = e.target.closest(selector);
        if (!card) return;
        const rect = card.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        card.style.setProperty('--mx', `${x.toFixed(1)}%`);
        card.style.setProperty('--my', `${y.toFixed(1)}%`);
      },
      { passive: true }
    );
  };

  document.addEventListener('DOMContentLoaded', () => {
    initLiquidStage();
    initSpecularTracking();
  });
})();
