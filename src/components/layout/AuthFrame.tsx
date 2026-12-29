import type { ReactNode } from 'react';
import { Mascot } from '@/components/common/Mascot';

const AuthFrame = ({ title, detail, children }: { title: string; detail?: string; children: ReactNode }) => (
  <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 py-8">
    <div className="flex items-center gap-3">
      <Mascot size={64} />
      <span className="font-display text-5xl font-bold tracking-[-.045em] text-deep">cooky</span>
    </div>
    <div className="w-full max-w-[400px] rounded-[20px] bg-card p-5 md:p-6">
      <h1 className="text-2xl">{title}</h1>
      {detail && <p className="mt-1 text-muted-foreground">{detail}</p>}
      <div className="mt-4">{children}</div>
    </div>
  </main>
);

export default AuthFrame;
