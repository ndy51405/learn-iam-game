"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { nextLevel, type Level } from "@/data/levels";
import { toCommands } from "@/lib/iam/gcloud";
import type { Score } from "@/lib/iam/level";
import type { PolicyState } from "@/lib/iam/types";
import { XP_PER_STAR } from "@/lib/progress";
import { RichText } from "./rich-text";

export function ResultPanel({
  level,
  score,
  state,
  onReplay,
}: {
  level: Level;
  score: Score;
  state: PolicyState;
  onReplay: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [copied, setCopied] = useState<"done" | "failed">();
  const next = nextLevel(level.id);
  const commands = toCommands(state);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "center" });
  }, []);

  const goals = [
    { done: true, text: "所有檢查通過" },
    {
      done: score.lean,
      text: `最小權限：有效權限 ${score.exposure}（目標 ${score.parExposure} 以下），規則 ${score.labels} 條（目標 ${score.parLabels} 以下）`,
    },
    { done: score.careful, text: "沒看提示，兩次驗證內過關" },
  ];

  return (
    <section className="mb-6 rounded-lg border-2 border-taro bg-label p-5 sm:p-6" aria-label="過關結果">
      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <h2 ref={heading} tabIndex={-1} className="text-2xl font-black outline-none">
            過關！獲得 {score.stars * XP_PER_STAR} XP
          </h2>
          <ul className="mt-3 space-y-2">
            {goals.map((goal, index) => (
              <li key={goal.text} className="flex gap-3 text-sm">
                <span
                  aria-hidden
                  style={{ animationDelay: `${index * 140}ms` }}
                  className={`text-2xl leading-6 ${goal.done ? "animate-stamp text-taro" : "text-line"}`}
                >
                  ★
                </span>
                <span>
                  <span className="sr-only">{goal.done ? "已達成：" : "未達成："}</span>
                  {goal.text}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href={next ? `/level/${next.id}` : "/"} className="btn-primary">
              {next ? `下一關：${next.title}` : "回到關卡地圖"}
            </Link>
            <button type="button" className="btn-quiet" onClick={onReplay}>
              再玩一次
            </button>
          </div>
        </div>
        <div>
          <h3 className="font-black">這一關的重點</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {level.takeaways.map((text) => (
              <li key={text}>
                <RichText text={text} />
              </li>
            ))}
          </ul>
          <p className="mt-3 flex flex-wrap gap-x-4 text-sm font-bold text-taro">
            {level.docs.map((doc) => (
              <a
                key={doc.url}
                href={doc.url}
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-4"
              >
                {doc.label}
              </a>
            ))}
          </p>
        </div>
      </div>
      {commands && (
        <details className="mt-5 border-t border-line pt-3">
          <summary className="font-bold">在真實環境，你的解法會寫成這樣</summary>
          <pre className="mt-3 max-h-96 overflow-auto rounded-md bg-oolong p-4 font-mono text-xs leading-6 text-white">
            {commands}
          </pre>
          <button
            type="button"
            className="btn-quiet mt-2"
            onClick={() =>
              navigator.clipboard.writeText(commands).then(
                () => setCopied("done"),
                () => setCopied("failed"),
              )
            }
          >
            {copied === "done" ? "已複製" : copied === "failed" ? "無法複製，請手動選取" : "複製指令"}
          </button>
        </details>
      )}
    </section>
  );
}
