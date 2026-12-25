import { CHAPTERS, LEVELS } from "@/data/levels";

export interface Point {
  x: number;
  y: number;
}

export interface Zone {
  chapter: number;
  top: number;
  height: number;
  /** 章節招牌靠哪一側 */
  side: "left" | "right";
}

export interface RouteLayout {
  width: number;
  height: number;
  zones: Zone[];
  nodes: (Point & { label: "below" | "left" | "right" })[];
  /** segments[i] 是抵達第 i 個關卡的那段路，i 從 1 開始 */
  segments: string[];
}

type Stop = Point & { level?: number };

/** 用 Catmull-Rom 曲線串起所有停靠點，再依目的地關卡分段。 */
function toSegments(stops: Stop[]): string[] {
  const segments: string[] = [];
  let destination = 0;
  for (let i = 0; i < stops.length - 1; i++) {
    const [p0, p1, p2, p3] = [
      stops[i - 1] ?? stops[i],
      stops[i],
      stops[i + 1],
      stops[i + 2] ?? stops[i + 1],
    ];
    if (p1.level !== undefined) destination = p1.level + 1;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    const start = segments[destination] ?? `M ${p1.x} ${p1.y}`;
    segments[destination] =
      `${start} C ${c1.x.toFixed(1)} ${c1.y.toFixed(1)}, ${c2.x.toFixed(1)} ${c2.y.toFixed(1)}, ${p2.x} ${p2.y}`;
  }
  return segments;
}

/** 寬螢幕：一章一列，左右來回蜿蜒。 */
function wideLayout(): RouteLayout {
  const width = 1200;
  const rowHeight = 290;
  const stops: Stop[] = [];
  const nodes: RouteLayout["nodes"] = [];
  const zones = CHAPTERS.map((chapter, row): Zone => {
    const forward = row % 2 === 0;
    const top = row * rowHeight;
    const levels = LEVELS.filter((level) => level.chapter === chapter.id);
    const columns = levels.length === 1 ? [600] : forward ? [310, 610, 910] : [890, 590, 290];
    levels.forEach((_, column) => {
      const point = { x: columns[column], y: top + 122 + (column % 2 ? 26 : 0) };
      stops.push({ ...point, level: nodes.length });
      nodes.push({ ...point, label: "below" });
    });
    if (row < CHAPTERS.length - 1) {
      stops.push({ x: forward ? 1110 : 90, y: top + rowHeight * 0.85 });
    }
    return { chapter: chapter.id, top, height: rowHeight, side: forward ? "left" : "right" };
  });
  return { width, height: rowHeight * CHAPTERS.length, zones, nodes, segments: toSegments(stops) };
}

/** 窄螢幕：由上往下左右交錯，關卡名稱放在旁邊。 */
function narrowLayout(): RouteLayout {
  const signHeight = 124;
  const step = 124;
  const nodes: RouteLayout["nodes"] = [];
  const zones: Zone[] = [];
  let top = 0;
  for (const chapter of CHAPTERS) {
    const count = LEVELS.filter((level) => level.chapter === chapter.id).length;
    for (let i = 0; i < count; i++) {
      const left = nodes.length % 2 === 0;
      nodes.push({
        x: left ? 72 : 328,
        y: top + signHeight + step * i + 46,
        label: left ? "right" : "left",
      });
    }
    const height = signHeight + step * count;
    zones.push({ chapter: chapter.id, top, height, side: "left" });
    top += height;
  }
  return {
    width: 400,
    height: top,
    zones,
    nodes,
    segments: toSegments(nodes.map(({ x, y }, level) => ({ x, y, level }))),
  };
}

export const WIDE_ROUTE = wideLayout();
export const NARROW_ROUTE = narrowLayout();
