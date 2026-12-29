import { cookies } from 'next/headers';
import { Explore } from '@/components/explore';
import { story } from '@/lib/stories';
import { COOKIE } from '@/server/auth';
import { env } from '@/server/env';
import { whoIs } from '@/server/people';
export const dynamic = 'force-dynamic';
export default async function Page({ searchParams }: { searchParams: Promise<{ story?: string | string[] }> }) { const jar = await cookies(), { story: s } = await searchParams; return <Explore mail={env.mail} story={typeof s === 'string' ? story(s)?.id : undefined} {...await whoIs(jar.get(COOKIE.team)?.value, jar.get(COOKIE.kept)?.value).catch(() => ({ here: null, before: null }))} />; }
