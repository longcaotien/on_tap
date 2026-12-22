import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';

const XMAS_STORAGE_KEY = 'ontap-hub-xmas-v1';

function readInitialXmas() {
  try {
    const saved = localStorage.getItem(XMAS_STORAGE_KEY);
    if (saved === 'off') return false;
    if (saved === 'on') return true;
  } catch {
    // Ignore storage errors inside restricted WebViews
  }
  return true;
}

export function isChristmasActive() {
  return typeof document !== 'undefined' && document.documentElement.dataset.xmas === 'on';
}

export function useChristmasEnabled() {
  const [enabled, setEnabled] = useState(readInitialXmas);
  const [reducedMotion, setReducedMotion] = useState(() => (
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  ));

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event) => setReducedMotion(event.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.xmas = enabled ? 'on' : 'off';
    }
    try {
      localStorage.setItem(XMAS_STORAGE_KEY, enabled ? 'on' : 'off');
    } catch {
      // Ignore storage errors
    }
  }, [enabled]);

  return [enabled, () => setEnabled((current) => !current), reducedMotion];
}

function makeDotSprite(size) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  const half = size / 2;
  const g = ctx.createRadialGradient(half, half, 0, half, half, half);
  // Subtle frost-blue rim so white snow reads cleanly against warm cream paper.
  g.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
  g.addColorStop(0.45, 'rgba(232, 243, 250, 0.85)');
  g.addColorStop(0.76, 'rgba(176, 206, 224, 0.42)');
  g.addColorStop(1, 'rgba(176, 206, 224, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return c;
}

function makeCrystalSprite(size) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  const half = size / 2;
  const r = size * 0.4;
  ctx.translate(half, half);
  ctx.strokeStyle = 'rgba(164, 198, 220, 0.82)';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = Math.max(1.2, size * 0.055);
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((Math.PI / 3) * i);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.62);
    ctx.lineTo(-r * 0.24, -r * 0.82);
    ctx.moveTo(0, -r * 0.62);
    ctx.lineTo(r * 0.24, -r * 0.82);
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.08, 0, Math.PI * 2);
  ctx.fill();
  return c;
}

function createFlake(width, height, randomY = true) {
  const layer = Math.random();
  const isCrystal = layer > 0.84;
  const depth = layer < 0.45 ? 0 : layer < 0.82 ? 1 : 2;
  const size = isCrystal ? 11 + Math.random() * 8 : depth === 0 ? 5 + Math.random() * 4 : depth === 1 ? 8 + Math.random() * 5 : 12 + Math.random() * 6;
  return {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -size - Math.random() * 40,
    size,
    speedY: depth === 0 ? 18 + Math.random() * 14 : depth === 1 ? 30 + Math.random() * 18 : 44 + Math.random() * 20,
    drift: (Math.random() - 0.5) * 14,
    swayAmp: 10 + Math.random() * 18,
    swayFreq: 0.4 + Math.random() * 0.7,
    phase: Math.random() * Math.PI * 2,
    angle: Math.random() * Math.PI * 2,
    spin: isCrystal ? (Math.random() - 0.5) * 0.8 : 0,
    alpha: depth === 0 ? 0.55 + Math.random() * 0.25 : 0.72 + Math.random() * 0.26,
    isCrystal,
  };
}

/** Tuyết rơi nền trên <canvas> siêu nhẹ (sprite cache, DPR <= 1.5, tự dừng khi ẩn tab). */
export function ChristmasSnow({ enabled, reducedMotion }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!enabled) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    const dotSprite = makeDotSprite(28);
    const crystalSprite = makeCrystalSprite(32);

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let flakes = [];
    let rafId = 0;
    let lastTime = 0;
    let elapsed = 0;
    let paused = document.hidden;

    const calcCount = (w) => (w <= 640 ? 34 : w <= 1024 ? 54 : 74);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const targetCount = calcCount(width);
      if (flakes.length === 0) {
        flakes = Array.from({ length: targetCount }, () => createFlake(width, height, true));
      } else if (flakes.length > targetCount) {
        flakes.length = targetCount;
      } else {
        while (flakes.length < targetCount) flakes.push(createFlake(width, height, true));
      }
    };

    const drawFrame = (dt) => {
      ctx.clearRect(0, 0, width, height);
      const gust = reducedMotion ? 0 : Math.sin(elapsed * 0.28) * 16;
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (!reducedMotion && dt > 0) {
          f.y += f.speedY * dt;
          f.x += (f.drift + gust + Math.sin(elapsed * f.swayFreq + f.phase) * f.swayAmp) * dt;
          if (f.isCrystal) f.angle += f.spin * dt;
          if (f.y > height + f.size) {
            flakes[i] = createFlake(width, height, false);
          } else if (f.x > width + f.size) {
            f.x = -f.size;
          } else if (f.x < -f.size) {
            f.x = width + f.size;
          }
        }
        ctx.globalAlpha = f.alpha;
        const sprite = f.isCrystal ? crystalSprite : dotSprite;
        if (f.isCrystal) {
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.angle);
          ctx.drawImage(sprite, -f.size / 2, -f.size / 2, f.size, f.size);
          ctx.restore();
        } else {
          ctx.drawImage(sprite, f.x - f.size / 2, f.y - f.size / 2, f.size, f.size);
        }
      }
      ctx.globalAlpha = 1;
    };

    const loop = (now) => {
      if (paused) { rafId = 0; return; }
      if (!lastTime) lastTime = now;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;
      drawFrame(dt);
      rafId = window.requestAnimationFrame(loop);
    };

    const onVisibility = () => {
      paused = document.hidden;
      if (paused && rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (!paused && !reducedMotion && !rafId) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(loop);
      }
    };

    resize();
    drawFrame(0);
    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    if (!reducedMotion && !paused) rafId = window.requestAnimationFrame(loop);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [enabled, reducedMotion]);

  if (!enabled) return null;
  return <canvas ref={canvasRef} className="xmas-snow-canvas" aria-hidden="true" />;
}

