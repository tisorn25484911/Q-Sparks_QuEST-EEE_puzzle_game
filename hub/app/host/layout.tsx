import type { ReactNode } from 'react';
import { HostDoor } from '@/components/hostdoor';
export const metadata = { title: 'Host' };
export default function Layout({ children }: { children: ReactNode }) { return <HostDoor>{children}</HostDoor>; }
