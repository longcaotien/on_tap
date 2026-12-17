import type { ReactNode } from "react";

/* ---------- Văn bản công thức trong SVG (tự động chỉ số dưới / trên) ---------- */
export function F({
  x,
  y,
  s = 14,
  a = "middle",
  fill = "#0f172a",
  bold = false,
  children,
}: {
  x: number;
  y: number;
  s?: number;
  a?: "start" | "middle" | "end";
  fill?: string;
  bold?: boolean;
  children: string;
}) {
  const re = /\^([0-9+\-−]+)|(\d+)|([^\d^]+)/g;
  const parts: ReactNode[] = [];
  let m: RegExpExecArray | null;
  let shift = 0;
  let last = "";
  let k = 0;
  const push = (txt: string, ns: number, size?: number) => {
    const dy = ns - shift;
    shift = ns;
    parts.push(
      <tspan key={k++} dy={dy || undefined} fontSize={size}>
        {txt}
      </tspan>
    );
  };
  while ((m = re.exec(children))) {
    if (m[1]) {
      push(m[1].replace("-", "−"), -s * 0.4, s * 0.7);
      last = "";
    } else if (m[2]) {
      if (/[A-Za-z)\]]$/.test(last)) push(m[2], s * 0.22, s * 0.7);
      else push(m[2], 0, s);
      last = m[2];
    } else {
      push(m[3], 0, s);
      last = m[3];
    }
  }
  return (
    <text
      x={x}
      y={y}
      fontSize={s}
      textAnchor={a}
      fill={fill}
      fontWeight={bold ? 700 : 500}
      fontFamily="'Segoe UI', system-ui, sans-serif"
    >
      {parts}
    </text>
  );
}

/** Nhãn có nền bo tròn */
function Tag({ x, y, text, s = 12, color = "#0f766e", a = "middle" }: { x: number; y: number; text: string; s?: number; color?: string; a?: "start" | "middle" | "end" }) {
  const w = text.replace(/\^/g, "").length * s * 0.56 + 14;
  const rx = a === "middle" ? x - w / 2 : a === "start" ? x : x - w;
  const tx = a === "middle" ? x : a === "start" ? x + 7 : x - 7;
  return (
    <g>
      <rect x={rx} y={y - s - 2} width={w} height={s + 10} rx={8} fill="white" stroke={color} strokeWidth={1.2} opacity={0.96} />
      <F x={tx} y={y + 2} s={s} a={a} fill={color} bold>
        {text}
      </F>
    </g>
  );
}

const Glass = "#64748b";

function Tube({ d }: { d: string }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke="#64748b" strokeWidth={9} />
      <path d={d} stroke="#f1f5f9" strokeWidth={5} />
    </g>
  );
}

/* ============ ĐỒ THỊ (Câu 1) ============ */
/* Vẽ gọn theo tỉ lệ ngang (khung 200×116) để 4 phương án nằm vừa 2 cột,
   không bị phóng to thành 4 khối dọc khó nhìn. */
const GB = { x0: 20, y0: 96, w: 104, h: 78 } as const; // gốc toạ độ, rộng, cao vùng vẽ

const graphPaths: Record<string, string> = {
  // A – n(Cl₂) tăng dần khi áp suất tăng
  A: "M20 92 C 44 84, 82 40, 124 20",
  // B – n(Cl₂) không đổi
  B: "M20 57 L124 57",
  // C – n(Cl₂) giảm dần khi áp suất tăng (đáp án đúng)
  C: "M20 22 C 40 34, 74 78, 124 92",
  // D – có cực đại rồi giảm
  D: "M20 90 C 40 60, 48 20, 70 20 C 94 20, 106 66, 124 90",
};