/** Dây đèn Giáng sinh ấm áp treo dọc mép trên thẻ sảnh. */
export function ChristmasLights() {
  const bulbs = [
    { x: 4, y: 12, color: '#d45d4c', delay: '0s' },
    { x: 11, y: 19, color: '#e9b85b', delay: '0.6s' },
    { x: 18, y: 21, color: '#5b9467', delay: '1.2s' },
    { x: 25, y: 14, color: '#8ab8d6', delay: '0.3s' },
    { x: 33, y: 20, color: '#d45d4c', delay: '1.5s' },
    { x: 41, y: 22, color: '#e9b85b', delay: '0.9s' },
    { x: 49, y: 14, color: '#5b9467', delay: '0.1s' },
    { x: 57, y: 20, color: '#d45d4c', delay: '1.1s' },
    { x: 65, y: 22, color: '#8ab8d6', delay: '0.5s' },
    { x: 73, y: 14, color: '#e9b85b', delay: '1.7s' },
    { x: 81, y: 21, color: '#5b9467', delay: '0.7s' },
    { x: 89, y: 19, color: '#d45d4c', delay: '1.3s' },
    { x: 96, y: 12, color: '#e9b85b', delay: '0.2s' },
  ];
  return (
    <div className="xmas-lights" aria-hidden="true">
      <svg viewBox="0 0 1000 32" preserveAspectRatio="none">
        <path
          d="M0 6 Q125 28 250 10 Q375 28 500 10 Q625 28 750 10 Q875 28 1000 6"
          fill="none"
          stroke="#4b6852"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      </svg>
      {bulbs.map((b, i) => (
        <span
          key={i}
          className="xmas-bulb"
          style={{
            left: `${b.x}%`,
            top: `${b.y}px`,
            '--bulb': b.color,
            animationDelay: b.delay,
          }}
        />
      ))}
    </div>
  );
}

/** Mũ ông già Noel nhỏ gắn ở góc logo. */
export function SantaHatBadge() {
  return (
    <svg className="xmas-santa-hat" viewBox="0 0 32 24" aria-hidden="true">
      <path d="M5 17 C6 7, 15 2, 24 6 C27 7.5, 29 11, 29 14 C25 11, 21 11, 18 17 Z" fill="#c9493b" />
      <path d="M4 17 Q14 14 23 17 Q23 21 13.5 21 Q4 21 4 17 Z" fill="#fffaf2" stroke="#e4ddd0" strokeWidth="1" />
      <circle cx="29" cy="14" r="3.4" fill="#fffaf2" stroke="#e4ddd0" strokeWidth="1" />
    </svg>
  );
}

/** Mưa tuyết & sao vàng nhẹ khi hoàn thành bộ câu hỏi hoặc đạt chuỗi câu đúng. */
export function spawnFestiveSnowDrift(hostEl, count = 26) {
  if (!isChristmasActive() || !hostEl) return undefined;
  const compact = typeof window !== 'undefined' && window.innerWidth <= 768;
  const total = compact ? Math.min(count, 16) : count;
  const colors = ['#c9493b', '#4d8a5c', '#e9b85b', '#89b8d8', '#fff5d8'];
  const glyphs = ['❄', '✦', '✧', '•', '❄', '•'];

  const layer = document.createElement('div');
  layer.className = 'xmas-celebration-layer';
  layer.setAttribute('aria-hidden', 'true');

  const pieces = Array.from({ length: total }, (_, idx) => {
    const el = document.createElement('span');
    el.className = 'xmas-celebration-piece';
    const glyph = glyphs[idx % glyphs.length];
    const color = glyph === '❄' ? '#86b7d6' : colors[idx % colors.length];
    el.textContent = glyph;
    el.style.color = color;
    el.style.left = `${4 + Math.random() * 92}%`;
    el.style.fontSize = glyph === '•' ? `${11 + Math.random() * 8}px` : `${12 + Math.random() * 10}px`;
    layer.appendChild(el);
    return el;
  });

  hostEl.appendChild(layer);

  const tweens = pieces.map((el) => {
    const delay = Math.random() * 0.45;
    const duration = 1.45 + Math.random() * 1.1;
    const driftX = (Math.random() - 0.5) * 90;
    const fallY = 140 + Math.random() * 170;
    const rot = (Math.random() - 0.5) * 260;
    return gsap.timeline({ delay })
      .fromTo(
        el,
        { y: -24, x: 0, opacity: 0, rotation: 0, scale: 0.6 },
        { y: fallY, x: driftX, rotation: rot, scale: 1, opacity: 1, duration: duration * 0.4, ease: 'power2.out' },
      )
      .to(el, { opacity: 0, y: fallY + 55, duration: duration * 0.6, ease: 'power1.in' });
  });

  const timer = window.setTimeout(() => layer.remove(), 3400);
  return () => {
    window.clearTimeout(timer);
    tweens.forEach((t) => t.kill());
    layer.remove();
  };
}
