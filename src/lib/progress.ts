"use client";

import { useSyncExternalStore } from "react";
import { LEVELS } from "@/data/levels";

const STORAGE_KEY = "teapulse-iam-progress";
export const XP_PER_STAR = 100;

export interface Progress {
  /** 每關的最佳星數 */
  stars: Record<string, number>;
  unlockAll: boolean;
}

const EMPTY: Progress = { stars: {}, unlockAll: false };
let cache: Progress | undefined;
const listeners = new Set<() => void>();

function parse(raw: string | null): Progress {
  if (!raw) return EMPTY;
  try {
    const value = JSON.parse(raw);
    const stars: Progress["stars"] = {};
    for (const { id } of LEVELS) {
      const count = value?.stars?.[id];
      if (count === 1 || count === 2 || count === 3) stars[id] = count;
    }
    return { stars, unlockAll: value?.unlockAll === true };
  } catch {
    return EMPTY;
  }
}

function read(): Progress {
  if (!cache) {
    try {
      cache = parse(localStorage.getItem(STORAGE_KEY));
    } catch {
      // 瀏覽器封鎖儲存空間時，進度只保留到關閉分頁。
      cache = EMPTY;
    }
  }
  return cache;
}

function write(next: Progress) {
  cache = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // 同上：無法寫入時仍可繼續玩。
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    cache = undefined;
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useProgress(): Progress {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function recordStars(levelId: string, stars: number) {
  const progress = read();
  if ((progress.stars[levelId] ?? 0) >= stars) return;
  write({ ...progress, stars: { ...progress.stars, [levelId]: stars } });
}

export function setUnlockAll(unlockAll: boolean) {
  write({ ...read(), unlockAll });
}

export function resetProgress() {
  write(EMPTY);
}

export function isUnlocked(progress: Progress, levelId: string): boolean {
  if (progress.unlockAll) return true;
  const index = LEVELS.findIndex((level) => level.id === levelId);
  return index === 0 || Boolean(progress.stars[LEVELS[index - 1].id]);
}

export function totalXp(progress: Progress): number {
  return Object.values(progress.stars).reduce((sum, stars) => sum + stars * XP_PER_STAR, 0);
}

const RANKS = [
  { xp: 0, title: "見習店員" },
  { xp: 500, title: "標籤手" },
  { xp: 1200, title: "調茶師" },
  { xp: 2200, title: "權限調配師" },
  { xp: 3200, title: "副店長" },
  { xp: LEVELS.length * 3 * XP_PER_STAR, title: "IAM 店長" },
];

export function rankOf(xp: number) {
  const index = RANKS.findLastIndex((rank) => xp >= rank.xp);
  return { title: RANKS[index].title, next: RANKS[index + 1] as (typeof RANKS)[number] | undefined };
}
