"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { LEVELS } from "@/data/levels";
import {
  isUnlocked,
  rankOf,
  readProgress,
  resetProgress,
  setUnlockAll,
  totalXp,
  useProgress,
} from "@/lib/progress";
import { NARROW_ROUTE, WIDE_ROUTE } from "@/lib/route";
import { RouteBoard } from "./route-board";
import { StoryDialog } from "./story-dialog";

export function LevelMap() {
  const progress = useProgress();
  const router = useRouter();
  const story = useRef<HTMLDialogElement>(null);

  // 直接讀存檔：hydration 當下 useProgress 還是空的，會讓老玩家也看到故事。
  useEffect(() => {
    const dialog = story.current;
    if (!readProgress().played && dialog && !dialog.open) dialog.showModal();
  }, []);

  const xp = totalXp(progress);
  const rank = rankOf(xp);
  const starCount = Object.values(progress.stars).reduce((sum, n) => sum + n, 0);
  const cleared = Object.keys(progress.stars).length;
  const done = cleared === LEVELS.length;
  const current = LEVELS.find(
    (level) => !progress.stars[level.id] && isUnlocked(progress, level.id),
  );
  const target = current ?? LEVELS[0];
  const rankProgress = rank.next ? ((xp - rank.xp) / (rank.next.xp - rank.xp)) * 100 : 100;

  return (
    <>
      <StoryDialog dialogRef={story} onStart={() => router.push(`/level/${target.id}`)} />

      <section className="mb-5 grid gap-5 rounded-2xl bg-oolong p-5 text-white sm:p-6 lg:grid-cols-[1fr_340px] lg:items-center">
        <div>
          <h1 className="text-3xl leading-tight font-black text-balance sm:text-4xl">
            誰，能對什麼，做什麼？
          </h1>
          <p className="mt-2 max-w-[56ch] text-white/85">
            沿著珍奶路線解開 13 張工單，把前任留下的 GCP IAM 權限一關一關修好。
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href={`/level/${target.id}`}
              className="btn bg-mango text-base text-ink hover:bg-[#ffc955]"
            >
              {done ? "從第 1 關重溫" : cleared === 0 ? "開始第 1 關" : `繼續第 ${target.id} 關`}
            </Link>
            <button
              type="button"
              className="btn border border-white/50 text-white hover:bg-white/10"
              onClick={() => story.current?.showModal()}
            >
              看故事
            </button>
          </div>
        </div>

        <div className="cup-label p-4">
          <div className="flex items-baseline justify-between gap-3">
            <p className="font-sans text-2xl font-black">{rank.title}</p>
            <p className="text-sm tabular-nums">{xp} XP</p>
          </div>
          <div
            role="progressbar"
            aria-label="升到下一個職稱的進度"
            aria-valuenow={Math.round(rankProgress)}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mt-2 h-4 overflow-hidden rounded-full border-2 border-ink bg-counter"
          >
            <div className="h-full bg-milktea transition-[width]" style={{ width: `${rankProgress}%` }} />
          </div>
          <p className="mt-1 text-xs text-ink-soft">
            {rank.next ? `再 ${rank.next.xp - xp} XP 升為${rank.next.title}` : "已達最高職稱"}
          </p>
          <p className="mt-2 flex justify-between border-t border-dashed border-line pt-2 text-sm tabular-nums">
            <span>
              關卡 {cleared} / {LEVELS.length}
            </span>
            <span className="text-taro">
              ★ {starCount} / {LEVELS.length * 3}
            </span>
          </p>
        </div>
      </section>

      <RouteBoard
        layout={WIDE_ROUTE}
        progress={progress}
        currentId={current?.id}
        className="hidden lg:block"
      />
      <RouteBoard
        layout={NARROW_ROUTE}
        progress={progress}
        currentId={current?.id}
        className="mx-auto max-w-lg lg:hidden"
      />

      <div className="mt-6 flex flex-wrap items-center gap-3 text-sm">
        {!progress.unlockAll && !done && (
          <button type="button" className="btn-quiet" onClick={() => setUnlockAll(true)}>
            我學過了，解鎖全部關卡
          </button>
        )}
        {(progress.played || progress.unlockAll) && (
          <details>
            <summary className="py-2 text-ink-soft underline underline-offset-4">清除進度</summary>
            <button
              type="button"
              className="btn mt-2 border border-roselle text-roselle hover:bg-roselle-soft"
              onClick={resetProgress}
            >
              確定清除所有星星與經驗值
            </button>
          </details>
        )}
      </div>
    </>
  );
}
