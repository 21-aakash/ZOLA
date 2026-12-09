import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Zencalorie — AI Calorie & Macro Tracker',
  description: 'Calm, AI-powered calorie and macro tracking by text or photo.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: 'system-ui, -apple-system, sans-serif', background: '#edf3e4', color: '#1b2413' }}>
        {children}
      </body>
    </html>
  );
}
