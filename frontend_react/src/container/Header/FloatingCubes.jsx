import React, { useEffect, useRef } from 'react';

/* Floating wireframe cubes for the header background.
   - Style matches the backgroundcubesIMG3 artwork: isometric wireframe
     cubes (hexagon outline + Y-junction) with thick pale blue-to-pink
     gradient edges and hollow faces.
   - Real lightweight physics: cubes drift and rotate freely, bounce off
     the header edges, collide elastically with each other, and take
     momentum from the mouse pointer (a swipe knocks a cube in the
     direction the mouse is moving).
   - Purely decorative: aria-hidden, pointer-events none, behind content.
   - No React re-renders: one rAF loop writes transforms directly to DOM.
   - Random start layout on every load/reload. Randomisation happens
     only inside useEffect (positions are written straight to the DOM,
     never rendered by React), so prerendered HTML and hydration are
     unaffected — the prerendered markup carries no cube positions.
   - prefers-reduced-motion: static. Small screens: fewer cubes.
     Touch: a finger drag/swipe through the header feeds the same
     pointer collider as the mouse, so cubes bounce off fingers too.
     Touch listeners are passive and never preventDefault, so page
     scrolling and taps are completely unaffected. Pauses when the
     header is off-screen / tab hidden. */

const CUBE_COUNT = 8;
const MOBILE_COUNT = 5;
const MOUSE_RADIUS = 50; // effective radius of the pointer as a collider
const RESTITUTION = 0.55; // gentle zero-g bounce, energy is lost on impact
const AIR_DRAG = 0.999; // per-frame velocity retention at cruise speed
const MAX_SPEED = 3.0; // px/frame hard cap — bounce is lively, then damping settles it
const CRUISE_SPEED = 0.5; // above this, strong damping eases cubes back to a drift
const MAX_SPIN = 0.25; // deg/frame cap, slow tumble only
const MIN_SPEED = 0.05; // px/frame, cubes never fully settle

// Isometric wireframe cube in a 100x100 viewBox: outer hexagon plus the
// three inner edges meeting at the centre, like the background artwork.
const CubeSvg = ({ index }) => (
  <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true" focusable="false">
    <defs>
      {/* gradientUnits=userSpaceOnUse is essential: with the default
          objectBoundingBox, the perfectly vertical inner edge has a
          zero-width bounding box and browsers may not paint its stroke
          at all — that was the missing line. */}
      <linearGradient id={`bv-cube-grad-${index}`} gradientUnits="userSpaceOnUse" x1="0" y1="100" x2="100" y2="0">
        <stop offset="0%" stopColor="#328ef4" />
        <stop offset="100%" stopColor="#da1c5b" />
      </linearGradient>
    </defs>
    {/* Opacity on the whole group, not per-stroke: the group is
        composited as one layer, so overlapping strokes at corners
        cannot darken into dots. Hexagon is one closed path and the
        inner Y is one path, so joins are smooth. */}
    <g
      fill="none"
      stroke={`url(#bv-cube-grad-${index})`}
      strokeWidth="9"
      strokeLinejoin="round"
      strokeLinecap="round"
      opacity="0.45"
    >
      <path d="M50 7 L87 28 L87 72 L50 93 L13 72 L13 28 Z" />
      <path d="M50 7 L50 50 L13 72 M50 50 L87 72" />
    </g>
  </svg>
);