function Graph({ kind, correct }: { kind: string; correct?: boolean }) {
  const col = correct ? "#059669" : "#2563eb";
  const id = `g-${kind}-${correct ? "c" : "p"}`;
  const { x0, y0, w, h } = GB;
  const right = x0 + w;
  const top = y0 - h;
  return (
    <svg viewBox="0 0 146 116" className="h-auto w-full max-w-[13rem]" role="img" aria-label={`Đồ thị ${kind}`}>
      <defs>
        <marker id={`ar-${id}`} markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
          <path d="M0 0 L7 3.5 L0 7 z" fill="#334155" />
        </marker>
        <pattern id={`gr-${id}`} width="13" height="13" patternUnits="userSpaceOnUse">
          <path d="M13 0H0V13" fill="none" stroke="#e2e8f0" strokeWidth="0.7" />
        </pattern>
      </defs>
      <rect x={x0} y={top} width={w} height={h} fill={`url(#gr-${id})`} />
      <line x1={x0} y1={y0} x2={right + 12} y2={y0} stroke="#334155" strokeWidth="1.4" markerEnd={`url(#ar-${id})`} />
      <line x1={x0} y1={y0} x2={x0} y2={top - 8} stroke="#334155" strokeWidth="1.4" markerEnd={`url(#ar-${id})`} />
      <path d={graphPaths[kind]} fill="none" stroke={col} strokeWidth="2.6" strokeLinecap="round" />
      <text x={right + 11} y={y0 + 14} fontSize="9.5" fontWeight="700" fill="#334155" textAnchor="end" fontFamily="'Segoe UI', system-ui, sans-serif">
        P
      </text>
      <text x={x0 - 4} y={top - 12} fontSize="8.5" fontWeight="700" fill="#334155" textAnchor="start" fontFamily="'Segoe UI', system-ui, sans-serif">
        n(Cl₂)
      </text>
    </svg>
  );
}

/* ============ Phân tử (dạng công thức cấu tạo) ============ */
interface Atom {
  id: string;
  x: number;
  y: number;
  el: string;
  hide?: boolean;
}
type Bond = [string, string, number?, ("wedge" | "dash" | "dots")?];
const ATOM_COLOR: Record<string, string> = { C: "#334155", H: "#64748b", O: "#dc2626", N: "#2563eb", Cl: "#16a34a" };

function Mol({ atoms, bonds, w, h, extra, under }: { atoms: Atom[]; bonds: Bond[]; w: number; h: number; extra?: ReactNode; under?: ReactNode }) {
  const get = (id: string) => atoms.find((a) => a.id === id)!;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto">
      {under}
      {bonds.map(([ai, bi, order = 1, style], i) => {
        const A = get(ai);
        const B = get(bi);
        const dx = B.x - A.x;
        const dy = B.y - A.y;
        const len = Math.hypot(dx, dy);
        const ux = dx / len;
        const uy = dy / len;
        const ra = A.hide ? 0 : 13;
        const rb = B.hide ? 0 : 13;
        const x1 = A.x + ux * ra;
        const y1 = A.y + uy * ra;
        const x2 = B.x - ux * rb;
        const y2 = B.y - uy * rb;
        const px = -uy;
        const py = ux;
        if (style === "wedge") {
          return <polygon key={i} points={`${x1},${y1} ${x2 + px * 6},${y2 + py * 6} ${x2 - px * 6},${y2 - py * 6}`} fill="#334155" />;
        }
        if (style === "dots") {
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#e11d48" strokeWidth={3} strokeDasharray="2 6" strokeLinecap="round" />;
        }
        const offs = order === 1 ? [0] : order === 2 ? [-3.2, 3.2] : [-5, 0, 5];
        return (
          <g key={i}>
            {offs.map((o, j) => (
              <line key={j} x1={x1 + px * o} y1={y1 + py * o} x2={x2 + px * o} y2={y2 + py * o} stroke="#334155" strokeWidth={2.4} strokeLinecap="round" />
            ))}
          </g>
        );
      })}
      {atoms.map((a) =>
        a.hide ? null : (
          <g key={a.id}>
            <circle cx={a.x} cy={a.y} r={13} fill={ATOM_COLOR[a.el] ?? "#334155"} opacity={0.13} />
            <F x={a.x} y={a.y + 6.5} s={a.el.length > 1 ? 16 : 19} fill={ATOM_COLOR[a.el] ?? "#334155"} bold>
              {a.el}
            </F>
          </g>
        )
      )}
      {extra}
    </svg>
  );
}

const A = (id: string, x: number, y: number, el: string, hide?: boolean): Atom => ({ id, x, y, el, hide });

