"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { readProgress, useProgress } from "@/lib/progress";
import { Cup, Scene } from "./scenery";

const PAGES = [
  {
    chapter: 1,
    ground: "#cbe7da",
    title: "一杯珍奶背後的公司",
    body: [
      "茶脈 TeaPulse 替上千間手搖飲店處理線上點單。你喝的每一杯，訂單、收據和銷售數字都跑在它的 Google Cloud 上。",
      "今天是你到職的第一天，職稱是平台工程師。",
    ],
  },
  {
    chapter: 3,
    ground: "#cdc0e6",
    title: "前任留下的爛攤子",
    body: [
      "前任工程師的口頭禪是「先給 Editor 再說」。設計師刪得掉點單服務，外包看得到顧客收據，部署金鑰還被貼進聊天室。",
      "他上週離職了，桌上只留下一台標籤機。",
    ],
  },
  {
    chapter: 5,
    ground: "#1b2547",
    title: "雙十二就快到了",
    body: [
      "雙十二的流量是平常的十倍，外部稽核也會在那週進場。在那之前，每一筆權限都得貼對人、貼對地方。",
      "沿著路線解開 13 張工單，把茶脈的 IAM 修好吧。",
    ],
  },
];

/** 頂列的「故事提要」按鈕。還沒玩過的人來到主畫面時會自動彈出。 */
export function StoryButton() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const router = useRouter();
  const { played } = useProgress();
  const [index, setIndex] = useState(0);
  const page = PAGES[index];
  const last = index === PAGES.length - 1;
  const close = () => dialogRef.current?.close();

  // 直接讀存檔：hydration 當下 useProgress 還是空的，會讓老玩家也看到故事。
  useEffect(() => {
    const dialog = dialogRef.current;
    if (pathname === "/" && !readProgress().played && dialog && !dialog.open) dialog.showModal();
  }, [pathname]);

  function advance() {
    if (!last) return setIndex(index + 1);
    close();
    if (!played) router.push("/level/1");
  }

  return (
    <>
      <button
        type="button"
        className="hover:underline"
        onClick={() => dialogRef.current?.showModal()}
      >
        故事提要
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby="story-title"
        onClose={() => setIndex(0)}
        className="story-dialog m-auto max-h-[92dvh] w-[min(36rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border-4 border-oolong bg-label text-base text-ink"
      >
        <div className="relative" style={{ background: page.ground }}>
          <svg viewBox="0 0 560 190" className="block w-full" aria-hidden>
            <path d="M0 160Q140 140 280 160T560 160V190H0z" fill="#17473d" fillOpacity="0.35" />
            <Scene chapter={page.chapter} x={300} y={162} scale={1.25} />
          </svg>
          <Cup className="animate-bob absolute bottom-3 left-[12%] h-20 w-16" />
        </div>
        <div className="p-5 sm:p-6">
          <div aria-live="polite" className="min-h-52 sm:min-h-44">
            <h2 id="story-title" className="text-2xl font-black">
              {page.title}
            </h2>
            {page.body.map((text) => (
              <p key={text} className="mt-2">
                {text}
              </p>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm text-ink-soft tabular-nums">
              {index + 1} / {PAGES.length}
            </span>
            <div className="flex gap-2">
              {!(last && played) && (
                <button type="button" className="btn-quiet" onClick={close}>
                  {last ? "先看地圖" : "跳過"}
                </button>
              )}
              <button type="button" autoFocus className="btn-primary" onClick={advance}>
                {!last ? "下一頁" : played ? "繼續闖關" : "接下第一張工單"}
              </button>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
