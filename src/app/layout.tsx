import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import Link from "next/link";
import { CodexButton } from "@/components/codex-dialog";
import { StoryButton } from "@/components/story-dialog";
import "./globals.css";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "茶脈 IAM 特訓", template: "%s｜茶脈 IAM 特訓" },
  description: "在一間虛構的手搖飲 SaaS 公司裡，動手修好 13 份 GCP IAM 政策。",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh-Hant-TW" className={`${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <header className="sticky top-0 z-40 bg-oolong text-white shadow-md">
          <nav className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <Link href="/" className="text-base font-black sm:text-lg">
              茶脈 IAM 特訓
            </Link>
            <div className="flex shrink-0 gap-3 text-sm sm:gap-5">
              <Link href="/" className="hover:underline">
                關卡
              </Link>
              <CodexButton />
              <StoryButton />
            </div>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
        <footer className="mx-auto w-full max-w-7xl px-4 pb-8 text-sm text-ink-soft sm:px-6">
          茶脈 TeaPulse 是虛構公司。遊戲裡的角色只收錄關卡用到的權限，實際設定請以 Google Cloud
          官方文件為準。
        </footer>
      </body>
    </html>
  );
}