function Q76() {
  const atoms = [
    A("N", 50, 105, "N"), A("C1", 120, 105, "C"), A("C2", 190, 105, "C"), A("C3", 260, 105, "C"), A("H", 330, 105, "H"),
    A("n1", 50, 45, "H"), A("n2", 50, 165, "H"), A("a1", 120, 45, "H"), A("a2", 120, 165, "H"),
    A("b1", 190, 45, "H"), A("b2", 190, 165, "H"), A("O", 260, 45, "O"),
  ];
  const bonds: Bond[] = [
    ["N", "C1"], ["C1", "C2"], ["C2", "C3"], ["C3", "H"], ["N", "n1"], ["N", "n2"], ["C1", "a1"], ["C1", "a2"],
    ["C2", "b1"], ["C2", "b2"], ["C3", "O", 2],
  ];
  const groups: [number, string, string][] = [[50, "NH2", "#2563eb"], [120, "CH2", "#334155"], [190, "CH2", "#334155"], [275, "CHO", "#dc2626"]];
  return (
    <Mol
      atoms={atoms}
      bonds={bonds}
      w={380}
      h={235}
      under={
        <g>
          <rect x={26} y={24} width={48} height={162} rx={14} fill="#dbeafe" opacity={0.55} />
          <rect x={96} y={24} width={48} height={162} rx={14} fill="#f1f5f9" />
          <rect x={166} y={24} width={48} height={162} rx={14} fill="#f1f5f9" />
          <rect x={236} y={24} width={116} height={162} rx={14} fill="#fee2e2" opacity={0.6} />
        </g>
      }
      extra={
        <g>
          {groups.map(([x, t, c]) => (
            <F key={t} x={x} y={218} s={15} fill={c} bold>
              {t}
            </F>
          ))}
        </g>
      }
    />
  );
}

function Diol() {
  const atoms = [
    A("o1", 50, 105, "O"), A("c1", 120, 105, "C"), A("c2", 190, 105, "C"), A("o2", 260, 105, "O"),
    A("h1", 50, 165, "H"), A("h2", 260, 165, "H"),
    A("a", 120, 45, "H"), A("b", 120, 165, "H"), A("c", 190, 45, "H"), A("d", 190, 165, "H"),
  ];
  const bonds: Bond[] = [["o1", "c1"], ["c1", "c2"], ["c2", "o2"], ["o1", "h1"], ["o2", "h2"], ["c1", "a"], ["c1", "b"], ["c2", "c"], ["c2", "d"]];
  return (
    <Mol
      atoms={atoms}
      bonds={bonds}
      w={310}
      h={215}
      extra={
        <g>
          <F x={120} y={200} s={12} fill="#64748b" bold>C-1</F>
          <F x={190} y={200} s={12} fill="#64748b" bold>C-2</F>
        </g>
      }
    />
  );
}

function Benzene() {
  const cx = 150;
  const cy = 105;
  const R = 52;
  const atoms: Atom[] = [];
  const bonds: Bond[] = [];
  for (let k = 0; k < 6; k++) {
    const ang = ((90 + 60 * k) * Math.PI) / 180;
    atoms.push(A(`c${k}`, cx + R * Math.cos(ang), cy - R * Math.sin(ang), "C", true));
    atoms.push(A(`h${k}`, cx + (R + 38) * Math.cos(ang), cy - (R + 38) * Math.sin(ang), "H"));
    bonds.push([`c${k}`, `h${k}`]);
    bonds.push([`c${k}`, `c${(k + 1) % 6}`, k % 2 === 0 ? 2 : 1]);
  }
  return (
    <Mol
      atoms={atoms}
      bonds={bonds}
      w={300}
      h={215}
      extra={
        <F x={cx} y={cy + 6} s={18} fill="#7c3aed" bold>
          C6H6
        </F>
      }
    />
  );
}

function N2() {
  const atoms = [A("a", 105, 70, "N"), A("b", 215, 70, "N")];
  return (
    <Mol
      atoms={atoms}
      bonds={[["a", "b", 3]]}
      w={320}
      h={130}
      extra={
        <g fill="#2563eb">
          <circle cx={76} cy={64} r={2.6} /><circle cx={76} cy={76} r={2.6} />
          <circle cx={244} cy={64} r={2.6} /><circle cx={244} cy={76} r={2.6} />
          <F x={160} y={116} s={12} fill="#475569" bold>1 liên kết σ + 2 liên kết π · E ≈ 945 kJ/mol</F>
        </g>
      }
    />
  );
}

