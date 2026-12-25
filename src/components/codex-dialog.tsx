"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { CHAPTERS, LEVELS } from "@/data/levels";
import { RichText } from "./rich-text";

/** 頂列的「觀念圖鑑」。用彈出視窗而不是換頁，正在玩的關卡才不會被重置。 */
export function CodexButton() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const currentId = usePathname().match(/^\/level\/([^/]+)/)?.[1];
  const close = () => dialogRef.current?.close();

  function open() {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    const entry = currentId && dialog.querySelector<HTMLElement>(`[data-codex="${currentId}"]`);
    // 只設定視窗自己的捲動位置，不動到背後的關卡頁。80px 是視窗標題列的高度。
    dialog.scrollTop = entry ? dialog.scrollTop + entry.getBoundingClientRect().top - 80 : 0;
  }

  return (
    <>
      <button type="button" className="hover:underline" onClick={open}>
        觀念圖鑑
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby="codex-title"
        className="m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto overscroll-contain bg-counter text-base text-ink"
      >
        <div className="sticky top-0 z-10 border-b-4 border-oolong bg-label">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-3">
            <h2 id="codex-title" className="text-2xl font-black">
              觀念圖鑑
            </h2>
            <button type="button" className="btn-primary" onClick={close}>
              {currentId ? `回到第 ${currentId} 關` : "關閉"}
            </button>
          </div>
        </div>

        <div className="mx-auto max-w-4xl px-4 pb-16">
          {CHAPTERS.map((chapter) => {
            // 總驗收沒有新觀念，不列入圖鑑。
            const levels = LEVELS.filter(
              (l) => l.chapter === chapter.id && l.id !== LEVELS.at(-1)?.id,
            );
            if (levels.length === 0) return null;
            return (
              <section key={chapter.id} className="mt-8">
                <h3 className="border-b-2 border-ink pb-1 text-xl font-black">{chapter.title}</h3>
                {levels.map((level) => (
                  <article
                    key={level.id}
                    data-codex={level.id}
                    className="border-b border-line py-6"
                  >
                    <h4 className="text-lg font-bold">
                      {level.concept}
                      {level.id === currentId && (
                        <span className="ml-2 rounded bg-mango px-2 py-0.5 text-sm">這一關</span>
                      )}
                    </h4>
                    <div className="mt-2 max-w-[68ch] space-y-2">
                      {level.lesson.map((text) => (
                        <p key={text}>
                          <RichText text={text} />
                        </p>
                      ))}
                    </div>
                    <ul className="mt-3 max-w-[68ch] list-disc space-y-1 pl-5 text-ink-soft">
                      {level.takeaways.map((text) => (
                        <li key={text}>
                          <RichText text={text} />
                        </li>
                      ))}
                    </ul>
                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm font-bold text-taro">
                      {/* 關卡進行中不放跳關連結，免得誤觸而離開 */}
                      {!currentId && (
                        <Link
                          href={`/level/${level.id}`}
                          onClick={close}
                          className="underline underline-offset-4"
                        >
                          玩第 {level.id} 關
                        </Link>
                      )}
                      {level.docs.map((doc) => (
                        <a
                          key={doc.url}
                          href={doc.url}
                          target="_blank"
                          rel="noreferrer"
                          className="underline underline-offset-4"
                        >
                          官方文件：{doc.label}
                        </a>
                      ))}
                    </div>
                  </article>
                ))}
              </section>
            );
          })}
        </div>
      </dialog>
    </>
  );
}
