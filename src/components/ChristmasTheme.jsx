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

/** Ông già Noel cưỡi xe trượt tuyết với 3 tuần lộc bay ngang bầu trời sảnh. */
export function SantaSleighFlyby() {
  return (
    <div className="xmas-santa-layer" aria-hidden="true">
      <div className="xmas-santa-track">
        <div className="xmas-santa-bob">
          <svg className="xmas-santa-svg" viewBox="0 0 420 112" fill="none">
            <defs>
              <linearGradient id="xmas-sleigh-red" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#d45646" />
                <stop offset="1" stopColor="#a7352b" />
              </linearGradient>
              <radialGradient id="xmas-nose-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0" stopColor="#ff4c3b" stopOpacity="0.95" />
                <stop offset="0.55" stopColor="#ff6b57" stopOpacity="0.45" />
                <stop offset="1" stopColor="#ff6b57" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Dải bụi sao vàng lấp lánh sau xe */}
            <g className="xmas-stardust">
              <circle cx="14" cy="56" r="2.2" fill="#e9b85b" opacity="0.7" />
              <circle cx="29" cy="64" r="1.6" fill="#fff4d1" opacity="0.85" />
              <circle cx="42" cy="52" r="2.6" fill="#d45646" opacity="0.55" />
              <circle cx="58" cy="61" r="2" fill="#e9b85b" opacity="0.85" />
              <path d="M22 45 l2.2 4.5 4.8.6 -3.5 3.3.9 4.7 -4.4-2.3 -4.4 2.3.9-4.7 -3.5-3.3 4.8-.6z" fill="#e9b85b" opacity="0.8" />
              <path d="M49 69 l1.6 3.2 3.5.4 -2.5 2.4.6 3.5 -3.2-1.7 -3.2 1.7.6-3.5 -2.5-2.4 3.5-.4z" fill="#e9b85b" opacity="0.65" />
            </g>

            {/* Dây cương vàng nối xe với 3 tuần lộc */}
            <path
              d="M150 56 C188 64, 212 58, 232 54 M150 56 C205 70, 260 66, 294 56 M150 56 C230 74, 315 70, 355 54"
              stroke="#d7a84e"
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity="0.9"
            />

            {/* Bao quà trên xe */}
            <path d="M84 44 C82 28, 102 22, 114 33 C118 37, 118 47, 112 54 L86 55 C83 51, 84 47, 84 44 Z" fill="#6d8f69" stroke="#3f5b43" strokeWidth="1.8" />
            <rect x="92" y="29" width="11" height="11" rx="2" fill="#e9b85b" stroke="#8a6423" strokeWidth="1.3" transform="rotate(-12 92 29)" />
            <rect x="103" y="34" width="9" height="9" rx="1.8" fill="#89b4cf" stroke="#42677d" strokeWidth="1.2" transform="rotate(14 103 34)" />

            {/* Ông già Noel */}
            <g>
              {/* Thân áo đỏ */}
              <path d="M118 44 C116 34, 134 33, 138 43 L141 58 L116 58 Z" fill="#c94637" stroke="#6f221b" strokeWidth="1.5" />
              {/* Tay cầm dây cương */}
              <path d="M134 45 L150 54" stroke="#c94637" strokeWidth="6" strokeLinecap="round" />
              <circle cx="151" cy="54" r="3" fill="#3a2a24" />
              {/* Gương mặt & râu trắng */}
              <circle cx="129" cy="30" r="7.5" fill="#f7d2b5" stroke="#8d5d40" strokeWidth="1.1" />
              <path d="M122 31 C122 40, 137 42, 139 34 C136 33, 132 32, 129 33 C126 32, 123 32, 122 31 Z" fill="#fffbf4" stroke="#dfd6c5" strokeWidth="1" />
              <circle cx="132" cy="28.5" r="1.1" fill="#3a2a24" />
              {/* Mũ Noel */}
              <path d="M121 27 C120 18, 127 13, 134 15 C124 14, 114 21, 108 26 C113 24, 119 25, 121 27 Z" fill="#c94637" />
              <ellipse cx="129" cy="25" rx="8.2" ry="2.6" fill="#fffaf0" stroke="#dfd6c5" strokeWidth="0.9" />
              <circle cx="107" cy="26.5" r="2.8" fill="#fffaf0" stroke="#dfd6c5" strokeWidth="0.9" />
            </g>

            {/* Xe trượt tuyết */}
            <g>
              {/* Thanh trượt vàng cong */}
              <path
                d="M68 82 L152 82 C164 82, 170 74, 165 66"
                stroke="#d9a648"
                strokeWidth="3.2"
                strokeLinecap="round"
                fill="none"
              />
              <path d="M88 68 L84 82 M136 68 L138 82" stroke="#d9a648" strokeWidth="2.6" strokeLinecap="round" />
              {/* Thân xe đỏ */}
              <path
                d="M72 48 C70 59, 75 70, 90 70 L146 70 C156 70, 160 61, 155 54 C148 58, 141 59, 133 58 L113 58 C100 58, 86 55, 76 46 Z"
                fill="url(#xmas-sleigh-red)"
                stroke="#6b231c"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path d="M78 58 L151 60" stroke="#f0c874" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
            </g>

            {/* 3 tuần lộc */}
            {[
              { tx: 222, ty: 44, phase: 'r1', rudolph: false },
              { tx: 284, ty: 42, phase: 'r2', rudolph: false },
              { tx: 348, ty: 40, phase: 'r3', rudolph: true },
            ].map((r) => (
              <g key={r.phase} className={`xmas-reindeer ${r.phase}`} transform={`translate(${r.tx} ${r.ty})`}>
                {/* Gạc tuần lộc */}
                <path d="M27 2 L24 -8 M25 -4 L21 -6 M29 1 L33 -9 M31 -4 L35 -6" stroke="#5b3e2b" strokeWidth="1.6" strokeLinecap="round" fill="none" />
                {/* Chân phi nước đại */}
                <path d="M6 21 L-4 32 M10 21 L4 34 M22 20 L31 32 M25 19 L36 28" stroke="#7d5336" strokeWidth="2.8" strokeLinecap="round" />
                {/* Thân */}
                <ellipse cx="15" cy="17" rx="13.5" ry="7.2" fill="#9a6b49" stroke="#5d3f2a" strokeWidth="1.3" />
                <ellipse cx="14" cy="20" rx="8.5" ry="3.2" fill="#d9c1a3" opacity="0.7" />
                {/* Đuôi trắng nhỏ */}
                <ellipse cx="1" cy="15" rx="2.6" ry="1.9" fill="#f5efe6" />
                {/* Cổ & đầu */}
                <path d="M22 14 L27 5 L35 6 C37 7, 37 11, 34 12 L27 16 Z" fill="#9a6b49" stroke="#5d3f2a" strokeWidth="1.2" strokeLinejoin="round" />
                {/* Vòng lục lạc đỏ */}
                <path d="M22 15 L29 12" stroke="#c94637" strokeWidth="2.4" strokeLinecap="round" />
                <circle cx="27" cy="15.5" r="1.7" fill="#f0c45f" />
                {/* Mắt */}
                <circle cx="30.5" cy="7.8" r="1" fill="#2b1e16" />
                {/* Mũi (Rudolph đỏ phát sáng ở con dẫn đầu) */}
                {r.rudolph && <circle cx="36" cy="9.5" r="6.5" fill="url(#xmas-nose-glow)" />}
                <circle cx="36" cy="9.5" r={r.rudolph ? 2.1 : 1.3} fill={r.rudolph ? '#e83f32' : '#4a2f20'} />
              </g>
            ))}
          </svg>
        </div>
      </div>
    </div>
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