function NH3() {
  const atoms = [A("n", 170, 70, "N"), A("h1", 85, 150, "H"), A("h2", 255, 150, "H"), A("h3", 185, 185, "H")];
  const bonds: Bond[] = [["n", "h1"], ["n", "h2"], ["n", "h3", 1, "wedge"]];
  return (
    <Mol
      atoms={atoms}
      bonds={bonds}
      w={340}
      h={225}
      under={<path d="M85 150 L170 70 L255 150 L185 185 Z" fill="#dcfce7" opacity={0.55} stroke="#16a34a" strokeDasharray="4 4" />}
      extra={
        <g>
          <circle cx={163} cy={38} r={3} fill="#2563eb" />
          <circle cx={177} cy={38} r={3} fill="#2563eb" />
          <Tag x={95} y={42} text="cặp e riêng" s={11} color="#2563eb" />
          <F x={170} y={208} s={12} fill="#475569" bold>Hình chóp tam giác · góc HNH ≈ 107°</F>
        </g>
      }
    />
  );
}

function HBond() {
  const atoms = [
    A("n1", 70, 90, "N"), A("p1", 70, 30, "H"), A("p2", 70, 150, "H"), A("p3", 20, 90, "H"),
    A("n2", 270, 90, "N"), A("q1", 175, 90, "H"), A("q2", 310, 40, "H"), A("q3", 310, 140, "H"),
  ];
  const bonds: Bond[] = [["n1", "p1"], ["n1", "p2"], ["n1", "p3"], ["n2", "q1"], ["n2", "q2"], ["n2", "q3"], ["q1", "n1", 1, "dots"]];
  return (
    <Mol
      atoms={atoms}
      bonds={bonds}
      w={340}
      h={190}
      extra={
        <g>
          <circle cx={96} cy={84} r={2.8} fill="#2563eb" />
          <circle cx={96} cy={96} r={2.8} fill="#2563eb" />
          <Tag x={135} y={134} text="liên kết hydrogen" s={11} color="#e11d48" />
          <F x={175} y={70} s={11} fill="#e11d48" bold>δ+</F>
          <F x={270} y={66} s={11} fill="#2563eb" bold>δ−</F>
          <F x={70} y={66} s={11} fill="#2563eb" bold>δ−</F>
        </g>
      }
    />
  );
}

/* ============ Thí nghiệm nến trong bình N2 (Câu 17) ============ */
function JarShape({ x, fill, children, label }: { x: number; fill: string; children: ReactNode; label: ReactNode }) {
  return (
    <g transform={`translate(${x},0)`}>
      <path d="M62 80 L62 94 Q38 106 38 134 L38 222 Q38 244 60 244 L140 244 Q162 244 162 222 L162 134 Q162 106 138 94 L138 80 Z" fill={fill} stroke={Glass} strokeWidth={3} />
      <path d="M52 130 L52 220" stroke="white" strokeWidth={5} strokeLinecap="round" opacity={0.6} />
      <rect x={52} y={54} width={96} height={28} rx={6} fill="#b45309" stroke="#78350f" strokeWidth={2} />
      <rect x={58} y={60} width={84} height={5} rx={2} fill="#d97706" opacity={0.7} />
      <rect x={90} y={176} width={20} height={68} fill="#fef3c7" stroke="#d97706" strokeWidth={1.5} />
      {children}
      {label}
    </g>
  );
}

