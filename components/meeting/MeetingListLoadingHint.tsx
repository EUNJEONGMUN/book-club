'use client';

import { useEffect, useState } from 'react';
import { useLinkStatus } from 'next/link';
import { Loader2 } from 'lucide-react';

export function MeetingListLoadingHint() {
  const { pending } = useLinkStatus();
  return pending ? <DelayedHint /> : null;
}

function DelayedHint() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(true), 150);
    return () => window.clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return (
    <span role="status" data-slot="meeting-list-loading-hint" className="pointer-events-none fixed bottom-[calc(var(--bottom-nav-height)+0.75rem)] left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-border bg-popover px-3 py-2 text-sm font-medium text-popover-foreground shadow-sm">
      <Loader2 aria-hidden="true" className="size-4 motion-safe:animate-spin" />
      모임 목록을 불러오는 중이에요.
    </span>
  );
}
