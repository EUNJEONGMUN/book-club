import type { ReactNode } from 'react';

export function MeetingSectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="text-base font-semibold text-foreground">{children}</h2>;
}