function Candle() {
  return (
    <svg viewBox="0 0 470 300" className="mx-auto h-auto w-full max-w-[26rem]">
      <defs>
        <radialGradient id="flame" cx="50%" cy="70%" r="60%">
          <stop offset="0" stopColor="#fef08a" />
          <stop offset="0.6" stopColor="#fb923c" />
          <stop offset="1" stopColor="#ef4444" />
        </radialGradient>
        <radialGradient id="glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#fde68a" stopOpacity="0.8" />
          <stop offset="1" stopColor="#fde68a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <JarShape x={10} fill="#e0f2fe" label={<Tag x={100} y={275} text="Nến cháy trong không khí" s={12} color="#ea580c" />}>
        <circle cx={100} cy={160} r={38} fill="url(#glow)" />
        <line x1={100} y1={176} x2={100} y2={164} stroke="#1f2937" strokeWidth={2.5} />
        <path d="M100 124 C 86 146 86 160 100 170 C 114 160 114 146 100 124 Z" fill="url(#flame)" />
        <path d="M100 148 C 95 156 95 162 100 166 C 105 162 105 156 100 148 Z" fill="#fef9c3" />
      </JarShape>
      <g>
        <path d="M195 160 L255 160" stroke="#0f766e" strokeWidth={5} markerEnd="url(#ah)" />
        <defs>
          <marker id="ah" markerWidth="8" markerHeight="8" refX="2" refY="4" orient="auto">
            <path d="M0 0 L8 4 L0 8z" fill="#0f766e" />
          </marker>
        </defs>
        <Tag x={225} y={140} text="Bơm" s={12} />
        <F x={225} y={186} s={15} fill="#7c3aed" bold>N2</F>
      </g>
      <JarShape x={260} fill="#ede9fe" label={<Tag x={100} y={275} text="Nến tắt trong N2" s={12} color="#475569" />}>
        <line x1={100} y1={176} x2={100} y2={164} stroke="#1f2937" strokeWidth={2.5} />
        <path d="M100 162 q-10 -14 0 -28 t0 -28 t0 -26" fill="none" stroke="#94a3b8" strokeWidth={3.5} strokeLinecap="round" opacity={0.8} />
        <F x={62} y={170} s={13} fill="#7c3aed" bold>N2</F>
        <F x={138} y={196} s={13} fill="#7c3aed" bold>N2</F>
        <F x={64} y={206} s={13} fill="#7c3aed" bold>N2</F>
      </JarShape>
    </svg>
  );
}

/* ============ Đài phun NH3 (Câu 27) ============ */
function Fountain() {
  const flask = "M248 190 L248 152 A66 66 0 1 1 272 152 L272 190 Z";
  return (
    <svg viewBox="0 0 520 350" className="mx-auto h-auto w-full max-w-[26rem]">
      <defs>
        <clipPath id="fl-clip">
          <path d={flask} />
        </clipPath>
        <linearGradient id="fl-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#bae6fd" />
          <stop offset="1" stopColor="#7dd3fc" />
        </linearGradient>
      </defs>
      {/* giá đỡ */}
      <rect x={20} y={318} width={130} height={14} rx={4} fill="#475569" />
      <rect x={66} y={60} width={10} height={260} fill="#64748b" />
      <rect x={70} y={170} width={150} height={8} rx={3} fill="#334155" />
      <ellipse cx={260} cy={174} rx={22} ry={8} fill="none" stroke="#334155" strokeWidth={5} />
      {/* bình cầu */}
      <path d={flask} fill="#ecfeff" stroke="#475569" strokeWidth={3} />
      <g clipPath="url(#fl-clip)">
        <rect x={190} y={122} width={140} height={90} fill="#f9a8d4" opacity={0.75} />
        <g fill="none" stroke="#ec4899" strokeWidth={3.2} strokeLinecap="round">
          <path d="M260 124 C 260 90 258 60 260 38" />
          <path d="M260 124 C 252 86 236 62 222 66" />
          <path d="M260 124 C 268 86 284 62 298 66" />
          <path d="M260 124 C 250 100 226 92 212 100" />
          <path d="M260 124 C 270 100 294 92 308 100" />
        </g>
        <g fill="#ec4899">
          <circle cx={260} cy={32} r={3.5} /><circle cx={222} cy={72} r={3.2} /><circle cx={298} cy={72} r={3.2} />
          <circle cx={208} cy={104} r={3} /><circle cx={312} cy={104} r={3} />
          <circle cx={246} cy={50} r={2.4} /><circle cx={275} cy={52} r={2.4} />
        </g>
      </g>
      <path d="M232 70 q-10 -14 6 -20" fill="none" stroke="#94a3b8" strokeWidth={2} strokeDasharray="3 4" />
      {/* nút cao su & ống */}
      <polygon points="246,190 274,190 270,208 250,208" fill="#b45309" stroke="#78350f" strokeWidth={2} />
      <rect x={256} y={120} width={8} height={176} rx={3} fill="#f8fafc" stroke="#64748b" strokeWidth={2} />
      {/* cốc nước */}
      <path d="M176 238 L176 298 Q176 312 190 312 L330 312 Q344 312 344 298 L344 238" fill="rgba(186,230,253,0.25)" stroke="#475569" strokeWidth={3} />
      <rect x={178} y={256} width={164} height={54} rx={6} fill="url(#fl-water)" opacity={0.8} />
      <path d="M178 256 q20 -5 40 0 t40 0 t40 0 t40 0" fill="none" stroke="#38bdf8" strokeWidth={2} />
      <rect x={256} y={120} width={8} height={160} fill="#f8fafc" stroke="#64748b" strokeWidth={2} />
      {/* nhãn */}
      <Tag x={120} y={56} text="Khí NH3" s={13} color="#059669" a="start" />
      <path d="M185 52 L215 70" stroke="#059669" strokeWidth={1.6} />
      <Tag x={356} y={110} text="Nước phun lên, hóa hồng" s={12} color="#db2777" a="start" />
      <path d="M356 104 L300 92" stroke="#db2777" strokeWidth={1.6} />
      <Tag x={355} y={290} text="H2O + phenolphthalein" s={12} color="#0369a1" a="start" />
      <path d="M355 284 L330 280" stroke="#0369a1" strokeWidth={1.6} />
      <text x="262" y="338" textAnchor="middle" fontSize="11" fill="#64748b" fontFamily="sans-serif">
        Thí nghiệm "đài phun" ammonia
      </text>
    </svg>
  );
}

