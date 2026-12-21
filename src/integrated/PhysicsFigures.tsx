// Original vector study illustrations from on_tn_ly, integrated in the unified practice view.
function makeWavePath(
  start: number,
  end: number,
  center: number,
  amplitude: number,
  period: number,
  shape: "cos" | "sin",
) {
  const points: string[] = [];
  const step = 3;
  for (let x = start; x <= end; x += step) {
    const phase = ((x - start) / period) * Math.PI * 2;
    const offset = shape === "cos" ? Math.cos(phase) : Math.sin(phase);
    const y = center - amplitude * offset;
    points.push(`${x === start ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return points.join(" ");
}

function WaveDistanceVisual() {
  const left = 88;
  const right = 710;
  const axisY = 148;
  const path = makeWavePath(left, right, axisY, 55, (right - left) / 3, "cos");
  const xTicks = [0, 25, 50, 75, 100, 125, 150];
  const yTicks = [6, 4, 2, 0, -2, -4, -6];

  return (
    <figure className="question-visual graph-visual">
      <div className="visual-heading">
        <span>HÌNH 8.1</span>
        <span>Li độ theo quãng đường</span>
      </div>
      <div className="visual-body">
      <svg viewBox="0 0 760 290" role="img" aria-label="Đồ thị li độ theo quãng đường, biên độ 5 xentimét và bước sóng 50 xentimét">
        <defs>
          <marker id="distance-arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0 0 8 4 0 8" fill="none" stroke="#607089" strokeWidth="1.5" />
          </marker>
        </defs>
        {yTicks.map((value) => {
          const y = axisY - value * 11;
          return <g key={`yt-${value}`}><line className="graph-grid-line" x1={left} y1={y} x2={right} y2={y} /><text className="graph-label graph-label--y" x={left - 18} y={y + 4}>{value}</text></g>;
        })}
        {xTicks.map((value) => {
          const x = left + (value / 150) * (right - left);
          return <g key={`xt-${value}`}><line className="graph-grid-line graph-grid-line--vertical" x1={x} y1="82" x2={x} y2="223" /><line className="graph-tick" x1={x} y1={axisY - 4} x2={x} y2={axisY + 4} /><text className="graph-label" x={x} y={axisY + 24} textAnchor="middle">{value}</text></g>;
        })}
        <line className="graph-axis" x1={left} y1={axisY} x2={right + 20} y2={axisY} markerEnd="url(#distance-arrow)" />
        <line className="graph-axis" x1={left} y1="226" x2={left} y2="42" markerEnd="url(#distance-arrow)" />
        <path className="graph-wave" d={path} />
        <text className="graph-axis-title" x="24" y="36">Li độ (cm)</text>
        <text className="graph-axis-title" x="592" y="250">Quãng đường (cm)</text>
        <line className="direction-arrow" x1="340" y1="41" x2="620" y2="41" markerEnd="url(#distance-arrow)" />
        <text className="graph-direction" x="480" y="28" textAnchor="middle">Hướng truyền sóng</text>
      </svg>
      </div>
      <figcaption>Hai đỉnh liên tiếp cách nhau một bước sóng.</figcaption>
    </figure>
  );
}

function WaveTimeVisual() {
  const left = 86;
  const right = 708;
  const axisY = 143;
  const path = makeWavePath(left, right, axisY, 55, right - left, "sin");
  const timeTicks = ["0", "0,25", "0,5", "0,75", "1,0"];

  return (
    <figure className="question-visual graph-visual">
      <div className="visual-heading">
        <span>HÌNH 8.2</span>
        <span>Li độ theo thời gian</span>
      </div>
      <div className="visual-body">
      <svg viewBox="0 0 760 280" role="img" aria-label="Đồ thị li độ theo thời gian, biên độ 5 xentimét và chu kì 1 giây">
        <defs>
          <marker id="time-arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0 0 8 4 0 8" fill="none" stroke="#607089" strokeWidth="1.5" />
          </marker>
        </defs>
        {[5, 0, -5].map((value) => {
          const y = axisY - value * 11;
          return <g key={`yt-${value}`}><line className="graph-grid-line" x1={left} y1={y} x2={right} y2={y} /><text className="graph-label graph-label--y" x={left - 18} y={y + 4}>{value}</text></g>;
        })}
        {timeTicks.map((value, index) => {
          const x = left + (index / 4) * (right - left);
          return <g key={`tt-${value}`}><line className="graph-grid-line graph-grid-line--vertical" x1={x} y1="70" x2={x} y2="220" /><line className="graph-tick" x1={x} y1={axisY - 4} x2={x} y2={axisY + 4} /><text className="graph-label" x={x} y={axisY + 24} textAnchor="middle">{value}</text></g>;
        })}
        <line className="graph-axis" x1={left} y1={axisY} x2={right + 20} y2={axisY} markerEnd="url(#time-arrow)" />
        <line className="graph-axis" x1={left} y1="224" x2={left} y2="38" markerEnd="url(#time-arrow)" />
        <path className="graph-wave" d={path} />
        <text className="graph-axis-title" x="26" y="34">Li độ (cm)</text>
        <text className="graph-axis-title" x="610" y="239">Thời gian (s)</text>
      </svg>
      </div>
      <figcaption>Một chu kì hoàn chỉnh ứng với khoảng thời gian từ 0 đến 1 giây.</figcaption>
    </figure>
  );
}

function SpectrumVisual() {
  const regions = ["Tia gamma", "Tia X", "A", "Ánh sáng nhìn thấy", "B", "Sóng vô tuyến"];
  return (
    <figure className="question-visual spectrum-visual">
      <div className="visual-heading">
        <span>THANG SÓNG ĐIỆN TỪ</span>
        <span>theo bước sóng tăng dần</span>
      </div>
      <div className="spectrum-row" role="img" aria-label="Theo bước sóng tăng dần: tia gamma, tia X, A, ánh sáng nhìn thấy, B, sóng vô tuyến">
        {regions.map((region, index) => (
          <div className={`spectrum-cell ${index === 2 || index === 4 ? "spectrum-cell--unknown" : ""}`} key={region}>
            <span>{region}</span>
            {index === 3 && <i className="visible-spectrum" aria-hidden="true" />}
          </div>
        ))}
      </div>
      <div className="spectrum-scale"><span>Bước sóng ngắn</span><span className="scale-line" aria-hidden="true" /><span>Bước sóng dài</span></div>
      <figcaption>A và B là hai vùng bức xạ cần nhận diện trong phổ điện từ.</figcaption>
    </figure>
  );
}

function RoverVisual() {
  return (
    <figure className="question-visual rover-visual">
      <div className="visual-heading"><span>LIÊN LẠC KHÔNG GIAN</span><span>Sóng vô tuyến</span></div>
      <div className="visual-body">
      <svg viewBox="0 0 720 300" role="img" aria-label="Minh họa xe tự hành khám phá bề mặt Sao Hỏa">
        <defs>
          <linearGradient id="mars-sky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#d6aa82" /><stop offset="1" stopColor="#f0c28d" /></linearGradient>
          <linearGradient id="mars-ground" x1="0" x2="1"><stop offset="0" stopColor="#9c573e" /><stop offset="1" stopColor="#c77c4f" /></linearGradient>
        </defs>
        <rect width="720" height="300" rx="14" fill="url(#mars-sky)" />
        <circle cx="590" cy="62" r="28" fill="#f4d5a4" opacity=".75" />
        <path d="M0 202 84 151l74 42 97-77 99 84 104-92 107 82 91-50 64 31v129H0Z" fill="#b4765a" opacity=".72" />
        <path d="M0 230 130 194l92 31 115-51 119 53 109-42 155 39v76H0Z" fill="url(#mars-ground)" />
        <path d="M0 268c144-26 216 6 341-4s243-31 379 2v34H0Z" fill="#7a493b" opacity=".55" />
        <g className="rover-drawing" stroke="#364354" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M284 202h193l27 43H263Z" fill="#d6d7cc" />
          <path d="M314 202v-47h128v47" fill="#f0eee1" />
          <path d="M328 155v-31h82l32 31" fill="#c9d0cf" />
          <path d="M371 124V83l35-19" fill="none" />
          <circle cx="407" cy="62" r="8" fill="#f0eee1" />
          <path d="M316 164h-69v32h68M442 166h71v28h-71" fill="#6b90a5" />
          <path d="M251 174h-29v14h29M513 176h27v13h-27" fill="none" />
          <path d="M291 204 270 239M469 204l29 35" fill="none" />
          <circle cx="290" cy="248" r="24" fill="#27313c" />
          <circle cx="374" cy="251" r="24" fill="#27313c" />
          <circle cx="484" cy="249" r="24" fill="#27313c" />
          <circle cx="290" cy="248" r="8" fill="#a9a99b" stroke="none" />
          <circle cx="374" cy="251" r="8" fill="#a9a99b" stroke="none" />
          <circle cx="484" cy="249" r="8" fill="#a9a99b" stroke="none" />
        </g>
        <path d="M414 67c48-44 115-46 174-20" fill="none" stroke="#fff2d2" strokeWidth="2" strokeDasharray="5 8" opacity=".8" />
      </svg>
      </div>
      <figcaption>Tín hiệu điều khiển được gửi qua khoảng không gian giữa Trái Đất và Sao Hỏa.</figcaption>
    </figure>
  );
}

export function PhysicsFigure({ visual }: { visual: string }) {
  if (visual === "wave-distance") return <WaveDistanceVisual />;
  if (visual === "wave-time") return <WaveTimeVisual />;
  if (visual === "spectrum") return <SpectrumVisual />;
  return <RoverVisual />;
}

