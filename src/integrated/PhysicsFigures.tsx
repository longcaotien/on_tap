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

function CircleProjectionVisual() {
  return (
    <figure className="question-visual graph-visual">
      <div className="visual-heading">
        <span>HÌNH MINH HỌA</span>
        <span>Liên hệ chuyển động tròn đều &amp; DĐĐH</span>
      </div>
      <div className="visual-body">
        <svg viewBox="0 0 420 300" role="img" aria-label="Vòng tròn lượng giác bán kính A với chất điểm M quay ngược chiều kim đồng hồ và hình chiếu P trên trục Ox">
          <defs>
            <marker id="proj-arrow" markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
              <path d="M0 0 7 3.5 0 7" fill="none" stroke="#607089" strokeWidth="1.5" />
            </marker>
          </defs>
          <circle cx="205" cy="152" r="108" fill="none" stroke="#47637f" strokeWidth="2.2" />
          <line className="graph-axis" x1="65" y1="152" x2="358" y2="152" markerEnd="url(#proj-arrow)" />
          <line className="graph-axis" x1="205" y1="274" x2="205" y2="28" markerEnd="url(#proj-arrow)" />
          <line x1="205" y1="152" x2="269" y2="65" stroke="#c96852" strokeWidth="2.2" />
          <line x1="205" y1="152" x2="298" y2="98" stroke="#6a89a7" strokeWidth="1.4" strokeDasharray="4 4" />
          <line x1="269" y1="65" x2="269" y2="152" stroke="#c96852" strokeWidth="1.6" strokeDasharray="5 4" />
          <path d="M242 152a37 37 0 0 0-5-19" fill="none" stroke="#6a89a7" strokeWidth="1.6" />
          <path d="M250 126a52 52 0 0 0-14-16" fill="none" stroke="#c96852" strokeWidth="1.6" />
          <path d="M326 118a132 132 0 0 0-12-26" fill="none" stroke="#567996" strokeWidth="1.8" markerEnd="url(#proj-arrow)" />
          <circle cx="269" cy="65" r="4.5" fill="#c96852" />
          <circle cx="298" cy="98" r="4" fill="#6a89a7" />
          <circle cx="269" cy="152" r="4.5" fill="#3a6b49" />
          <text className="graph-label" x="275" y="57" fill="#b45540" fontWeight="700">M</text>
          <text className="graph-label" x="307" y="96">M₀</text>
          <text className="graph-label" x="269" y="174" textAnchor="middle" fill="#3a6b49" fontWeight="700">P</text>
          <text className="graph-label" x="192" y="170">O</text>
          <text className="graph-label" x="78" y="143">−A</text>
          <text className="graph-label" x="323" y="143">A</text>
          <text className="graph-axis-title" x="364" y="156">x</text>
          <text className="graph-label" x="249" y="142">φ</text>
          <text className="graph-label" x="225" y="106" fill="#c96852">ωt</text>
          <text className="graph-label" x="336" y="96" fill="#567996">ω</text>
          <line x1="205" y1="186" x2="269" y2="186" stroke="#c96852" strokeWidth="1.4" />
          <text className="graph-label" x="237" y="204" textAnchor="middle" fill="#c96852">x</text>
        </svg>
      </div>
      <figcaption>Hình chiếu P của chất điểm M chuyển động tròn đều lên đường kính nằm ngang dao động điều hòa.</figcaption>
    </figure>
  );
}