/* ============ Phú dưỡng (Câu 39) ============ */
function Fish({ x, y, r = 0 }: { x: number; y: number; r?: number }) {
  return (
    <g transform={`translate(${x},${y}) rotate(${r})`}>
      <ellipse cx={0} cy={0} rx={22} ry={9} fill="#e2e8f0" stroke="#64748b" strokeWidth={1.5} />
      <polygon points="20,0 36,-9 36,9" fill="#cbd5e1" stroke="#64748b" strokeWidth={1.5} />
      <path d="M-12 -3 l5 5 M-7 -3 l-5 5" stroke="#334155" strokeWidth={1.8} />
    </g>
  );
}

function Eutro() {
  const blobs = [215, 245, 280, 315, 350, 385, 420, 455, 490];
  return (
    <svg viewBox="0 0 560 310" className="mx-auto h-auto w-full max-w-[27rem]">
      <defs>
        <linearGradient id="eu-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#bae6fd" />
          <stop offset="1" stopColor="#f0f9ff" />
        </linearGradient>
        <linearGradient id="eu-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#84cc16" stopOpacity="0.85" />
          <stop offset="0.35" stopColor="#4d7c0f" />
          <stop offset="1" stopColor="#14532d" />
        </linearGradient>
        <marker id="eu-ah" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
          <path d="M0 0 L8 4 L0 8z" fill="#b45309" />
        </marker>
      </defs>
      <rect width={560} height={310} fill="url(#eu-sky)" />
      <circle cx={505} cy={42} r={22} fill="#fde047" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <line key={a} x1={505 + 28 * Math.cos((a * Math.PI) / 180)} y1={42 + 28 * Math.sin((a * Math.PI) / 180)} x2={505 + 38 * Math.cos((a * Math.PI) / 180)} y2={42 + 38 * Math.sin((a * Math.PI) / 180)} stroke="#facc15" strokeWidth={3} strokeLinecap="round" />
      ))}
      <path d="M0 130 Q90 92 190 128 T360 126 T560 132 L560 150 L0 150Z" fill="#bbf7d0" />
      {/* đồng ruộng */}
      <rect x={0} y={148} width={172} height={162} fill="#a16207" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <path d={`M0 ${166 + i * 34} L172 ${166 + i * 34}`} stroke="#713f12" strokeWidth={2} />
          {[14, 40, 66, 92, 118, 144].map((x) => (
            <path key={x} d={`M${x} ${164 + i * 34} q-6 -12 0 -18 q6 6 0 18 M${x} ${164 + i * 34} q8 -8 14 -6`} fill="#22c55e" stroke="#15803d" strokeWidth={1.2} />
          ))}
        </g>
      ))}
      <Tag x={86} y={140} text="Bón phân dư (N, P)" s={11} color="#92400e" />
      {/* nước chảy từ ruộng ra ao */}
      <path d="M150 200 C 175 200 175 170 205 168" fill="none" stroke="#b45309" strokeWidth={4} strokeDasharray="7 5" markerEnd="url(#eu-ah)" />
      <Tag x={168} y={226} text="NO3^- , PO4^3-" s={11} color="#b45309" />
      {/* ao */}
      <path d="M172 158 L560 158 L560 310 L172 310 Z" fill="url(#eu-water)" />
      <path d="M172 158 q20 -4 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" fill="none" stroke="#bef264" strokeWidth={2} />
      {/* lớp tảo */}
      <path d="M200 160 Q220 140 250 150 T320 146 T400 150 T470 144 T545 156 L545 166 Q500 176 450 168 T340 170 T250 170 T205 168 Z" fill="#65a30d" stroke="#3f6212" strokeWidth={2} />
      {blobs.map((x, i) => (
        <circle key={x} cx={x} cy={158 + (i % 2) * 3} r={7 + (i % 3)} fill="#84cc16" stroke="#4d7c0f" strokeWidth={1.2} />
      ))}
      <Tag x={365} y={134} text="Tảo nở hoa phủ kín mặt nước" s={12} color="#3f6212" />
      {/* ánh sáng bị chắn */}
      <g stroke="#facc15" strokeWidth={2.4} strokeDasharray="5 5">
        <line x1={460} y1={84} x2={440} y2={140} />
        <line x1={490} y1={80} x2={480} y2={140} />
      </g>
      <text x="470" y="72" fontSize="11" textAnchor="middle" fill="#a16207" fontFamily="sans-serif" fontWeight="600">ánh sáng bị chắn</text>
      {/* oxygen & bong bóng */}
      <g fill="none" stroke="#bae6fd" strokeWidth={1.5}>
        <circle cx={300} cy={215} r={5} /><circle cx={310} cy={198} r={3.5} /><circle cx={296} cy={185} r={2.5} />
      </g>
      <Tag x={290} y={238} text="O2 giảm mạnh" s={12} color="#0369a1" />
      {/* cá chết */}
      <Fish x={410} y={232} r={180} />
      <Fish x={480} y={268} r={175} />
      <Tag x={430} y={296} text="Cá, tôm chết hàng loạt" s={12} color="#be123c" />
      {/* vi khuẩn */}
      {[[230, 270], [245, 285], [262, 272], [215, 288], [352, 280]].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx={6} ry={3} fill="#fcd34d" transform={`rotate(${i * 30} ${x} ${y})`} />
      ))}
      <Tag x={254} y={304} text="Vi khuẩn phân hủy tảo chết" s={11} color="#92400e" />
    </svg>
  );
}

