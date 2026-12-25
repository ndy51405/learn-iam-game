"use client";

import Link from "next/link";
import { CHAPTERS, LEVELS } from "@/data/levels";
import { isUnlocked, type Progress } from "@/lib/progress";
import type { RouteLayout } from "@/lib/route";
import { Cup, Scene } from "./scenery";
import { Stars } from "./stars";

/** 由白天的店面走到雙十二前夕的夜晚。 */
const GROUND = ["#cbe7da", "#b4d8a3", "#cdc0e6", "#53648f", "#1b2547"];

export function RouteBoard({
  layout,
  progress,
  currentId,
  className = "",
}: {
  layout: RouteLayout;
  progress: Progress;
  currentId?: string;
  className?: string;
}) {
  const { width, height } = layout;
  const wide = width > 600;
  const left = (x: number) => `${(x / width) * 100}%`;
  const top = (y: number) => `${(y / height) * 100}%`;
  const road = wide ? 34 : 24;

  return (
    <div className={`w-full overflow-hidden rounded-2xl border-4 border-oolong ${className}`}>
      <div className="relative" style={{ aspectRatio: `${width} / ${height}` }}>
        <svg viewBox={`0 0 ${width} ${height}`} className="absolute inset-0 size-full" aria-hidden>
          {layout.zones.map((zone, index) => {
            const y = zone.top;
            const wave = index === 0 ? 0 : 18;
            return (
              <path
                key={zone.chapter}
                d={`M0 ${y} Q${width * 0.25} ${y - wave} ${width * 0.5} ${y} T${width} ${y} V${height} H0z`}
                fill={GROUND[index]}
              />
            );
          })}
          {STARS_IN_SKY.map(([x, y]) => (
            <circle
              key={`${x}-${y}`}
              cx={x * width}
              cy={layout.zones[4].top + y * layout.zones[4].height}
              r="2"
              fill="#fff"
            />
          ))}
          {layout.zones.map((zone) => (
            <Scene
              key={zone.chapter}
              chapter={zone.chapter}
              {...(wide ? WIDE_SCENES : NARROW_SCENES)[zone.chapter - 1](zone.top)}
            />
          ))}

          {layout.segments.map((d, index) => (
            <path
              key={index}
              d={d}
              fill="none"
              stroke="#0d2621"
              strokeOpacity="0.28"
              strokeWidth={road + 10}
              strokeLinecap="round"
            />
          ))}
          {layout.segments.map((d, index) => (
            <path
              key={index}
              d={d}
              fill="none"
              stroke="#f7f1e4"
              strokeWidth={road}
              strokeLinecap="round"
            />
          ))}
          {layout.segments.map((d, index) =>
            progress.stars[LEVELS[index - 1].id] ? (
              <g key={index} fill="none" strokeLinecap="round">
                <path d={d} stroke="var(--color-milktea)" strokeWidth={road - 8} />
                <path
                  d={d}
                  className="animate-flow"
                  stroke="var(--color-pearl)"
                  strokeWidth={road / 3}
                  strokeDasharray="0 26"
                />
              </g>
            ) : (
              <path
                key={index}
                d={d}
                fill="none"
                stroke="#b9ab92"
                strokeWidth={road / 5}
                strokeLinecap="round"
                strokeDasharray="0 18"
              />
            ),
          )}
        </svg>

        <ol>
          {layout.zones.map((zone, index) => {
            const chapter = CHAPTERS[index];
            return (
              <li key={zone.chapter}>
                <div
                  className={`absolute max-w-[62%] rounded-md bg-oolong px-3 py-1.5 text-white shadow-md lg:max-w-48 xl:max-w-60 ${
                    zone.side === "right" ? "right-4 lg:text-right" : "left-4"
                  }`}
                  style={{ top: top(zone.top + (wide ? 22 : 16)) }}
                >
                  <h2 className="font-black">{chapter.title}</h2>
                  <p className="text-xs">{chapter.blurb}</p>
                </div>
                <ol>
                  {LEVELS.map((level, i) => {
                    if (level.chapter !== chapter.id) return null;
                    const node = layout.nodes[i];
                    return (
                      <li
                        key={level.id}
                        className="absolute"
                        style={{ left: left(node.x), top: top(node.y) }}
                      >
                        <LevelNode
                          index={i}
                          progress={progress}
                          current={level.id === currentId}
                          label={node.label}
                        />
                      </li>
                    );
                  })}
                </ol>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

const STARS_IN_SKY = [
  [0.06, 0.4],
  [0.13, 0.72],
  [0.22, 0.3],
  [0.29, 0.85],
  [0.7, 0.34],
  [0.78, 0.8],
  [0.88, 0.5],
  [0.95, 0.25],
];

type Placement = (top: number) => { x: number; y: number; scale: number };
const WIDE_SCENES: Placement[] = [
  (y) => ({ x: 130, y: y + 238, scale: 1.05 }),
  (y) => ({ x: 1105, y: y + 272, scale: 0.72 }),
  (y) => ({ x: 120, y: y + 262, scale: 1.05 }),
  (y) => ({ x: 1070, y: y + 262, scale: 1.05 }),
  (y) => ({ x: 960, y: y + 210, scale: 1.3 }),
];
const NARROW_SCENES: Placement[] = [
  (y) => ({ x: 340, y: y + 90, scale: 0.6 }),
  (y) => ({ x: 320, y: y + 96, scale: 0.62 }),
  (y) => ({ x: 345, y: y + 92, scale: 0.6 }),
  (y) => ({ x: 340, y: y + 92, scale: 0.6 }),
  (y) => ({ x: 310, y: y + 100, scale: 0.55 }),
];

const LABEL_POSITION = {
  below: "top-full left-1/2 mt-4 w-52 -translate-x-1/2 text-center",
  right: "top-1/2 left-full ml-3 w-44 -translate-y-1/2",
  left: "top-1/2 right-full mr-3 w-44 -translate-y-1/2 text-right",
};

function LevelNode({
  index,
  progress,
  current,
  label,
}: {
  index: number;
  progress: Progress;
  current: boolean;
  label: keyof typeof LABEL_POSITION;
}) {
  const level = LEVELS[index];
  const stars = progress.stars[level.id] ?? 0;
  const unlocked = isUnlocked(progress, level.id);
  const boss = index === LEVELS.length - 1;

  const tone = !unlocked
    ? "bg-[#aab8b3] text-[#33473f] [--node-edge:#7d8f88]"
    : stars
      ? "bg-taro text-white [--node-edge:#432d68]"
      : "bg-mango text-ink [--node-edge:#b57c12]";

  const body = (
    <>
      {current && (
        <span className="pointer-events-none absolute bottom-full left-1/2 z-10 -translate-x-1/2">
          <Cup className="animate-bob h-14 w-11 drop-shadow-md" />
        </span>
      )}
      <span
        className={`node-button grid place-items-center rounded-full border-4 border-white font-mono font-bold ${tone} ${
          boss ? "size-20 text-3xl" : "size-16 text-2xl"
        }`}
      >
        {unlocked ? level.id : <Lock />}
      </span>
      <span
        className={`absolute rounded-md bg-label/95 px-2 py-1 text-ink shadow-sm ${LABEL_POSITION[label]}`}
      >
        <span className="block text-sm leading-snug font-bold">
          {!unlocked && <span className="sr-only">尚未解鎖，</span>}
          {level.title}
        </span>
        <span className="block text-xs leading-snug text-ink-soft">{level.concept}</span>
        {stars > 0 && <Stars count={stars} className="text-sm leading-none text-taro" />}
      </span>
    </>
  );

  const shared = "relative block w-max -translate-x-1/2 -translate-y-1/2 rounded-full";
  return unlocked ? (
    <Link
      href={`/level/${level.id}`}
      aria-current={current ? "step" : undefined}
      className={shared}
    >
      {body}
    </Link>
  ) : (
    <div className={shared}>{body}</div>
  );
}

function Lock() {
  return (
    <svg viewBox="0 0 24 24" className="size-7" aria-hidden>
      <path d="M7 11V8a5 5 0 0 1 10 0v3" stroke="currentColor" strokeWidth="2.5" fill="none" />
      <rect x="4.5" y="10.5" width="15" height="11" rx="2.5" fill="currentColor" />
    </svg>
  );
}