function XtGraph1Visual() {
  const left = 84;
  const right = 688;
  const axisY = 140;
  const periodPx = 420;
  const path = makeWavePath(left, right, axisY, 72, periodPx, "sin");
  const ticks = [
    { label: "0,5", x: left + periodPx * 0.25, yVal: 2 },
    { label: "1,5", x: left + periodPx * 0.75, yVal: -2 },
    { label: "2,5", x: left + periodPx * 1.25, yVal: 2 },
  ];

  return (
    <figure className="question-visual graph-visual">
      <div className="visual-heading">
        <span>ĐỒ THỊ LI ĐỘ – THỜI GIAN</span>
        <span>Câu 4 (Đúng – Sai)</span>
      </div>
      <div className="visual-body">
        <svg viewBox="0 0 740 270" role="img" aria-label="Đồ thị li độ theo thời gian dạng hình sin qua gốc tọa độ, đạt cực đại 2 cm tại 0,5 s và 2,5 s, cực tiểu -2 cm tại 1,5 s">
          <defs>
            <marker id="xt1-arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0 0 8 4 0 8" fill="none" stroke="#607089" strokeWidth="1.5" />
            </marker>
          </defs>
          <line className="graph-grid-line" x1={left} y1={axisY - 72} x2={right} y2={axisY - 72} />
          <line className="graph-grid-line" x1={left} y1={axisY + 72} x2={right} y2={axisY + 72} />
          {ticks.map((tk) => (
            <g key={tk.label}>
              <line className="graph-grid-line graph-grid-line--vertical" x1={tk.x} y1={axisY} x2={tk.x} y2={axisY - (tk.yVal > 0 ? 72 : -72)} />
              <circle cx={tk.x} cy={axisY - (tk.yVal > 0 ? 72 : -72)} r="4" fill="#3a6b49" />
              <text className="graph-label" x={tk.x} y={tk.yVal > 0 ? axisY + 23 : axisY - 12} textAnchor="middle">{tk.label}</text>
            </g>
          ))}
          <text className="graph-label graph-label--y" x={left - 18} y={axisY - 68}>2</text>
          <text className="graph-label graph-label--y" x={left - 18} y={axisY + 6}>0</text>
          <text className="graph-label graph-label--y" x={left - 18} y={axisY + 76}>−2</text>
          <line className="graph-axis" x1={left} y1={axisY} x2={right + 22} y2={axisY} markerEnd="url(#xt1-arrow)" />
          <line className="graph-axis" x1={left} y1="238" x2={left} y2="34" markerEnd="url(#xt1-arrow)" />
          <path className="graph-wave" d={path} />
          <text className="graph-axis-title" x="28" y="34">x (cm)</text>
          <text className="graph-axis-title" x="666" y="128">t (s)</text>
        </svg>
      </div>
      <figcaption>Vật đi qua gốc tọa độ lúc t = 0 theo chiều dương.</figcaption>
    </figure>
  );
}

