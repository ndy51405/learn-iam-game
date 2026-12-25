"use client";

import Link from "next/link";
import { CHAPTERS, LEVELS, type Level } from "@/data/levels";
import {
  isUnlocked,
  rankOf,
  resetProgress,
  setUnlockAll,
  totalXp,
  useProgress,
  type Progress,
} from "@/lib/progress";
import { Stars } from "./stars";

export function LevelMap() {
  const progress = useProgress();
  const xp = totalXp(progress);
  const rank = rankOf(xp);
  const current =
    LEVELS.find((level) => !progress.stars[level.id] && isUnlocked(progress, level.id)) ?? LEVELS[0];
  const cleared = Object.keys(progress.stars).length;

  return (
    <>
      <section className="grid gap-8 py-4 lg:grid-cols-[1fr_360px] lg:items-center">
        <div>
          <h1 className="text-4xl leading-tight font-black text-balance sm:text-5xl">
            誰，能對什麼，做什麼？
          </h1>
          <p className="mt-4 max-w-[60ch] text-lg text-ink-soft">
            茶脈 TeaPulse 替上千間手搖飲店處理線上點單。你是新來的平台工程師，前任留下一堆「先給 Editor
            再說」的權限。貼標籤、撕標籤，把 GCP IAM 一關一關修好。
          </p>
          <Link href={`/level/${current.id}`} className="btn-primary mt-6 text-base">
            {cleared === 0
              ? "開始第 1 關"
              : cleared === LEVELS.length
                ? "從第 1 關重溫"
                : `繼續第 ${current.id} 關：${current.title}`}
          </Link>
        </div>

        <div className="cup-label p-5">
          <p className="text-sm text-ink-soft">員工識別標籤</p>
          <p className="mt-1 font-sans text-3xl font-black">{rank.title}</p>
          <dl className="mt-4 grid grid-cols-2 gap-y-1 border-t border-dashed border-line pt-3 text-sm">
            <dt>經驗值</dt>
            <dd className="text-right tabular-nums">{xp} XP</dd>
            <dt>已過關卡</dt>
            <dd className="text-right tabular-nums">
              {cleared} / {LEVELS.length}
            </dd>
            <dt>下一個職稱</dt>
            <dd className="text-right">
              {rank.next ? `${rank.next.title}，還差 ${rank.next.xp - xp}` : "已達最高"}
            </dd>
          </dl>
        </div>
      </section>

      <div className="mt-8 space-y-8">
        {CHAPTERS.map((chapter) => (
          <section key={chapter.id} className="grid gap-4 lg:grid-cols-[220px_1fr]">
            <div>
              <h2 className="text-xl font-black">{chapter.title}</h2>
              <p className="text-sm text-ink-soft">{chapter.blurb}</p>
            </div>
            <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {LEVELS.filter((level) => level.chapter === chapter.id).map((level) => (
                <li key={level.id}>
                  <LevelCard level={level} progress={progress} />
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-line pt-5 text-sm">
        {!progress.unlockAll && cleared < LEVELS.length && (
          <button type="button" className="btn-quiet" onClick={() => setUnlockAll(true)}>
            我學過了，解鎖全部關卡
          </button>
        )}
        {(cleared > 0 || progress.unlockAll) && (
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

function LevelCard({ level, progress }: { level: Level; progress: Progress }) {
  const stars = progress.stars[level.id] ?? 0;
  const unlocked = isUnlocked(progress, level.id);
  const body = (
    <>
      <span
        className={`grid size-14 shrink-0 place-items-center rounded-full border-2 font-mono text-xl font-bold ${
          stars ? "border-taro bg-taro text-white" : "border-dashed border-ink-soft"
        }`}
      >
        {level.id}
      </span>
      <span className="min-w-0">
        <span className="block font-bold">{level.title}</span>
        <span className="block text-sm text-ink-soft">{level.concept}</span>
        {stars > 0 && <Stars count={stars} className="text-taro" />}
        {!unlocked && <span className="block text-sm text-ink-soft">先完成第 {Number(level.id) - 1} 關</span>}
      </span>
    </>
  );
  const shared = "flex min-h-24 items-center gap-4 rounded-lg border p-4";
  return unlocked ? (
    <Link
      href={`/level/${level.id}`}
      className={`${shared} border-line bg-label transition-colors hover:border-taro`}
    >
      {body}
    </Link>
  ) : (
    <div className={`${shared} border-dashed border-line`}>{body}</div>
  );
}
