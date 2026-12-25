import { cookies } from 'next/headers';
import { Explore } from '@/components/explore';
import { COOKIE } from '@/server/auth';
import { whoIs } from '@/server/people';
export const dynamic = 'force-dynamic';
export default async function Page() { const jar = await cookies(); return <Explore {...await whoIs(jar.get(COOKIE.team)?.value, jar.get(COOKIE.kept)?.value).catch(() => ({ here: null, before: null }))} />; }