/* ============ Bình làm khô SO2 (Câu 47) ============ */
function Dry() {
  const grains: [number, number][] = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) grains.push([92 + c * 11 + (r % 2) * 5, 232 - r * 11]);
  return (
    <svg viewBox="0 0 560 330" className="mx-auto h-auto w-full max-w-[27rem]">
      <defs>
        <marker id="dr-ah" markerWidth="9" markerHeight="9" refX="4" refY="4.5" orient="auto">
          <path d="M0 0 L9 4.5 L0 9z" fill="#ea580c" />
        </marker>
      </defs>
      {/* bình làm khô */}
      <path d="M118 128 L118 148 Q80 158 80 192 L80 262 Q80 282 100 282 L190 282 Q210 282 210 262 L210 192 Q210 158 172 148 L172 128 Z" fill="#fefce8" stroke={Glass} strokeWidth={3} />
      <rect x={106} y={104} width={80} height={26} rx={5} fill="#b45309" stroke="#78350f" strokeWidth={2} />
      {grains.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={4.5} fill="#e2e8f0" stroke="#64748b" strokeWidth={1} />
      ))}
      {/* bình thu */}
      <path d="M360 128 L360 148 Q322 158 322 192 L322 262 Q322 282 342 282 L432 282 Q452 282 452 262 L452 192 Q452 158 414 148 L414 128 Z" fill="#fef9c3" fillOpacity={0.6} stroke={Glass} strokeWidth={3} />
      <rect x={348} y={104} width={80} height={26} rx={5} fill="#b45309" stroke="#78350f" strokeWidth={2} />
      {/* ống dẫn */}
      <Tube d="M30 78 H132 V250" />
      <Tube d="M166 120 V78 H368 V262" />
      <Tube d="M408 120 V78 H520" />
      <path d="M40 78 H100" stroke="#ea580c" strokeWidth={3} markerEnd="url(#dr-ah)" />
      <path d="M440 78 H494" stroke="#ea580c" strokeWidth={3} markerEnd="url(#dr-ah)" />
      <path d="M236 78 H296" stroke="#ea580c" strokeWidth={3} markerEnd="url(#dr-ah)" />
      {/* nhãn */}
      <Tag x={30} y={50} text="Khí SO2 và hơi nước" s={13} color="#b45309" a="start" />
      <Tag x={470} y={50} text="Khí SO2 khô" s={13} color="#059669" a="end" />
      <Tag x={20} y={232} text="Chất T (rắn, dạng hạt)" s={12} color="#475569" a="start" />
      <path d="M142 228 L100 232" stroke="#475569" strokeWidth={1.4} />
      <Tag x={145} y={314} text="Bình làm khô" s={12} color="#0369a1" />
      <Tag x={387} y={314} text="Bình thu khí (đẩy không khí)" s={12} color="#0369a1" />
    </svg>
  );
}