function XtGraph2Visual() {
  const left = 84;
  const right = 684;
  const axisY = 140;
  const periodPx = 400;
  const path = makeWavePath(left, right, axisY, 76, periodPx, "cos");
  const ticks = [1, 2, 3, 4, 5];

  return (
    <figure className="question-visual graph-visual">
      <div className="visual-heading">
        <span>ĐỒ THỊ LI ĐỘ – THỜI GIAN</span>
        <span>Câu 5 (Đúng – Sai)</span>
      </div>
      <div className="visual-body">
        <svg viewBox="0 0 740 270" role="img" aria-label="Đồ thị li độ theo thời gian dạng cos, tại t=0 đạt 10 cm, qua 0 tại 1 s và 3 s, đạt -10 cm tại 2 s, đạt 10 cm tại 4 s">
          <defs>
            <marker id="xt2-arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0 0 8 4 0 8" fill="none" stroke="#607089" strokeWidth="1.5" />
            </marker>
          </defs>
          <line className="graph-grid-line" x1={left} y1={axisY - 76} x2={left + periodPx} y2={axisY - 76} />
          <line className="graph-grid-line" x1={left} y1={axisY + 76} x2={left + periodPx * 1.5} y2={axisY + 76} />
          <line className="graph-grid-line graph-grid-line--vertical" x1={left + periodPx * 0.5} y1={axisY} x2={left + periodPx * 0.5} y2={axisY + 76} />
          <line className="graph-grid-line graph-grid-line--vertical" x1={left + periodPx} y1={axisY} x2={left + periodPx} y2={axisY - 76} />
          {ticks.map((t) => {
            const x = left + (t / 4) * periodPx;
            return <text key={t} className="graph-label" x={x} y={t === 2 ? axisY - 12 : axisY + 24} textAnchor="middle">{t}</text>;
          })}
          <text className="graph-label graph-label--y" x={left - 18} y={axisY - 72}>10</text>
          <text className="graph-label graph-label--y" x={left - 18} y={axisY + 6}>0</text>
          <text className="graph-label graph-label--y" x={left - 18} y={axisY + 80}>−10</text>
          <line className="graph-axis" x1={left} y1={axisY} x2={right + 22} y2={axisY} markerEnd="url(#xt2-arrow)" />
          <line className="graph-axis" x1={left} y1="242" x2={left} y2="34" markerEnd="url(#xt2-arrow)" />
          <path className="graph-wave" d={path} />
          <circle cx={left} cy={axisY - 76} r="4" fill="#c96852" />
          <circle cx={left + periodPx * 0.5} cy={axisY + 76} r="4" fill="#3a6b49" />
          <circle cx={left + periodPx} cy={axisY - 76} r="4" fill="#3a6b49" />
          <text className="graph-axis-title" x="26" y="34">x (cm)</text>
          <text className="graph-axis-title" x="662" y="128">t (s)</text>
        </svg>
      </div>
      <figcaption>Tại t = 0 vật ở biên dương x = +10 cm; chu kỳ hoàn chỉnh từ 0 đến 4 s.</figcaption>
    </figure>
  );
}

function VtGraphVisual() {
  const left = 88;
  const right = 688;
  const axisY = 140;
  const periodPx = 300;
  const path = makeWavePath(left, right, axisY, 76, periodPx, "cos");
  const xGrid = [0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2.1, 2.4];

  return (
    <figure className="question-visual graph-visual">
      <div className="visual-heading">
        <span>ĐỒ THỊ VẬN TỐC – THỜI GIAN</span>
        <span>Câu 7 (Đúng – Sai)</span>
      </div>
      <div className="visual-body">
        <svg viewBox="0 0 740 274" role="img" aria-label="Đồ thị vận tốc theo thời gian dạng cos, tại t=0 đạt 0,4 m/s, lặp lại cực đại 0,4 m/s tại t=1,2 s">
          <defs>
            <marker id="vt-arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0 0 8 4 0 8" fill="none" stroke="#607089" strokeWidth="1.5" />
            </marker>
          </defs>
          {[0.4, 0.2, -0.2, -0.4].map((val) => {
            const y = axisY - (val / 0.4) * 76;
            return (
              <g key={val}>
                <line className="graph-grid-line" x1={left} y1={y} x2={right} y2={y} />
                <text className="graph-label graph-label--y" x={left - 16} y={y + 5}>{String(val).replace(".", ",").replace("-", "−")}</text>
              </g>
            );
          })}
          {xGrid.map((t, idx) => {
            const x = left + ((idx + 1) / 4) * periodPx;
            return <line key={t} className="graph-grid-line graph-grid-line--vertical" x1={x} y1={axisY - 82} x2={x} y2={axisY + 82} />;
          })}
          <text className="graph-label graph-label--y" x={left - 16} y={axisY + 6}>0</text>
          <text className="graph-label" x={left + periodPx * 0.5} y={axisY + 24} textAnchor="middle">0,6</text>
          <text className="graph-label" x={left + periodPx} y={axisY + 24} textAnchor="middle" fontWeight="700">1,2</text>
          <line className="graph-grid-line graph-grid-line--vertical" x1={left + periodPx} y1={axisY - 76} x2={left + periodPx} y2={axisY} />
          <circle cx={left} cy={axisY - 76} r="4" fill="#c96852" />
          <circle cx={left + periodPx} cy={axisY - 76} r="4" fill="#3a6b49" />
          <line className="graph-axis" x1={left} y1={axisY} x2={right + 22} y2={axisY} markerEnd="url(#vt-arrow)" />
          <line className="graph-axis" x1={left} y1="242" x2={left} y2="34" markerEnd="url(#vt-arrow)" />
          <path className="graph-wave" d={path} />
          <text className="graph-axis-title" x="22" y="34">v (m/s)</text>
          <text className="graph-axis-title" x="668" y="128">t (s)</text>
        </svg>
      </div>
      <figcaption>Vận tốc đạt cực đại 0,4 m/s tại t = 0 và lặp lại trạng thái ban đầu tại t = 1,2 s.</figcaption>
    </figure>
  );
}

