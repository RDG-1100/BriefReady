import { useEffect, useRef } from "react";

const COLORS = [
  "rgba(167, 139, 250, 0.42)",
  "rgba(109, 76, 255, 0.36)",
  "rgba(245, 245, 250, 0.28)",
];

export default function ParticleBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return undefined;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
    let width = 0;
    let height = 0;
    let frameId = 0;
    let particles = [];
    let pointer = null;

    function resize() {
      const previousWidth = width;
      const previousHeight = height;
      width = window.innerWidth;
      height = window.innerHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);

      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);

      const targetCount = coarsePointer
        ? 40
        : Math.min(100, Math.max(60, Math.round((width * height) / 14000)));
      if (particles.length === targetCount && previousWidth && previousHeight) {
        particles = particles.map((particle) => ({
          ...particle,
          x: (particle.x / previousWidth) * width,
          y: (particle.y / previousHeight) * height,
        }));
      } else {
        particles = Array.from({ length: targetCount }, () => ({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * (coarsePointer ? 0.025 : 0.11),
          vy: (Math.random() - 0.5) * (coarsePointer ? 0.025 : 0.11),
          radius: 0.8 + Math.random() * 0.75,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
        }));
      }
    }

    function draw() {
      context.clearRect(0, 0, width, height);

      if (!reducedMotion.matches) {
        particles.forEach((particle) => {
          if (pointer && !coarsePointer) {
            const dx = particle.x - pointer.x;
            const dy = particle.y - pointer.y;
            const distance = Math.hypot(dx, dy);
            if (distance > 0 && distance < 105) {
              const force = ((105 - distance) / 105) * 0.018;
              particle.vx += (dx / distance) * force;
              particle.vy += (dy / distance) * force;
            }
          }

          particle.vx *= 0.995;
          particle.vy *= 0.995;
          particle.x += particle.vx;
          particle.y += particle.vy;

          if (particle.x < -4) particle.x = width + 4;
          if (particle.x > width + 4) particle.x = -4;
          if (particle.y < -4) particle.y = height + 4;
          if (particle.y > height + 4) particle.y = -4;
        });
      }

      let connections = 0;
      for (let index = 0; index < particles.length && connections < 36; index += 1) {
        const particle = particles[index];
        for (let nextIndex = index + 1; nextIndex < particles.length && connections < 36; nextIndex += 1) {
          const other = particles[nextIndex];
          const distance = Math.hypot(particle.x - other.x, particle.y - other.y);
          if (distance >= 126) continue;

          const opacity = (1 - distance / 126) * 0.085;
          context.beginPath();
          context.moveTo(particle.x, particle.y);
          context.lineTo(other.x, other.y);
          context.strokeStyle = `rgba(167, 139, 250, ${opacity})`;
          context.lineWidth = 0.7;
          context.stroke();
          connections += 1;
        }
      }

      particles.forEach((particle) => {
        context.beginPath();
        context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
        context.fillStyle = particle.color;
        context.fill();
      });

      if (pointer && !coarsePointer && !reducedMotion.matches) {
        const glow = context.createRadialGradient(
          pointer.x,
          pointer.y,
          0,
          pointer.x,
          pointer.y,
          150,
        );
        glow.addColorStop(0, "rgba(109, 76, 255, 0.045)");
        glow.addColorStop(1, "rgba(109, 76, 255, 0)");
        context.fillStyle = glow;
        context.fillRect(pointer.x - 150, pointer.y - 150, 300, 300);
      }

      if (!reducedMotion.matches) frameId = window.requestAnimationFrame(draw);
    }

    function updatePointer(event) {
      pointer = { x: event.clientX, y: event.clientY };
    }

    function clearPointer() {
      pointer = null;
    }

    function updateMotionPreference() {
      window.cancelAnimationFrame(frameId);
      draw();
    }

    resize();
    draw();
    window.addEventListener("resize", resize, { passive: true });
    if (!coarsePointer) {
      window.addEventListener("mousemove", updatePointer, { passive: true });
      window.addEventListener("mouseleave", clearPointer);
    }
    reducedMotion.addEventListener("change", updateMotionPreference);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", updatePointer);
      window.removeEventListener("mouseleave", clearPointer);
      reducedMotion.removeEventListener("change", updateMotionPreference);
    };
  }, []);

  return <canvas className="particle-background" ref={canvasRef} aria-hidden="true" />;
}
