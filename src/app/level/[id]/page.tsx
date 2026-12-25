import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LevelPlay } from "@/components/level-play";
import { getLevel, LEVELS } from "@/data/levels";

export function generateStaticParams() {
  return LEVELS.map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<"/level/[id]">): Promise<Metadata> {
  const level = getLevel((await params).id);
  return { title: level && `第 ${level.id} 關 ${level.title}` };
}

export default async function LevelPage({ params }: PageProps<"/level/[id]">) {
  const { id } = await params;
  if (!getLevel(id)) notFound();
  return <LevelPlay key={id} levelId={id} />;
}
