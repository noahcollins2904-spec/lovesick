
/* =====================================
   LOVESICK — PARTICLES NETWORK
===================================== */

(() => {
  const canvas = document.getElementById("particulas");

  if (!canvas) return;

  const ctx = canvas.getContext("2d");

  let width = 0;
  let height = 0;
  let particles = [];
  let animationId;

  const mouse = {
    x: null,
    y: null,
    radius: 130
  };

  const settings = {
    density: 11500,
    maxDistance: 145,
    speed: 0.32,
    particleSize: 1.5
  };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    width = window.innerWidth;
    height = window.innerHeight;

    canvas.width = width * dpr;
    canvas.height = height * dpr;

    canvas.style.width = width + "px";
    canvas.style.height = height + "px";

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    createParticles();
  }

  function createParticles() {
    particles = [];

    const amount = Math.min(
      180,
      Math.max(35, Math.floor(width * height / settings.density))
    );

    for (let i = 0; i < amount; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * settings.speed,
        vy: (Math.random() - 0.5) * settings.speed,
        size: Math.random() * 1.4 + 0.5,
        opacity: Math.random() * 0.5 + 0.25
      });
    }
  }

  function drawParticles() {
    ctx.clearRect(0, 0, width, height);

    particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;

      if (p.x < 0 || p.x > width) p.vx *= -1;
      if (p.y < 0 || p.y > height) p.vy *= -1;

      if (mouse.x !== null && mouse.y !== null) {
        const dx = p.x - mouse.x;
        const dy = p.y - mouse.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < mouse.radius) {
          p.x += dx / distance * 0.35;
          p.y += dy / distance * 0.35;
        }
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);

      ctx.fillStyle = `rgba(255,255,255,${p.opacity})`;
      ctx.fill();
    });

    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const a = particles[i];
        const b = particles[j];

        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < settings.maxDistance) {
          const opacity = (1 - distance / settings.maxDistance) * 0.25;

          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = `rgba(220,220,220,${opacity})`;
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }
      }
    }

    animationId = requestAnimationFrame(drawParticles);
  }

  window.addEventListener("mousemove", (event) => {
    mouse.x = event.clientX;
    mouse.y = event.clientY;
  });

  window.addEventListener("touchmove", (event) => {
    if (event.touches.length) {
      mouse.x = event.touches[0].clientX;
      mouse.y = event.touches[0].clientY;
    }
  }, { passive: true });

  window.addEventListener("mouseout", (event) => {
    if (!event.relatedTarget) {
      mouse.x = null;
      mouse.y = null;
    }
  });

  window.addEventListener("touchend", () => {
    mouse.x = null;
    mouse.y = null;
  });

  window.addEventListener("resize", resize);

  resize();
  drawParticles();

  window.addEventListener("beforeunload", () => {
    cancelAnimationFrame(animationId);
  });
})();
