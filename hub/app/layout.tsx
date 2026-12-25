import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { LETTERS, LOGO } from '@/lib/stories';
import './globals.css';
export const metadata: Metadata = { title: { default: 'QSparks escape rooms', template: '%s | QSparks' }, description: 'Three cooperative escape rooms by QuEST@EEE.', icons: LOGO, robots: { index: false } };
export const viewport: Viewport = { themeColor: '#0F151A', width: 'device-width', initialScale: 1 };
export default function Layout({ children }: { children: ReactNode }) { return <html lang="en-GB"><head><link rel="stylesheet" href={LETTERS} precedence="default" /></head><body><a className="skip" href="#main">Skip to the page</a>{children}</body></html>; }
