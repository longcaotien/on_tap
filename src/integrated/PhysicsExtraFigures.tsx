// Crisp inline SVG figures redrawn for "Vật lý làm thêm" (Đề 2, Đề 3, Đề 5, Đề 6 & trang bổ sung).
import type { ReactNode } from "react";

function wavePoints(
  x0: number,
  x1: number,
  axisY: number,
  amp: number,
  evalFn: (u: number) => number,
  steps = 120,
) {
  const parts: string[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t;
    const y = axisY - amp * evalFn(t);
    parts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return parts.join(" ");
}

function FigureShell({
  badge,
  title,
  caption,
  children,
}: {
  badge: string;
  title: string;
  caption?: string;
  children: ReactNode;
}) {
  return (
    <figure className="question-visual graph-visual">
      <div className="visual-heading">
        <span>{badge}</span>
        <span>{title}</span>
      </div>
      <div className="visual-body">{children}</div>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

/** Đề 2 · Đ/S Câu 1: Đồ thị x(t) = 2 sin(πt) (cm, s). */
function De2Tf1Xt() {
  const left = 78;
  const right = 540;
  const axisY = 126;
  const amp = 68;
  // Span t ∈ [0, 2.75 s], T = 2 s
  const tMax = 2.75;
  const tx = (t: number) => left + (t / tMax) * (right - left);
  const path = wavePoints(left, right, axisY, amp, (u) => Math.sin(Math.PI * u * tMax));

  return (
    <FigureShell
      badge="ĐỀ 2 · Đ/S 1"
      title="Đồ thị li độ x theo thời gian t"
      caption="x(cm) dao động từ −2 đến +2 với chu kỳ T = 2 s."
    >
      <svg viewBox="0 0 600 250" role="img" aria-label="Đồ thị li độ x theo thời gian t, biên độ 2 cm, cực đại tại 0,5 s và 2,5 s, cực tiểu tại 1,5 s">
        <defs>
          <marker id="pe-arrow-1" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0 0 8 4 0 8" fill="none" stroke="#607089" strokeWidth="1.5" />
          </marker>
        </defs>
        <line className="graph-grid-line" x1={left} y1={axisY - amp} x2={right} y2={axisY - amp} strokeDasharray="5 5" />
        <line className="graph-grid-line" x1={left} y1={axisY + amp} x2={right} y2={axisY + amp} strokeDasharray="5 5" />
        {[0.5, 1.5, 2.5].map((t) => {
          const yPeak = Math.sin(Math.PI * t) > 0 ? axisY - amp : axisY + amp;
          return (
            <g key={t}>
              <line x1={tx(t)} y1={axisY} x2={tx(t)} y2={yPeak} stroke="#7b8aa1" strokeWidth="1.2" strokeDasharray="4 4" />
              <circle cx={tx(t)} cy={yPeak} r="3.5" fill="#2d6699" />
            </g>
          );
        })}
        <line className="graph-axis" x1={left - 18} y1={axisY} x2={right + 22} y2={axisY} markerEnd="url(#pe-arrow-1)" />
        <line className="graph-axis" x1={left} y1="224" x2={left} y2="28" markerEnd="url(#pe-arrow-1)" />
        <path d={path} fill="none" stroke="#2d6699" strokeWidth="3.2" strokeLinecap="round" />
        <text className="graph-label" x={left - 12} y={axisY - amp + 5} textAnchor="end" fontWeight="700">2</text>
        <text className="graph-label" x={left - 12} y={axisY + 18} textAnchor="end">0</text>
        <text className="graph-label" x={left - 12} y={axisY + amp + 5} textAnchor="end" fontWeight="700">−2</text>
        <text className="graph-label" x={tx(0.5)} y={axisY + 22} textAnchor="middle" fontWeight="700">0,5</text>
        <text className="graph-label" x={tx(1.5)} y={axisY - 12} textAnchor="middle" fontWeight="700">1,5</text>
        <text className="graph-label" x={tx(2.5)} y={axisY + 22} textAnchor="middle" fontWeight="700">2,5</text>
        <text className="graph-axis-title" x={left + 12} y="34">x (cm)</text>
        <text className="graph-axis-title" x={right + 8} y={axisY + 24} textAnchor="end">t (s)</text>
      </svg>
    </FigureShell>
  );
}

/** Đề 2 · Đ/S Câu 2 & Tự luận Câu 5: Đồ thị v(t) = 0,4 cos(5πt/3) (m/s, s). */
function De2VtGraph({ badge }: { badge: string }) {
  const left = 84;
  const right = 540;
  const axisY = 128;
  const amp = 76;
  // 8 ô ngang, mỗi ô = 0,3 s → t ∈ [0, 2.4 s], T = 1.2 s (4 ô)
  const cols = 8;
  const colW = (right - left) / cols;
  const path = wavePoints(left, right, axisY, amp, (u) => Math.cos(2 * Math.PI * (u * 2)));

  return (
    <FigureShell
      badge={badge}
      title="Đồ thị vận tốc v theo thời gian t"
      caption="vₘₐₓ = 0,4 m/s, mỗi ô ngang ứng với 0,3 s nên chu kỳ T = 1,2 s."
    >
      <svg viewBox="0 0 600 256" role="img" aria-label="Đồ thị vận tốc v theo thời gian t, cực đại 0,4 m/s tại t = 0 và t = 1,2 s">
        <defs>
          <marker id="pe-arrow-vt" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0 0 8 4 0 8" fill="none" stroke="#607089" strokeWidth="1.5" />
          </marker>
        </defs>
        {[0.4, 0.2, 0, -0.2, -0.4].map((v) => {
          const y = axisY - (v / 0.4) * amp;
          return (
            <g key={v}>
              <line className="graph-grid-line" x1={left} y1={y} x2={right} y2={y} />
              <text className="graph-label graph-label--y" x={left - 12} y={y + 4} textAnchor="end" fontWeight={Math.abs(v) === 0.4 ? "700" : "400"}>
                {v === 0 ? "0" : String(v).replace(".", ",")}
              </text>
            </g>
          );
        })}
        {Array.from({ length: cols + 1 }).map((_, idx) => {
          const x = left + idx * colW;
          return <line key={idx} className="graph-grid-line graph-grid-line--vertical" x1={x} y1={axisY - amp} x2={x} y2={axisY + amp} />;
        })}
        <line className="graph-axis" x1={left - 10} y1={axisY} x2={right + 26} y2={axisY} markerEnd="url(#pe-arrow-vt)" />
        <line className="graph-axis" x1={left} y1={axisY + amp + 18} x2={left} y2={axisY - amp - 24} markerEnd="url(#pe-arrow-vt)" />
        <path d={path} fill="none" stroke="#2d6699" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx={left} cy={axisY - amp} r="3.8" fill="#2d6699" />
        <circle cx={left + 4 * colW} cy={axisY - amp} r="3.8" fill="#2d6699" />
        <text className="graph-label" x={left + 4 * colW} y={axisY + 20} textAnchor="middle" fontWeight="700">1,2</text>
        <text className="graph-axis-title" x={left + 10} y={axisY - amp - 12}>v (m/s)</text>
        <text className="graph-axis-title" x={right + 22} y={axisY + 20} textAnchor="end">t (s)</text>
      </svg>
    </FigureShell>
  );
}

/** Đề 2 · Đ/S Câu 3: Hình ảnh tức thời của sóng ngang trên sợi dây. */
function De2Tf3Wave() {
  const left = 80;
  const right = 540;
  const axisY = 122;
  const amp = 68;
  const lamPx = 280;
  const path = wavePoints(left, right, axisY, amp, (u) => Math.sin((2 * Math.PI * (u * (right - left))) / lamPx));

  return (
    <FigureShell
      badge="ĐỀ 2 · Đ/S 3"
      title="Hình ảnh tức thời sóng cơ trên dây đàn hồi"
      caption="Chiều dài một chu kỳ không gian (từ O đến khi lặp lại trạng thái ban đầu) là bước sóng λ."
    >
      <svg viewBox="0 0 600 256" role="img" aria-label="Sóng ngang hình sin truyền theo trục x với biên độ A và bước sóng lamđa">
        <defs>
          <marker id="pe-arrow-w" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0 0 8 4 0 8" fill="none" stroke="#607089" strokeWidth="1.5" />
          </marker>
          <marker id="pe-arrow-dim-r" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
            <path d="M0 0 7 3.5 0 7" fill="none" stroke="#b85a3a" strokeWidth="1.5" />
          </marker>
          <marker id="pe-arrow-dim-l" markerWidth="7" markerHeight="7" refX="1" refY="3.5" orient="auto">
            <path d="M7 0 0 3.5 7 7" fill="none" stroke="#b85a3a" strokeWidth="1.5" />
          </marker>
        </defs>
        <line className="graph-grid-line" x1={left} y1={axisY - amp} x2={right} y2={axisY - amp} strokeDasharray="4 4" />
        <line className="graph-grid-line" x1={left} y1={axisY + amp} x2={right} y2={axisY + amp} strokeDasharray="4 4" />
        <line className="graph-axis" x1={left} y1={axisY} x2={right + 20} y2={axisY} markerEnd="url(#pe-arrow-w)" />
        <line className="graph-axis" x1={left} y1="226" x2={left} y2="24" markerEnd="url(#pe-arrow-w)" />
        <path d={path} fill="none" stroke="#2d6699" strokeWidth="3.2" strokeLinecap="round" />
        <line x1={left + lamPx} y1={axisY} x2={left + lamPx} y2={214} stroke="#9aa5b4" strokeDasharray="4 4" />
        <line x1={left + 4} y1={208} x2={left + lamPx - 4} y2={208} stroke="#b85a3a" strokeWidth="1.6" markerStart="url(#pe-arrow-dim-l)" markerEnd="url(#pe-arrow-dim-r)" />
        <text x={left + lamPx / 2} y={228} textAnchor="middle" fill="#b85a3a" fontSize="13" fontWeight="600">bước sóng λ</text>
        <line x1={380} y1={34} x2={446} y2={34} stroke="#2d6699" strokeWidth="1.8" markerEnd="url(#pe-arrow-w)" />
        <text x={413} y={24} textAnchor="middle" fill="#2d6699" fontSize="13" fontStyle="italic">v⃗ sóng</text>
        <text className="graph-label" x={left - 12} y={axisY - amp + 5} textAnchor="end" fontWeight="700">A</text>
        <text className="graph-label" x={left - 12} y={axisY + 5} textAnchor="end">O</text>
        <text className="graph-label" x={left - 12} y={axisY + amp + 5} textAnchor="end" fontWeight="700">−A</text>
        <text className="graph-axis-title" x={left + 10} y={32}>u</text>
        <text className="graph-axis-title" x={right + 16} y={axisY + 20} textAnchor="end">x</text>
      </svg>
    </FigureShell>
  );
}

/** Đề 2 · Tự luận Câu 4: Điểm M ở đáy sóng cách O một đoạn x = 3λ/4. */
function De2Sa4Mn() {
  const left = 78;
  const axisY = 122;
  const amp = 68;
  const lamPx = 240;
  const solidEnd = left + 1.5 * lamPx;
  const mX = left + 0.75 * lamPx;
  const solidPath = wavePoints(left, solidEnd, axisY, amp, (u) => Math.sin(2 * Math.PI * 1.5 * u));
  const dashPath = wavePoints(solidEnd, solidEnd + 0.55 * lamPx, axisY, amp, (u) => Math.sin(2 * Math.PI * (1.5 + 0.55 * u)));

  return (
    <FigureShell
      badge="ĐỀ 2 · TỰ LUẬN 4"
      title="Sóng truyền qua điểm M (u = −A) và điểm N"
      caption="Điểm M ở vị trí biên âm (−A). Điểm N có tốc độ 0 và đang đi xuống nên nằm ở đỉnh sóng (+A). Giữa M và N có 2 điểm cùng pha với M ⇒ MN = 2,5λ."
    >
      <svg viewBox="0 0 600 258" role="img" aria-label="Sóng hình sin truyền theo chiều dương Ox, điểm M nằm tại đáy sóng −A">
        <defs>
          <marker id="pe-arrow-mn" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0 0 8 4 0 8" fill="none" stroke="#607089" strokeWidth="1.5" />
          </marker>
          <marker id="pe-mn-r" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
            <path d="M0 0 7 3.5 0 7" fill="none" stroke="#4f6b56" strokeWidth="1.4" />
          </marker>
          <marker id="pe-mn-l" markerWidth="7" markerHeight="7" refX="1" refY="3.5" orient="auto">
            <path d="M7 0 0 3.5 7 7" fill="none" stroke="#4f6b56" strokeWidth="1.4" />
          </marker>
        </defs>
        <line className="graph-grid-line" x1={left} y1={axisY - amp} x2={540} y2={axisY - amp} strokeDasharray="4 4" />
        <line className="graph-grid-line" x1={left} y1={axisY + amp} x2={540} y2={axisY + amp} strokeDasharray="4 4" />
        <line className="graph-axis" x1={left} y1={axisY} x2={555} y2={axisY} markerEnd="url(#pe-arrow-mn)" />
        <line className="graph-axis" x1={left} y1="226" x2={left} y2="24" markerEnd="url(#pe-arrow-mn)" />
        <path d={solidPath} fill="none" stroke="#2d6699" strokeWidth="3.2" strokeLinecap="round" />
        <path d={dashPath} fill="none" stroke="#2d6699" strokeWidth="2.4" strokeDasharray="6 6" opacity="0.7" />
        <line x1={mX} y1={36} x2={mX} y2={axisY + amp} stroke="#b85a3a" strokeWidth="1.4" strokeDasharray="4 4" />
        <circle cx={mX} cy={axisY + amp} r="4.8" fill="#b85a3a" />
        <text x={mX - 10} y={axisY + amp - 8} fill="#b85a3a" fontSize="14" fontWeight="700" textAnchor="end">M</text>
        <line x1={left + 4} y1={42} x2={mX - 4} y2={42} stroke="#4f6b56" strokeWidth="1.5" markerStart="url(#pe-mn-l)" markerEnd="url(#pe-mn-r)" />
        <text x={(left + mX) / 2} y={35} fill="#4f6b56" fontSize="13" textAnchor="middle" fontStyle="italic">x</text>
        <line x1={left + lamPx} y1={axisY} x2={left + lamPx} y2={216} stroke="#9aa5b4" strokeDasharray="4 4" />
        <line x1={left + 4} y1={210} x2={left + lamPx - 4} y2={210} stroke="#4f6b56" strokeWidth="1.5" markerStart="url(#pe-mn-l)" markerEnd="url(#pe-mn-r)" />
        <text x={left + lamPx / 2} y={230} fill="#4f6b56" fontSize="13" fontWeight="600" textAnchor="middle">bước sóng λ</text>
        <line x1={336} y1={36} x2={394} y2={36} stroke="#2d6699" strokeWidth="1.8" markerEnd="url(#pe-arrow-mn)" />
        <text x={365} y={26} fill="#2d6699" fontSize="12.5" fontStyle="italic" textAnchor="middle">v⃗ sóng</text>
        <text className="graph-label" x={left - 12} y={axisY - amp + 5} textAnchor="end" fontWeight="700">A</text>
        <text className="graph-label" x={left - 12} y={axisY + 5} textAnchor="end">O</text>
        <text className="graph-label" x={left - 12} y={axisY + amp + 5} textAnchor="end" fontWeight="700">−A</text>
        <text className="graph-axis-title" x={left + 10} y={30}>u</text>
        <text className="graph-axis-title" x={548} y={axisY + 20} textAnchor="end">x</text>
      </svg>
    </FigureShell>
  );
}

/** Đề 3 · Đ/S Câu 1: Minh họa âm thoa tạo vùng không khí đặc (nén) và loãng (giãn). */
function De3Tf1Sound() {
  const bands = [
    { x: 145, w: 30, dense: true },
    { x: 195, w: 38, dense: false },
    { x: 245, w: 30, dense: true },
    { x: 295, w: 38, dense: false },
    { x: 345, w: 30, dense: true },
    { x: 395, w: 38, dense: false },
    { x: 445, w: 30, dense: true },
  ];

  return (
    <FigureShell
      badge="ĐỀ 3 · Đ/S 1"
      title="Sóng âm từ âm thoa lan truyền trong không khí"
      caption="Sóng âm là sóng dọc: các vùng không khí đặc (nén) và loãng (giãn) xen kẽ lan truyền dọc theo phương truyền sóng."
    >
      <svg viewBox="0 0 600 180" role="img" aria-label="Âm thoa dao động tạo các vùng không khí nén và giãn xen kẽ nhau">
        <defs>
          <marker id="pe-snd-arr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0 0 8 4 0 8" fill="none" stroke="#2d6699" strokeWidth="1.6" />
          </marker>
        </defs>
        <rect x="18" y="18" width="564" height="122" rx="12" fill="#23303d" />
        {/* Âm thoa */}
        <g stroke="#d9dee4" strokeWidth="6" strokeLinecap="round" fill="none">
          <path d="M62 42 L62 92 C62 110, 92 110, 92 92 L92 42" />
          <line x1="77" y1="108" x2="77" y2="132" />
        </g>
        <path d="M100 48 C108 58, 108 78, 100 88" stroke="#f0c874" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path d="M108 42 C119 56, 119 80, 108 94" stroke="#f0c874" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.7" />
        {/* Các dải nén / giãn */}
        {bands.map((b, i) => (
          <ellipse
            key={i}
            cx={b.x}
            cy="79"
            rx={b.w / 2}
            ry="48"
            fill={b.dense ? "#f0f4f8" : "#4f6478"}
            opacity={b.dense ? 0.85 : 0.35}
          />
        ))}
        {/* Hạt không khí tượng trưng */}
        {bands.map((b, i) =>
          Array.from({ length: b.dense ? 9 : 4 }).map((_, j) => {
            const dy = ((j * 23) % 72) - 36;
            const dx = ((j * 11) % (b.dense ? 12 : 22)) - (b.dense ? 6 : 11);
            return <circle key={`${i}-${j}`} cx={b.x + dx} cy={79 + dy} r="2" fill={b.dense ? "#2b3d4f" : "#dce5ee"} opacity="0.75" />;
          }),
        )}
        <text x="145" y="158" fill="#465768" fontSize="11.5" fontWeight="600" textAnchor="middle">Vùng nén (đặc)</text>
        <text x="295" y="158" fill="#6d7c8b" fontSize="11.5" textAnchor="middle">Vùng giãn (loãng)</text>
        <line x1="392" y1="154" x2="520" y2="154" stroke="#2d6699" strokeWidth="2" markerEnd="url(#pe-snd-arr)" />
        <text x="456" y="172" fill="#2d6699" fontSize="11.5" fontWeight="600" textAnchor="middle">Phương truyền sóng</text>
      </svg>
    </FigureShell>
  );
}

/** Đề 3 · Đ/S Câu 3: Đồ thị x(t) = 6 cos(10πt − 2π/3) (cm, s). */
function De3Tf3Xt() {
  const left = 78;
  const cols = 7;
  const colW = 66;
  const right = left + cols * colW;
  const axisY = 128;
  const amp = 78;
  // 6 ô = 1 chu kỳ T = 0,2 s
  const path = wavePoints(left, right, axisY, amp, (u) => {
    const col = u * cols;
    return Math.cos((2 * Math.PI * col) / 6 - (2 * Math.PI) / 3);
  });

  return (
    <FigureShell
      badge="ĐỀ 3 · Đ/S 3"
      title="Đồ thị li độ x theo thời gian t"
      caption="Tại t = 0: x = −3 cm và đang tăng (φ = −2π/3). Sau 6 ô ngang (t = 0,2 s), trạng thái lặp lại ⇒ T = 0,2 s."
    >
      <svg viewBox="0 0 600 256" role="img" aria-label="Đồ thị x theo t, biên độ 6 cm, t = 0 tại x = -3 cm đi lên, t = 0,2 s tại x = -3 cm đi lên">
        <defs>
          <marker id="pe-arrow-d3" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0 0 8 4 0 8" fill="none" stroke="#607089" strokeWidth="1.5" />
          </marker>
        </defs>
        {[6, 3, 0, -3, -6].map((v) => {
          const y = axisY - (v / 6) * amp;
          return (
            <g key={v}>
              <line className="graph-grid-line" x1={left} y1={y} x2={right} y2={y} />
              <text className="graph-label graph-label--y" x={left - 12} y={y + 4} textAnchor="end" fontWeight={Math.abs(v) === 6 ? "700" : "400"}>
                {v > 0 ? `+${v}` : v === 0 ? "0" : `−${Math.abs(v)}`}
              </text>
            </g>
          );
        })}
        {Array.from({ length: cols + 1 }).map((_, idx) => {
          const x = left + idx * colW;
          return <line key={idx} className="graph-grid-line graph-grid-line--vertical" x1={x} y1={axisY - amp} x2={x} y2={axisY + amp} />;
        })}
        <line className="graph-axis" x1={left - 8} y1={axisY} x2={right + 22} y2={axisY} markerEnd="url(#pe-arrow-d3)" />
        <line className="graph-axis" x1={left} y1={axisY + amp + 18} x2={left} y2={axisY - amp - 24} markerEnd="url(#pe-arrow-d3)" />
        <path d={path} fill="none" stroke="#2d6699" strokeWidth="3.2" strokeLinecap="round" />
        {[0, 2, 5, 6].map((idx) => {
          const x = left + idx * colW;
          const y = axisY - amp * Math.cos((2 * Math.PI * idx) / 6 - (2 * Math.PI) / 3);
          return <circle key={idx} cx={x} cy={y} r="4" fill="#b85a3a" />;
        })}
        <line x1={left + 6 * colW} y1={axisY + amp * 0.5} x2={left + 6 * colW} y2={axisY + amp + 4} stroke="#b85a3a" strokeWidth="1.3" strokeDasharray="4 3" />
        <text className="graph-label" x={left + 6 * colW} y={axisY + amp + 20} textAnchor="middle" fontWeight="700" fill="#b85a3a">0,2</text>
        <text className="graph-axis-title" x={left + 10} y={axisY - amp - 10}>x (cm)</text>
        <text className="graph-axis-title" x={right + 20} y={axisY + 20} textAnchor="end">t (s)</text>
      </svg>
    </FigureShell>
  );
}

/** Đề 5 · Tự luận Câu 1 & 2: Đồ thị x(t) = 4 sin(πt) = 4 cos(πt − π/2) (cm, s). */
function De5Sa12Xt() {
  const left = 78;
  const right = 540;
  const axisY = 126;
  const amp = 72;
  const tMax = 4.2;
  const tx = (t: number) => left + (t / tMax) * (right - left);
  const path = wavePoints(left, right, axisY, amp, (u) => Math.sin(Math.PI * u * tMax));

  return (
    <FigureShell
      badge="ĐỀ 5 · TỰ LUẬN 1–2"
      title="Đồ thị li độ x theo thời gian t"
      caption="xₘₐₓ = 4 cm, t = 0 đi qua O theo chiều dương (φ = −π/2 ≈ −1,6 rad), chu kỳ T = 2 s."
    >
      <svg viewBox="0 0 600 250" role="img" aria-label="Đồ thị x theo t, biên độ 4 cm, các đỉnh và đáy lần lượt tại 0,5 s, 1,5 s, 2,5 s, 3,5 s">
        <defs>
          <marker id="pe-arrow-d5" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0 0 8 4 0 8" fill="none" stroke="#607089" strokeWidth="1.5" />
          </marker>
        </defs>
        <line className="graph-grid-line" x1={left} y1={axisY - amp} x2={right} y2={axisY - amp} strokeDasharray="4 4" />
        <line className="graph-grid-line" x1={left} y1={axisY + amp} x2={right} y2={axisY + amp} strokeDasharray="4 4" />
        <line className="graph-axis" x1={left - 10} y1={axisY} x2={right + 22} y2={axisY} markerEnd="url(#pe-arrow-d5)" />
        <line className="graph-axis" x1={left} y1={axisY + amp + 20} x2={left} y2={axisY - amp - 24} markerEnd="url(#pe-arrow-d5)" />
        <path d={path} fill="none" stroke="#2d6699" strokeWidth="3.2" strokeLinecap="round" />
        {[0.5, 1.5, 2.5, 3.5].map((t) => {
          const pos = Math.sin(Math.PI * t) > 0;
          return (
            <g key={t}>
              <line x1={tx(t)} y1={axisY - 4} x2={tx(t)} y2={axisY + 4} stroke="#4b5a69" strokeWidth="1.4" />
              <text className="graph-label" x={tx(t)} y={pos ? axisY + 20 : axisY - 10} textAnchor="middle" fontWeight="700">
                {String(t).replace(".", ",")}
              </text>
            </g>
          );
        })}
        <text className="graph-label" x={left - 12} y={axisY - amp + 5} textAnchor="end" fontWeight="700">4</text>
        <text className="graph-label" x={left - 12} y={axisY + 5} textAnchor="end">0</text>
        <text className="graph-label" x={left - 12} y={axisY + amp + 5} textAnchor="end" fontWeight="700">−4</text>
        <text className="graph-axis-title" x={left + 10} y={axisY - amp - 10}>x (cm)</text>
        <text className="graph-axis-title" x={right + 16} y={axisY + 22} textAnchor="end">t (s)</text>
      </svg>
    </FigureShell>
  );
}

/** Đề 6 · Đ/S Câu 2: Đồ thị Wđ(x), cực đại 120 mJ tại x = 0, bằng 0 tại x = ±3 cm. */
function De6Tf2Wd() {
  const cx = 300;
  const baseY = 204;
  const topY = 58;
  const halfW = 165;
  const pts: string[] = [];
  for (let i = -40; i <= 40; i += 1) {
    const r = i / 40;
    const x = cx + r * halfW;
    const y = topY + (baseY - topY) * r * r;
    pts.push(`${i === -40 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`);
  }

  return (
    <FigureShell
      badge="ĐỀ 6 · Đ/S 2"
      title="Đồ thị động năng Wđ theo li độ x"
      caption="Wđ cực đại = 120 mJ tại VTCB (x = 0) và bằng 0 ở hai biên x = ±3 cm."
    >
      <svg viewBox="0 0 600 248" role="img" aria-label="Parabol động năng theo li độ x, đỉnh 120 mJ tại x = 0, cắt trục hoành tại -3 cm và 3 cm">
        <defs>
          <marker id="pe-arrow-wd6" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0 0 8 4 0 8" fill="none" stroke="#607089" strokeWidth="1.5" />
          </marker>
        </defs>
        <line className="graph-axis" x1="88" y1={baseY} x2="540" y2={baseY} markerEnd="url(#pe-arrow-wd6)" />
        <line className="graph-axis" x1={cx} y1="228" x2={cx} y2="26" markerEnd="url(#pe-arrow-wd6)" />
        <path d={pts.join(" ")} fill="none" stroke="#cf4c3a" strokeWidth="3.4" strokeLinecap="round" />
        <circle cx={cx} cy={topY} r="4.2" fill="#cf4c3a" />
        <circle cx={cx - halfW} cy={baseY} r="3.8" fill="#cf4c3a" />
        <circle cx={cx + halfW} cy={baseY} r="3.8" fill="#cf4c3a" />
        <text className="graph-label" x={cx - 12} y={topY - 6} textAnchor="end" fontWeight="700">120</text>
        <text className="graph-label" x={cx - halfW} y={baseY + 24} textAnchor="middle" fontWeight="700">−3 cm</text>
        <text className="graph-label" x={cx - 14} y={baseY + 24} textAnchor="middle">0</text>
        <text className="graph-label" x={cx + halfW} y={baseY + 24} textAnchor="middle" fontWeight="700">3 cm</text>
        <text className="graph-axis-title" x={cx + 12} y="36">Wđ (mJ)</text>
        <text className="graph-axis-title" x="526" y={baseY - 12} textAnchor="end">x</text>
      </svg>
    </FigureShell>
  );
}

/** Đề 6 · Đ/S Câu 3: Đồ thị u(x) của sóng trên mặt nước, đỉnh tại x = 8 cm, đáy tại x = 20 cm. */
function De6Tf3Wave() {
  const left = 84;
  const xMax = 26;
  const right = 532;
  const axisY = 126;
  const amp = 74;
  const px = (x: number) => left + (x / xMax) * (right - left);
  // u(x) = 4 cos(2π(x - 8)/24) => u(8)=+4, u(20)=-4, u(0)=4 cos(-2π/3)=-2
  const path = wavePoints(left, right, axisY, amp, (u) => Math.cos((2 * Math.PI * (u * xMax - 8)) / 24));

  return (
    <FigureShell
      badge="ĐỀ 6 · Đ/S 3"
      title="Đồ thị li độ u theo phương truyền sóng Ox"
      caption="Đỉnh sóng ở x = 8 cm, đáy sóng kế tiếp ở x = 20 cm ⇒ λ/2 = 12 cm ⇒ λ = 24 cm."
    >
      <svg viewBox="0 0 600 250" role="img" aria-label="Đồ thị u theo x, biên độ 4 cm, u(0) = -2 cm, cực đại tại x = 8 cm, cực tiểu tại x = 20 cm">
        <defs>
          <marker id="pe-arrow-w6" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0 0 8 4 0 8" fill="none" stroke="#607089" strokeWidth="1.5" />
          </marker>
        </defs>
        <line className="graph-grid-line" x1={left} y1={axisY - amp} x2={right} y2={axisY - amp} strokeDasharray="4 4" />
        <line className="graph-grid-line" x1={left} y1={axisY + amp} x2={right} y2={axisY + amp} strokeDasharray="4 4" />
        <line x1={px(8)} y1={axisY - amp} x2={px(8)} y2={axisY} stroke="#7b8aa1" strokeDasharray="4 4" />
        <line x1={px(20)} y1={axisY + amp} x2={px(20)} y2={axisY} stroke="#7b8aa1" strokeDasharray="4 4" />
        <line className="graph-axis" x1={left - 8} y1={axisY} x2={right + 22} y2={axisY} markerEnd="url(#pe-arrow-w6)" />
        <line className="graph-axis" x1={left} y1={axisY + amp + 20} x2={left} y2={axisY - amp - 24} markerEnd="url(#pe-arrow-w6)" />
        <path d={path} fill="none" stroke="#2d6699" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx={px(8)} cy={axisY - amp} r="4" fill="#b85a3a" />
        <circle cx={px(20)} cy={axisY + amp} r="4" fill="#b85a3a" />
        <circle cx={px(0)} cy={axisY + amp * 0.5} r="3.5" fill="#2d6699" />
        <text className="graph-label" x={px(8)} y={axisY + 22} textAnchor="middle" fontWeight="700">8</text>
        <text className="graph-label" x={px(20)} y={axisY - 12} textAnchor="middle" fontWeight="700">20</text>
        <text className="graph-label" x={left - 12} y={axisY - amp + 5} textAnchor="end" fontWeight="700">4</text>
        <text className="graph-label" x={left - 12} y={axisY + 5} textAnchor="end">0</text>
        <text className="graph-label" x={left - 12} y={axisY + amp + 5} textAnchor="end" fontWeight="700">−4</text>
        <text className="graph-axis-title" x={left + 10} y={axisY - amp - 10}>u (cm)</text>
        <text className="graph-axis-title" x={right + 18} y={axisY + 22} textAnchor="end">x (cm)</text>
      </svg>
    </FigureShell>
  );
}

/** Đề 6 · Tự luận Câu 2: Đồ thị x(t) = 4 cos(5πt + π/2) = −4 sin(5πt) (cm, s). */
function De6Sa2Xt() {
  const left = 80;
  const right = 540;
  const axisY = 126;
  const amp = 74;
  const tMax = 0.48;
  const tx = (t: number) => left + (t / tMax) * (right - left);
  const path = wavePoints(left, right, axisY, amp, (u) => -Math.sin(5 * Math.PI * u * tMax));

  return (
    <FigureShell
      badge="ĐỀ 6 · TỰ LUẬN 2"
      title="Đồ thị li độ x theo thời gian t"
      caption="Tại t = 0: x = 0 và đi theo chiều âm (φ = +π/2). Qua x = 0 đi lên tại t = 0,2 s ⇒ T = 0,4 s."
    >
      <svg viewBox="0 0 600 250" role="img" aria-label="Đồ thị x theo t, biên độ 4 cm, xuất phát từ gốc tọa độ đi xuống và qua gốc đi lên tại t = 0,2 s">
        <defs>
          <marker id="pe-arrow-d6" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0 0 8 4 0 8" fill="none" stroke="#607089" strokeWidth="1.5" />
          </marker>
        </defs>
        {[4, 2, 0, -2, -4].map((v) => {
          const y = axisY - (v / 4) * amp;
          return (
            <g key={v}>
              <line className="graph-grid-line" x1={left} y1={y} x2={right} y2={y} />
              <text className="graph-label graph-label--y" x={left - 12} y={y + 4} textAnchor="end" fontWeight={Math.abs(v) === 4 ? "700" : "400"}>
                {v === 0 ? "0" : v > 0 ? String(v) : `−${Math.abs(v)}`}
              </text>
            </g>
          );
        })}
        <line className="graph-axis" x1={left - 8} y1={axisY} x2={right + 22} y2={axisY} markerEnd="url(#pe-arrow-d6)" />
        <line className="graph-axis" x1={left} y1={axisY + amp + 20} x2={left} y2={axisY - amp - 24} markerEnd="url(#pe-arrow-d6)" />
        <path d={path} fill="none" stroke="#2d6699" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx={tx(0)} cy={axisY} r="4" fill="#b85a3a" />
        <circle cx={tx(0.2)} cy={axisY} r="4" fill="#b85a3a" />
        <text className="graph-label" x={tx(0.2)} y={axisY + 22} textAnchor="middle" fontWeight="700" fill="#b85a3a">0,2</text>
        <text className="graph-axis-title" x={left + 10} y={axisY - amp - 10}>x (cm)</text>
        <text className="graph-axis-title" x={right + 18} y={axisY + 22} textAnchor="end">t (s)</text>
      </svg>
    </FigureShell>
  );
}

/** Trang bổ sung (p14) · Đ/S Câu 2: Đồ thị Wđ(x) với trục hoành tính theo dm! */
function ExtraTf2Wd() {
  const cx = 300;
  const baseY = 204;
  const topY = 58;
  const halfW = 165;
  const pts: string[] = [];
  for (let i = -40; i <= 40; i += 1) {
    const r = i / 40;
    const x = cx + r * halfW;
    const y = topY + (baseY - topY) * r * r;
    pts.push(`${i === -40 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`);
  }

  return (
    <FigureShell
      badge="BỔ SUNG · Đ/S 2"
      title="Đồ thị động năng Wđ (mJ) theo li độ x (dm)"
      caption="Chú ý đơn vị trong đề bài: li độ tính theo đêximét (dm) ⇒ biên độ A = 4 dm = 40 cm."
    >
      <svg viewBox="0 0 600 248" role="img" aria-label="Đồ thị động năng theo li độ x (dm), đỉnh 80 mJ tại x = 0, bằng 0 tại x = -4 dm và +4 dm">
        <defs>
          <marker id="pe-arrow-wde" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0 0 8 4 0 8" fill="none" stroke="#607089" strokeWidth="1.5" />
          </marker>
        </defs>
        <line className="graph-axis" x1="88" y1={baseY} x2="540" y2={baseY} markerEnd="url(#pe-arrow-wde)" />
        <line className="graph-axis" x1={cx} y1="228" x2={cx} y2="26" markerEnd="url(#pe-arrow-wde)" />
        <path d={pts.join(" ")} fill="none" stroke="#cf4c3a" strokeWidth="3.4" strokeLinecap="round" />
        <circle cx={cx} cy={topY} r="4.2" fill="#cf4c3a" />
        <circle cx={cx - halfW} cy={baseY} r="3.8" fill="#cf4c3a" />
        <circle cx={cx + halfW} cy={baseY} r="3.8" fill="#cf4c3a" />
        <text className="graph-label" x={cx - 12} y={topY - 6} textAnchor="end" fontWeight="700">80</text>
        <text className="graph-label" x={cx - halfW} y={baseY + 24} textAnchor="middle" fontWeight="700">−4</text>
        <text className="graph-label" x={cx - 14} y={baseY + 24} textAnchor="middle">0</text>
        <text className="graph-label" x={cx + halfW} y={baseY + 24} textAnchor="middle" fontWeight="700">4</text>
        <text className="graph-axis-title" x={cx + 12} y="36">Wđ (mJ)</text>
        <text className="graph-axis-title" x="526" y={baseY - 12} textAnchor="end">x (dm)</text>
      </svg>
    </FigureShell>
  );
}

/** Trang bổ sung (p14) · Đ/S Câu 4: Bảng thang sóng điện từ theo bước sóng tăng dần. */
function ExtraTf4Em() {
  const cells = [
    { label: "Tia gamma", highlight: false },
    { label: "A", highlight: true },
    { label: "Tử ngoại", highlight: false },
    { label: "B", highlight: true },
    { label: "Hồng ngoại", highlight: false },
  ];

  return (
    <FigureShell
      badge="BỔ SUNG · Đ/S 4"
      title="Thang sóng điện từ theo bước sóng tăng dần"
      caption="Thứ tự bước sóng tăng dần: Tia gamma < Tia X (A) < Tử ngoại < Ánh sáng nhìn thấy (B) < Hồng ngoại."
    >
      <svg viewBox="0 0 600 120" role="img" aria-label="Bảng thang sóng điện từ tăng dần bước sóng: Tia gamma, A, Tử ngoại, B, Hồng ngoại">
        <defs>
          <marker id="pe-em-arr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0 0 8 4 0 8" fill="none" stroke="#4f6b56" strokeWidth="1.6" />
          </marker>
        </defs>
        {cells.map((cell, i) => {
          const x = 30 + i * 108;
          return (
            <g key={cell.label}>
              <rect
                x={x}
                y="24"
                width="108"
                height="50"
                fill={cell.highlight ? "#f7ece7" : "#f4f7f5"}
                stroke="#6b7f75"
                strokeWidth="1.5"
              />
              <text
                x={x + 54}
                y="54"
                textAnchor="middle"
                fontSize={cell.highlight ? "16" : "13.5"}
                fontWeight="700"
                fill={cell.highlight ? "#b24d3b" : "#2e3f38"}
              >
                {cell.label}
              </text>
            </g>
          );
        })}
        <line x1="40" y1="96" x2="554" y2="96" stroke="#4f6b56" strokeWidth="1.8" markerEnd="url(#pe-em-arr)" />
        <text x="300" y="114" textAnchor="middle" fontSize="12" fontWeight="600" fill="#4f6b56">
          Bước sóng λ tăng dần (tần số f giảm dần)
        </text>
      </svg>
    </FigureShell>
  );
}

/** Đề 2 · TN Câu 16: Đồ thị u(x) có biên độ 6 cm, bước sóng 50 cm (25 -> 75 là 1λ). */
function De2Mc16Wave() {
  const left = 84;
  const right = 540;
  const xMax = 92;
  const axisY = 126;
  const amp = 74;
  const px = (x: number) => left + (x / xMax) * (right - left);
  const path = wavePoints(left, right, axisY, amp, (u) => Math.sin((2 * Math.PI * (u * xMax)) / 50));

  return (
    <FigureShell
      badge="ĐỀ 2 · TN 16"
      title="Hình ảnh sóng hình sin tại một thời điểm"
      caption="Biên độ uₘₐₓ = 6 cm; từ x = 0 đến x = 50 cm là một bước sóng hoàn chỉnh ⇒ λ = 50 cm = 0,5 m."
    >
      <svg viewBox="0 0 600 250" role="img" aria-label="Sóng hình sin có biên độ 6 cm, cắt trục hoành tại 0, 25, 50, 75 cm">
        <defs>
          <marker id="pe-m16-arr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0 0 8 4 0 8" fill="none" stroke="#607089" strokeWidth="1.5" />
          </marker>
          <marker id="pe-m16-dr" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
            <path d="M0 0 7 3.5 0 7" fill="none" stroke="#b85a3a" strokeWidth="1.5" />
          </marker>
          <marker id="pe-m16-dl" markerWidth="7" markerHeight="7" refX="1" refY="3.5" orient="auto">
            <path d="M7 0 0 3.5 7 7" fill="none" stroke="#b85a3a" strokeWidth="1.5" />
          </marker>
        </defs>
        <line className="graph-grid-line" x1={left} y1={axisY - amp} x2={right} y2={axisY - amp} strokeDasharray="4 4" />
        <line className="graph-grid-line" x1={left} y1={axisY + amp} x2={right} y2={axisY + amp} strokeDasharray="4 4" />
        <line className="graph-axis" x1={left - 8} y1={axisY} x2={right + 22} y2={axisY} markerEnd="url(#pe-m16-arr)" />
        <line className="graph-axis" x1={left} y1={axisY + amp + 22} x2={left} y2={axisY - amp - 24} markerEnd="url(#pe-m16-arr)" />
        <path d={path} fill="none" stroke="#2d6699" strokeWidth="3.2" strokeLinecap="round" />
        <line x1={px(12.5) + 4} y1={axisY - amp - 12} x2={px(62.5) - 4} y2={axisY - amp - 12} stroke="#b85a3a" strokeWidth="1.6" markerStart="url(#pe-m16-dl)" markerEnd="url(#pe-m16-dr)" />
        <text x={px(37.5)} y={axisY - amp - 18} textAnchor="middle" fill="#b85a3a" fontSize="12.5" fontWeight="700">λ = 50 cm</text>
        {[25, 50, 75].map((xv) => (
          <text key={xv} className="graph-label" x={px(xv)} y={axisY + 20} textAnchor="middle" fontWeight="700">{xv}</text>
        ))}
        <text className="graph-label" x={left - 12} y={axisY - amp + 5} textAnchor="end" fontWeight="700">6</text>
        <text className="graph-label" x={left - 12} y={axisY + 5} textAnchor="end">0</text>
        <text className="graph-label" x={left - 12} y={axisY + amp + 5} textAnchor="end" fontWeight="700">−6</text>
        <text className="graph-axis-title" x={left + 10} y={axisY - amp - 10}>u (cm)</text>
        <text className="graph-axis-title" x={right + 18} y={axisY + 20} textAnchor="end">x (cm)</text>
        <line x1={330} y1={222} x2={410} y2={222} stroke="#2d6699" strokeWidth="1.8" markerEnd="url(#pe-m16-arr)" />
        <text x={370} y={238} textAnchor="middle" fill="#2d6699" fontSize="11.5">Phương truyền sóng</text>
      </svg>
    </FigureShell>
  );
}

/** Đề 3 · TN Câu 12: Hai dao động x₁ (A = 3 cm) và x₂ (A = 2 cm) ngược pha nhau. */
function De3Mc12Dual() {
  const left = 84;
  const cols = 4;
  const colW = 108;
  const right = left + cols * colW;
  const axisY = 126;
  const unitY = 26;
  const p1 = wavePoints(left, right, axisY, 3 * unitY, (u) => Math.sin(2 * Math.PI * u));
  const p2 = wavePoints(left, right, axisY, 2 * unitY, (u) => -Math.sin(2 * Math.PI * u));

  return (
    <FigureShell
      badge="ĐỀ 3 · TN 12"
      title="Đồ thị x − t của hai dao động điều hòa cùng tần số"
      caption="Khi x₁ đạt cực đại (+3 cm) thì x₂ đạt cực tiểu (−2 cm) và ngược lại ⇒ hai dao động ngược pha."
    >
      <svg viewBox="0 0 600 250" role="img" aria-label="Hai đường hình sin x1 biên độ 3 cm và x2 biên độ 2 cm luôn trái dấu nhau">
        <defs>
          <marker id="pe-m12-arr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0 0 8 4 0 8" fill="none" stroke="#607089" strokeWidth="1.5" />
          </marker>
        </defs>
        {[3, 2, 0, -2, -3].map((v) => {
          const y = axisY - v * unitY;
          return (
            <g key={v}>
              <line className="graph-grid-line" x1={left} y1={y} x2={right} y2={y} />
              <text className="graph-label graph-label--y" x={left - 12} y={y + 4} textAnchor="end" fontWeight="700">
                {v === 0 ? "O" : v > 0 ? String(v) : `−${Math.abs(v)}`}
              </text>
            </g>
          );
        })}
        {Array.from({ length: cols + 1 }).map((_, idx) => {
          const x = left + idx * colW;
          return <line key={idx} className="graph-grid-line graph-grid-line--vertical" x1={x} y1={axisY - 3 * unitY} x2={x} y2={axisY + 3 * unitY} />;
        })}
        <line className="graph-axis" x1={left - 8} y1={axisY} x2={right + 26} y2={axisY} markerEnd="url(#pe-m12-arr)" />
        <line className="graph-axis" x1={left} y1={axisY + 3 * unitY + 18} x2={left} y2={axisY - 3 * unitY - 22} markerEnd="url(#pe-m12-arr)" />
        <path d={p1} fill="none" stroke="#2d6699" strokeWidth="3" strokeLinecap="round" />
        <path d={p2} fill="none" stroke="#cf4c3a" strokeWidth="3" strokeLinecap="round" />
        <text x={right + 8} y={axisY - 12} fill="#2d6699" fontSize="13.5" fontWeight="700">x₁</text>
        <text x={right + 8} y={axisY + 24} fill="#cf4c3a" fontSize="13.5" fontWeight="700">x₂</text>
        <text className="graph-axis-title" x={left + 10} y={axisY - 3 * unitY - 10}>x (cm)</text>
        <text className="graph-axis-title" x={right + 22} y={axisY + 42} textAnchor="end">t (s)</text>
      </svg>
    </FigureShell>
  );
}

/** Đề 4 · TN Câu 18: Đồ thị parabol Y(x) đạt cực đại tại O, bằng 0 tại x = ±A. */
function De4Mc18Y() {
  const cx = 300;
  const baseY = 200;
  const topY = 58;
  const halfW = 155;
  const pts: string[] = [];
  for (let i = -40; i <= 40; i += 1) {
    const r = i / 40;
    const x = cx + r * halfW;
    const y = topY + (baseY - topY) * r * r;
    pts.push(`${i === -40 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`);
  }

  return (
    <FigureShell
      badge="ĐỀ 4 · TN 18"
      title="Đồ thị đại lượng Y theo li độ x"
      caption="Đồ thị là một nhánh parabol quay bề lõm xuống dưới, đạt cực đại tại x = 0 và bằng 0 tại x = ±A."
    >
      <svg viewBox="0 0 600 242" role="img" aria-label="Parabol úp ngược biểu diễn đại lượng Y theo li độ x từ -A đến A">
        <defs>
          <marker id="pe-m18-arr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0 0 8 4 0 8" fill="none" stroke="#607089" strokeWidth="1.5" />
          </marker>
        </defs>
        <line className="graph-axis" x1="100" y1={baseY} x2="520" y2={baseY} markerEnd="url(#pe-m18-arr)" />
        <line className="graph-axis" x1={cx} y1="224" x2={cx} y2="28" markerEnd="url(#pe-m18-arr)" />
        <path d={pts.join(" ")} fill="none" stroke="#4a7f82" strokeWidth="3.4" strokeLinecap="round" />
        <circle cx={cx} cy={topY} r="4" fill="#4a7f82" />
        <text className="graph-label" x={cx - halfW} y={baseY + 24} textAnchor="middle" fontWeight="700">−A</text>
        <text className="graph-label" x={cx - 14} y={baseY + 24} textAnchor="middle">O</text>
        <text className="graph-label" x={cx + halfW} y={baseY + 24} textAnchor="middle" fontWeight="700">A</text>
        <text className="graph-axis-title" x={cx + 14} y="38">Y</text>
        <text className="graph-axis-title" x="510" y={baseY + 22} textAnchor="end">x</text>
      </svg>
    </FigureShell>
  );
}

export function PhysicsExtraFigure({ visual }: { visual: string }) {
  switch (visual) {
    case "pe-de2-mc16-wave":
      return <De2Mc16Wave />;
    case "pe-de3-mc12-dual":
      return <De3Mc12Dual />;
    case "pe-de4-mc18-y":
      return <De4Mc18Y />;
    case "pe-de2-tf1-xt":
      return <De2Tf1Xt />;
    case "pe-de2-tf2-vt":
      return <De2VtGraph badge="ĐỀ 2 · Đ/S 2" />;
    case "pe-de2-sa5-vt":
      return <De2VtGraph badge="ĐỀ 2 · TỰ LUẬN 5" />;
    case "pe-de2-tf3-wave":
      return <De2Tf3Wave />;
    case "pe-de2-sa4-mn":
      return <De2Sa4Mn />;
    case "pe-de3-tf1-sound":
      return <De3Tf1Sound />;
    case "pe-de3-tf3-xt":
      return <De3Tf3Xt />;
    case "pe-de5-sa12-xt":
      return <De5Sa12Xt />;
    case "pe-de6-tf2-wd":
      return <De6Tf2Wd />;
    case "pe-de6-tf3-wave":
      return <De6Tf3Wave />;
    case "pe-de6-sa2-xt":
      return <De6Sa2Xt />;
    case "pe-extra-tf2-wd":
      return <ExtraTf2Wd />;
    case "pe-extra-tf4-em":
      return <ExtraTf4Em />;
    default:
      return null;
  }
}
