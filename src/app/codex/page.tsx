import type { Metadata } from "next";
import Link from "next/link";
import { RichText } from "@/components/rich-text";
import { CHAPTERS, LEVELS } from "@/data/levels";

export const metadata: Metadata = { title: "觀念圖鑑" };

export default function CodexPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-3xl font-black">觀念圖鑑</h1>
      <p className="mt-2 max-w-2xl text-ink-soft">
        每一關的觀念與重點都整理在這裡，附上官方文件連結。想先自己試試看的話，先玩再回來看。
      </p>
      {CHAPTERS.filter((chapter) => chapter.id < 5).map((chapter) => (
        <section key={chapter.id} className="mt-10">
          <h2 className="border-b-2 border-ink pb-1 text-xl font-black">{chapter.title}</h2>
          {LEVELS.filter((level) => level.chapter === chapter.id).map((level) => (
            <article key={level.id} className="border-b border-line py-6">
              <h3 className="text-lg font-bold">{level.concept}</h3>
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
                <Link href={`/level/${level.id}`} className="underline underline-offset-4">
                  玩第 {level.id} 關
                </Link>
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
      ))}
    </div>
  );
}