function WdXGraphVisual() {
  const cx = 320;
  const baseY = 228;
  const topY = 66;
  const halfW = 160;
  const pts: string[] = [];
  for (let i = -40; i <= 40; i++) {
    const u = i / 40;
    const x = cx + u * halfW;
    const y = baseY - (1 - u * u) * (baseY - topY);
    pts.push(`${i === -40 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`);
  }

  return (
    <figure className="question-visual graph-visual">
      <div className="visual-heading">
        <span>ĐỒ THỊ ĐỘNG NĂNG – LI ĐỘ</span>
        <span>Câu 8 (Đúng – Sai)</span>
      </div>
      <div className="visual-body">
        <svg viewBox="0 0 640 280" role="img" aria-label="Đồ thị parabol úp mô tả động năng Wđ (mJ) theo li độ x (cm), đỉnh 80 mJ tại x=0 và cắt trục hoành tại x=-4 cm và x=4 cm">
          <defs>
            <marker id="wd-arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0 0 8 4 0 8" fill="none" stroke="#607089" strokeWidth="1.5" />
            </marker>
          </defs>
          <line className="graph-axis" x1="88" y1={baseY} x2="564" y2={baseY} markerEnd="url(#wd-arrow)" />
          <line className="graph-axis" x1={cx} y1="252" x2={cx} y2="30" markerEnd="url(#wd-arrow)" />
          <path d={pts.join(" ")} fill="none" stroke="#cf4c3a" strokeWidth="3.6" strokeLinecap="round" />
          <circle cx={cx} cy={topY} r="4.5" fill="#cf4c3a" />
          <circle cx={cx - halfW} cy={baseY} r="4" fill="#cf4c3a" />
          <circle cx={cx + halfW} cy={baseY} r="4" fill="#cf4c3a" />
          <text className="graph-label" x={cx - 16} y={topY - 6} textAnchor="end" fontWeight="700">80</text>
          <text className="graph-label" x={cx - halfW} y={baseY + 26} textAnchor="middle" fontWeight="700">−4</text>
          <text className="graph-label" x={cx - 16} y={baseY + 24} textAnchor="middle">0</text>
          <text className="graph-label" x={cx + halfW} y={baseY + 26} textAnchor="middle" fontWeight="700">4</text>
          <text className="graph-axis-title" x={cx + 14} y="42">Wđ (mJ)</text>
          <text className="graph-axis-title" x="518" y={baseY - 12}>x (cm)</text>
        </svg>
      </div>
      <figcaption>Động năng đạt cực đại 80 mJ tại VTCB (x = 0) và bằng 0 ở hai biên x = ±4 cm.</figcaption>
    </figure>
  );
}

export function PhysicsFigure({ visual }: { visual: string }) {
  if (visual === "wave-distance") return <WaveDistanceVisual />;
  if (visual === "wave-time") return <WaveTimeVisual />;
  if (visual === "spectrum") return <SpectrumVisual />;
  if (visual === "circle-projection") return <CircleProjectionVisual />;
  if (visual === "xt-graph-1") return <XtGraph1Visual />;
  if (visual === "xt-graph-2") return <XtGraph2Visual />;
  if (visual === "vt-graph") return <VtGraphVisual />;
  if (visual === "wd-x-graph") return <WdXGraphVisual />;
  return <RoverVisual />;
}

