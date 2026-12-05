import type { ReactNode } from 'react';

export function LoadingContent({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p role="status" className="sr-only">{label}</p>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}
