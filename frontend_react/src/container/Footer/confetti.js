// Hand-rolled brand confetti. No dependency; this module is only
// loaded via dynamic import after a successful form submit, so it
// adds nothing to the initial bundle.
const COLOURS = ['#328ef4', '#da1c5b', '#ffffff', '#c0c8d4', '#5aa9f7'];

export default function fireConfetti() {
  if (typeof window === 'undefined') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText =
    'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999';
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const resize = () => {
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
  };
  resize();

  const COUNT = 140;
  const particles = Array.from({ length: COUNT }, () => {
    // Two bursts, left and right of centre, angled upwards.
    const fromLeft = Math.random() < 0.5;
    const angle = (fromLeft ? -60 : -120) + (Math.random() * 50 - 25);
    const speed = 9 + Math.random() * 7;
    const rad = (angle * Math.PI) / 180;
    return {
      x: window.innerWidth * (fromLeft ? 0.3 : 0.7),
      y: window.innerHeight * 0.75,
      vx: Math.cos(rad) * speed,
      vy: Math.sin(rad) * speed,
      size: 5 + Math.random() * 7,
      colour: COLOURS[Math.floor(Math.random() * COLOURS.length)],
      rotation: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.3,
      circle: Math.random() < 0.3,
      opacity: 1,
    };
  });

  const start = performance.now();
  const DURATION = 2600;

  const frame = (now) => {
    const elapsed = now - start;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.scale(dpr, dpr);

    particles.forEach((p) => {
      p.vy += 0.28; // gravity
      p.vx *= 0.99; // drag
      p.vy *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.spin;
      if (elapsed > DURATION - 700) p.opacity = Math.max(0, (DURATION - elapsed) / 700);

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.globalAlpha = p.opacity;
      ctx.fillStyle = p.colour;
      if (p.circle) {
        ctx.beginPath();
        ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Flutter: squash height as it spins.
        const squash = Math.abs(Math.sin(p.rotation * 2)) * 0.7 + 0.3;
        ctx.fillRect(-p.size / 2, (-p.size / 2) * squash, p.size, p.size * squash);
      }
      ctx.restore();
    });

    ctx.restore();
    if (elapsed < DURATION) {
      requestAnimationFrame(frame);
    } else {
      canvas.remove();
    }
  };

  requestAnimationFrame(frame);
}
