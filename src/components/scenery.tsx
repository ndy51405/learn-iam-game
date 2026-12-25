/** 各章節的場景插圖，座標以 (0, 0) 為地面中心。 */

export function Cup({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 64" className={className} aria-hidden>
      <path d="M27 20 33 2" stroke="#f4b73b" strokeWidth="5" strokeLinecap="round" />
      <path d="M8 18h32l-4 42a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3z" fill="#fff" />
      <path d="M9.4 32h29.2l-2.7 27a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2z" fill="#c8955f" />
      <rect x="5" y="14" width="38" height="7" rx="3" fill="#6a4a9c" />
      {[17, 24, 31].map((x) => (
        <circle key={x} cx={x} cy="55" r="3" fill="#33201a" />
      ))}
      {[20.5, 27.5].map((x) => (
        <circle key={x} cx={x} cy="49" r="3" fill="#33201a" />
      ))}
      <circle cx="19" cy="38" r="2" fill="#14302a" />
      <circle cx="29" cy="38" r="2" fill="#14302a" />
      <path
        d="M21 42q3 3 6 0"
        stroke="#14302a"
        strokeWidth="1.8"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Shop() {
  return (
    <>
      <rect x="-52" y="-62" width="104" height="62" fill="#fdf6e3" />
      <rect x="-40" y="-36" width="46" height="24" fill="#8fc7bd" />
      <rect x="16" y="-40" width="24" height="40" fill="#8a5a3b" />
      {[-60, -36, -12, 12, 36].map((x, i) => (
        <path
          key={x}
          d={`M${x} -80h24v18a12 12 0 0 1-24 0z`}
          fill={i % 2 ? "#ffffff" : "#b3263f"}
        />
      ))}
      <rect x="-26" y="-102" width="52" height="20" rx="3" fill="#17473d" />
      <text y="-87" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff">
        手搖飲
      </text>
    </>
  );
}

function TeaHills() {
  return (
    <>
      <path d="M-120 0Q-55-112 14-50Q62-78 120 0z" fill="#5f9f5a" />
      {[0, 1, 2, 3].map((i) => (
        <path
          key={i}
          d={`M${-98 + i * 16} ${-12 - i * 13}Q-50 ${-52 - i * 9} ${22 - i * 8} ${-24 - i * 9}`}
          stroke="#3f7d45"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray="1 10"
          fill="none"
        />
      ))}
    </>
  );
}

function Servers() {
  return (
    <>
      {[-54, 0].map((x) => (
        <g key={x}>
          <rect x={x} y="-86" width="46" height="86" rx="4" fill="#3b2c5c" />
          {[-78, -56, -34].map((y, i) => (
            <g key={y}>
              <rect x={x + 6} y={y} width="34" height="16" rx="2" fill="#57447f" />
              <circle cx={x + 14} cy={y + 8} r="3" fill={i === 1 ? "#f4b73b" : "#7fd6a0"} />
              <path d={`M${x + 22} ${y + 8}h12`} stroke="#a994d1" strokeWidth="3" />
            </g>
          ))}
        </g>
      ))}
    </>
  );
}

function Fortress() {
  return (
    <>
      <path
        d="M-70 0v-62h14v10h14v-10h14v10h14v-10h28v10h14v-10h14v10h14v-10h14V0z"
        fill="#8593b8"
      />
      <path d="M-14 0v-22a14 14 0 0 1 28 0V0z" fill="#2c3963" />
      <path
        d="M0-104c10 7 18 8 24 8 0 20-8 32-24 40-16-8-24-20-24-40 6 0 14-1 24-8z"
        fill="#f4b73b"
      />
      <path
        d="m-9-82 7 8 13-15"
        stroke="#2c3963"
        strokeWidth="5"
        fill="none"
        strokeLinecap="round"
      />
    </>
  );
}

function Lanterns() {
  return (
    <>
      <path d="M-120-96Q0-50 120-96" stroke="#8593b8" strokeWidth="2" fill="none" />
      {[
        [-80, -80, "雙"],
        [-27, -71, "十"],
        [27, -71, "二"],
        [80, -80, "夜"],
      ].map(([x, y, text]) => (
        <g key={text} transform={`translate(${x} ${y})`}>
          <ellipse cy="20" rx="19" ry="21" fill="#d23c50" />
          <rect x="-8" y="-3" width="16" height="5" fill="#f4b73b" />
          <rect x="-8" y="38" width="16" height="5" fill="#f4b73b" />
          <text y="26" textAnchor="middle" fontSize="16" fontWeight="700" fill="#fff">
            {text}
          </text>
        </g>
      ))}
    </>
  );
}

const SCENES = [Shop, TeaHills, Servers, Fortress, Lanterns];

export function Scene({
  chapter,
  x,
  y,
  scale = 1,
}: {
  chapter: number;
  x: number;
  y: number;
  scale?: number;
}) {
  const Drawing = SCENES[chapter - 1];
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <Drawing />
    </g>
  );
}