const FloatingCubes = () => {
  const layerRef = useRef(null);
  const cubeRefs = useRef([]);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return undefined;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const coarse = window.matchMedia('(pointer: coarse)').matches;

    let width = layer.clientWidth;
    let height = layer.clientHeight;
    const count = width < 768 ? MOBILE_COUNT : CUBE_COUNT;

    const cubes = Array.from({ length: CUBE_COUNT }, (_, i) => {
      const SIZES = [320, 260, 150, 110, 80, 60, 45, 640]; // one small cube doubled to 2x the largest (640); index 7 is desktop-only, so mobile is unchanged
      const scale = width < 768 ? 0.55 : 1;
      const size = Math.round(SIZES[i % SIZES.length] * scale);
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.05 + Math.random() * 0.13; // slow zero-g drift, same ambient range as before
      const spin = (Math.random() - 0.5) * 0.16; // deg/frame, slow tumble
      return {
        size,
        radius: size * 0.44,
        mass: size * size,
        x: 0, y: 0,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        rotation: Math.random() * 360,
        spin,
        baseSpin: spin,
        visible: i < count,
        mouseCooldown: 0,
      };
    });

    // Random start positions on every load/reload, inside the existing
    // bounds (header padding included — bounds unchanged). Largest cubes
    // are placed first; each cube tries up to 80 random spots and takes
    // the first with no heavy overlap, or the best-spaced candidate if
    // the header is too crowded for a clean fit (the 640px cube makes
    // some overlap unavoidable on smaller desktop widths).
    const initPositions = () => {
      const placed = [];
      const order = cubes
        .map((c, i) => i)
        .filter((i) => cubes[i].visible)
        .sort((a, b) => cubes[b].radius - cubes[a].radius);
      order.forEach((i) => {
        const c = cubes[i];
        const minX = Math.min(c.radius, width / 2);
        const maxX = Math.max(minX, width - c.radius);
        const minY = Math.min(c.radius, height / 2);
        const maxY = Math.max(minY, height - c.radius);
        let best = null;
        let bestScore = -Infinity;
        for (let attempt = 0; attempt < 80; attempt += 1) {
          const x = minX + Math.random() * (maxX - minX);
          const y = minY + Math.random() * (maxY - minY);
          // Clearance ratio vs each placed cube: >= 1 means no overlap
          // of the collision circles, lower means heavier overlap.
          let score = Infinity;
          placed.forEach((o) => {
            const ratio = Math.hypot(x - o.x, y - o.y) / (c.radius + o.radius);
            if (ratio < score) score = ratio;
          });
          if (score > bestScore) { bestScore = score; best = { x, y }; }
          if (score >= 1) break;
        }
        c.x = best.x;
        c.y = best.y;
        placed.push(c);
      });
    };
    initPositions();

    const render = () => {
      cubes.forEach((c, i) => {
        const el = cubeRefs.current[i];
        if (!el) return;
        el.style.display = c.visible ? 'block' : 'none';
        if (!c.visible) return;
        el.style.width = `${c.size}px`;
        el.style.height = `${c.size}px`;
        el.style.opacity = '0.85';
        el.style.transform = `translate3d(${c.x - c.size / 2}px, ${c.y - c.size / 2}px, 0) rotate(${c.rotation}deg)`;
      });
    };

    if (reduced) {
      render();
      return undefined;
    }

    const mouse = { x: -9999, y: -9999, px: -9999, py: -9999, vx: 0, vy: 0, active: false };
    const onMouseMove = (e) => {
      const rect = layer.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.active = mouse.x >= -MOUSE_RADIUS && mouse.x <= rect.width + MOUSE_RADIUS
        && mouse.y >= -MOUSE_RADIUS && mouse.y <= rect.height + MOUSE_RADIUS;
    };
    const onMouseLeave = () => { mouse.active = false; mouse.x = -9999; mouse.y = -9999; };

    // Touch feeds the exact same pointer state/collider as the mouse:
    // a finger passing over a cube knocks it in the swipe direction,
    // with velocity derived per-frame in tick() from px/py as usual.
    // Listeners are passive and never call preventDefault, so the page
    // scrolls and taps register exactly as if the cubes weren't there.
    // Coordinates are taken relative to the layer on every event, so
    // as the page scrolls under a held finger the pointer correctly
    // travels through the header and brushes cubes aside.
    let touchId = null;
    const setPointerFromTouch = (touch, resetVelocity) => {
      const rect = layer.getBoundingClientRect();
      mouse.x = touch.clientX - rect.left;
      mouse.y = touch.clientY - rect.top;
      if (resetVelocity) { mouse.px = mouse.x; mouse.py = mouse.y; mouse.vx = 0; mouse.vy = 0; }
      mouse.active = mouse.x >= -MOUSE_RADIUS && mouse.x <= rect.width + MOUSE_RADIUS
        && mouse.y >= -MOUSE_RADIUS && mouse.y <= rect.height + MOUSE_RADIUS;
    };
    const onTouchStart = (e) => {
      if (touchId !== null) return; // already tracking a finger; ignore extras
      const touch = e.changedTouches[0];
      touchId = touch.identifier;
      setPointerFromTouch(touch, true);
    };
    const onTouchMove = (e) => {
      if (touchId === null) return;
      const touch = Array.from(e.changedTouches).find((t) => t.identifier === touchId);
      if (touch) setPointerFromTouch(touch, false);
    };
    const onTouchEnd = (e) => {
      const ended = Array.from(e.changedTouches).some((t) => t.identifier === touchId);
      if (!ended) return;
      touchId = null;
      if (e.touches.length > 0) {
        // Another finger is still down: adopt it without a velocity spike.
        touchId = e.touches[0].identifier;
        setPointerFromTouch(e.touches[0], true);
      } else {
        mouse.active = false; mouse.x = -9999; mouse.y = -9999;
        mouse.px = -9999; mouse.py = -9999; mouse.vx = 0; mouse.vy = 0;
      }
    };
    const onResize = () => {
      width = layer.clientWidth;
      height = layer.clientHeight;
      cubes.forEach((c) => {
        c.x = Math.min(Math.max(c.x, c.radius), Math.max(c.radius, width - c.radius));
        c.y = Math.min(Math.max(c.y, c.radius), Math.max(c.radius, height - c.radius));
      });
    };

    if (!coarse) {
      window.addEventListener('mousemove', onMouseMove, { passive: true });
      document.addEventListener('mouseleave', onMouseLeave);
    }
    // Touch works on coarse-pointer devices (and touch laptops alike).
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });
    window.addEventListener('resize', onResize);

    const collidePair = (a, b) => {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const minDist = a.radius + b.radius;
      const distSq = dx * dx + dy * dy;
      if (distSq >= minDist * minDist || distSq === 0) return;
      const dist = Math.sqrt(distSq);
      const nx = dx / dist;
      const ny = dy / dist;
      // Separate overlapping cubes, weighted by inverse mass
      const overlap = minDist - dist;
      const totalInv = 1 / a.mass + 1 / b.mass;
      a.x -= nx * overlap * ((1 / a.mass) / totalInv);
      a.y -= ny * overlap * ((1 / a.mass) / totalInv);
      b.x += nx * overlap * ((1 / b.mass) / totalInv);
      b.y += ny * overlap * ((1 / b.mass) / totalInv);
      // Elastic impulse along the collision normal
      const rvx = b.vx - a.vx;
      const rvy = b.vy - a.vy;
      const velAlongNormal = rvx * nx + rvy * ny;
      if (velAlongNormal < 0) {
        const impulse = (-(1 + RESTITUTION) * velAlongNormal) / totalInv;
        a.vx -= (impulse / a.mass) * nx;
        a.vy -= (impulse / a.mass) * ny;
        b.vx += (impulse / b.mass) * nx;
        b.vy += (impulse / b.mass) * ny;
        // A little spin from the impact
        a.spin += velAlongNormal * 0.02;
        b.spin -= velAlongNormal * 0.02;
      }
    };

    const collideMouse = (c) => {
      if (c.mouseCooldown > 0) c.mouseCooldown -= 1;
      const dx = c.x - mouse.x;
      const dy = c.y - mouse.y;
      const minDist = c.radius + MOUSE_RADIUS;
      const dist = Math.hypot(dx, dy);
      if (dist >= minDist) return;

      // Normal pointing from pointer to cube centre. If the pointer is
      // (nearly) exactly on the centre, pick a stable escape direction
      // opposite the mouse movement, else from the cube's own drift —
      // never a zero vector, which would trap the cube on the cursor.
      let nx; let ny;
      if (dist > 1) {
        nx = dx / dist; ny = dy / dist;
      } else if (Math.hypot(mouse.vx, mouse.vy) > 0.1) {
        const ms = Math.hypot(mouse.vx, mouse.vy);
        nx = mouse.vx / ms; ny = mouse.vy / ms; // escape ahead of the swipe
      } else if (Math.hypot(c.vx, c.vy) > 0.01) {
        const cs = Math.hypot(c.vx, c.vy);
        nx = c.vx / cs; ny = c.vy / cs;
      } else {
        nx = 1; ny = 0;
      }

      // Positional separation: place the cube clear of the pointer,
      // with a small buffer so it does not re-collide next frame.
      const clearDist = minDist + 6;
      let px = mouse.x + nx * clearDist;
      let py = mouse.y + ny * clearDist;
      // If that lands outside the header (pointer near an edge), search
      // candidate positions around the pointer and take the in-bounds
      // one closest to the escape direction — so the cube slides clear
      // along the edge instead of being clamped back onto the cursor.
      const inBounds = (x, y) => x >= c.radius && x <= width - c.radius
        && y >= c.radius && y <= height - c.radius;
      if (!inBounds(px, py)) {
        let best = null;
        for (let k = 0; k < 24; k += 1) {
          const a = Math.atan2(ny, nx) + (k % 2 === 0 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 12);
          const cx = mouse.x + Math.cos(a) * clearDist;
          const cy = mouse.y + Math.sin(a) * clearDist;
          if (inBounds(cx, cy)) { best = { x: cx, y: cy, nx: Math.cos(a), ny: Math.sin(a) }; break; }
        }
        if (best) { px = best.x; py = best.y; nx = best.nx; ny = best.ny; }
        px = Math.min(Math.max(px, c.radius), Math.max(c.radius, width - c.radius));
        py = Math.min(Math.max(py, c.radius), Math.max(c.radius, height - c.radius));
      }
      c.x = px;
      c.y = py;

      // Impulse only once per contact (cooldown), so resting the cursor
      // against a cube cannot keep pumping velocity into it. Separation
      // above still runs every frame during cooldown, so it cannot stick.
      if (c.mouseCooldown > 0) return;
      c.mouseCooldown = 30; // ~0.5s: no re-impulse while it bounces clear

      // Bounce: reflect the cube's velocity relative to the moving
      // cursor along the contact normal (restitution 0.9), inherit a
      // share of cursor momentum, and guarantee a clearly visible
      // outward speed so it springs away instead of clinging.
      const rvx = c.vx - mouse.vx;
      const rvy = c.vy - mouse.vy;
      const vn = rvx * nx + rvy * ny;
      if (vn < 0) {
        c.vx -= 1.9 * vn * nx;
        c.vy -= 1.9 * vn * ny;
      }
      const tx = -ny; const ty = nx;
      const mouseSpeed = Math.hypot(mouse.vx, mouse.vy);
      const mouseTangential = mouse.vx * tx + mouse.vy * ty;
      c.vx += tx * mouseTangential * 0.25;
      c.vy += ty * mouseTangential * 0.25;
      const outwardNow = c.vx * nx + c.vy * ny;
      const minOutward = 1.5 + Math.min(1.1, mouseSpeed * 0.12);
      if (outwardNow < minOutward) {
        c.vx += nx * (minOutward - outwardNow);
        c.vy += ny * (minOutward - outwardNow);
      }
      c.spin += Math.max(-0.18, Math.min(0.18, mouseTangential * 0.03));
    };

    let raf = null;
    let last = performance.now();
    let inView = true;
    const tick = (t) => {
      raf = null;
      if (!inView || document.hidden) return;
      const dt = Math.min(32, t - last) / 16.7; // in 60fps frame units
      last = t;

      // Mouse velocity this frame (px/frame), smoothed
      if (mouse.active && mouse.px > -9000) {
        mouse.vx = mouse.vx * 0.5 + ((mouse.x - mouse.px) / Math.max(dt, 0.01)) * 0.5;
        mouse.vy = mouse.vy * 0.5 + ((mouse.y - mouse.py) / Math.max(dt, 0.01)) * 0.5;
      } else {
        mouse.vx *= 0.8;
        mouse.vy *= 0.8;
      }
      mouse.px = mouse.x;
      mouse.py = mouse.y;

      const active = cubes.filter((c) => c.visible);
      active.forEach((c) => {
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.rotation += c.spin * dt;
        // Spin relaxes back toward its gentle ambient rate
        c.spin += (c.baseSpin - c.spin) * 0.01 * dt;
        // Gentle drag, but never let a cube fully settle
        const speedBefore = Math.hypot(c.vx, c.vy);
        // Strong damping above cruise speed: any knock eases back to a
        // slow drift within a second or two, zero-g style.
        const drag = speedBefore > CRUISE_SPEED ? 0.992 : AIR_DRAG;
        c.vx *= drag;
        c.vy *= drag;
        let speed = Math.hypot(c.vx, c.vy);
        if (speed > MAX_SPEED) {
          c.vx *= MAX_SPEED / speed;
          c.vy *= MAX_SPEED / speed;
          speed = MAX_SPEED;
        }
        c.spin = Math.max(-MAX_SPIN, Math.min(MAX_SPIN, c.spin));
        if (speed > 0 && speed < MIN_SPEED) {
          c.vx *= MIN_SPEED / speed;
          c.vy *= MIN_SPEED / speed;
        }
        // Bounce off header edges
        if (c.x < c.radius) { c.x = c.radius; c.vx = Math.abs(c.vx) * RESTITUTION; c.spin += c.vy * 0.02; }
        if (c.x > width - c.radius) { c.x = width - c.radius; c.vx = -Math.abs(c.vx) * RESTITUTION; c.spin -= c.vy * 0.02; }
        if (c.y < c.radius) { c.y = c.radius; c.vy = Math.abs(c.vy) * RESTITUTION; c.spin -= c.vx * 0.02; }
        if (c.y > height - c.radius) { c.y = height - c.radius; c.vy = -Math.abs(c.vy) * RESTITUTION; c.spin += c.vx * 0.02; }
      });

      // Cube-cube collisions
      for (let i = 0; i < active.length; i += 1) {
        for (let j = i + 1; j < active.length; j += 1) {
          collidePair(active[i], active[j]);
        }
      }
      // Pointer (mouse or finger) collisions last so it always wins
      if (mouse.active) active.forEach(collideMouse);

      render();
      raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (raf === null && inView && !document.hidden) {
        last = performance.now();
        mouse.px = mouse.x;
        mouse.py = mouse.y;
        raf = requestAnimationFrame(tick);
      }
    };
    const stop = () => {
      if (raf !== null) cancelAnimationFrame(raf);
      raf = null;
    };
    const observer = 'IntersectionObserver' in window
      ? new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        if (inView) start(); else stop();
      }, { threshold: 0 })
      : null;
    if (observer) observer.observe(layer);
    const onVisibility = () => { if (document.hidden) stop(); else start(); };
    document.addEventListener('visibilitychange', onVisibility);
    render();
    start();

    return () => {
      stop();
      if (observer) observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseleave', onMouseLeave);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <div className="app__header-cubes" ref={layerRef} aria-hidden="true">
      {Array.from({ length: CUBE_COUNT }, (_, i) => (
        <div
          key={`cube-${i}`}
          ref={(el) => { cubeRefs.current[i] = el; }}
          className="floating-cube"
        >
          <CubeSvg index={i} />
        </div>
      ))}
    </div>
  );
};

export default FloatingCubes;
