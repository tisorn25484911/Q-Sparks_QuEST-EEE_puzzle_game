import { notFound } from 'next/navigation';
import { Play } from '@/components/play';
import { TeamShell } from '@/components/team';
import { story, type GameId } from '@/lib/stories';
export async function generateMetadata({ params }: { params: Promise<{ game: string }> }) { return { title: story((await params).game)?.title }; }
export default async function Page({ params }: { params: Promise<{ game: string }> }) { const { game } = await params; if (!story(game)) notFound(); return <TeamShell playing><Play game={game as GameId} /></TeamShell>; }