/* ============ Khung & Bộ chọn hình ============ */
const registry: Record<string, { node: ReactNode; caption: string }> = {
  candle: { node: <Candle />, caption: "Hình 1 – Thí nghiệm nến cháy trong bình khí nitrogen" },
  fountain: { node: <Fountain />, caption: "Hình 2 – Thí nghiệm tính tan và tính base của ammonia" },
  eutro: { node: <Eutro />, caption: "Hình 3 – Hiện tượng phú dưỡng ở ao, hồ" },
  dry: { node: <Dry />, caption: "Hình 4 – Làm khô khí SO₂ và thu khí" },
  q76: { node: <Q76 />, caption: "Công thức cấu tạo đầy đủ của hợp chất" },
  diol: { node: <Diol />, caption: "Ethane-1,2-diol: HO–CH₂–CH₂–OH" },
  benzene: { node: <Benzene />, caption: "Benzene C₆H₆ → công thức đơn giản nhất CH" },
  n2: { node: <N2 />, caption: "Phân tử N₂: N≡N" },
  nh3: { node: <NH3 />, caption: "Cấu trúc hình học của NH₃" },
  hbond: { node: <HBond />, caption: "Liên kết hydrogen giữa các phân tử NH₃" },
};

export function Figure({ id, compact = false, correct = false }: { id: string; compact?: boolean; correct?: boolean }) {
  if (id.startsWith("graph:")) {
    const kind = id.split(":")[1];
    return (
      <span className={`flex flex-col items-center gap-1 ${correct ? "mt-3" : ""}`}>
        <Graph kind={kind} correct={correct} />
        {correct && <span className="text-xs font-semibold text-emerald-700">Đồ thị đúng: {kind}</span>}
      </span>
    );
  }
  const f = registry[id];
  if (!f) return null;
  const small = ["q76", "diol", "benzene", "n2", "nh3", "hbond"].includes(id);
  return (
    <figure className={`fig-paper mx-auto rounded-xl border border-teal-200 p-2.5 sm:rounded-2xl sm:p-4 ${small ? "max-w-sm" : "max-w-2xl"} ${compact ? "" : "my-3"}`}>
      {f.node}
      <figcaption className="mt-1 text-center text-xs font-medium text-slate-500">
        {f.caption} <span className="text-teal-600">· vẽ lại bằng SVG</span>
      </figcaption>
    </figure>
  );
}
