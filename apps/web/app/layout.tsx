import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Fredoka } from 'next/font/google';
import './globals.css';

const fredoka = Fredoka({ subsets: ['latin'], variable: '--font-fun', display: 'swap' });

export const metadata: Metadata = {
  title: 'Overseer',
  description: 'A 3D office where your Claude Code sessions work as animated characters.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fredoka.variable}>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
