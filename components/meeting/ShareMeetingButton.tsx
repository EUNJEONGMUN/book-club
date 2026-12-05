'use client';

import { Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { shareMeetingLink } from '@/lib/share-meeting';

export function ShareMeetingButton() {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="size-11 text-muted-foreground hover:text-foreground"
      aria-label="모임 링크 공유"
      title="모임 링크 공유"
      onClick={() => shareMeetingLink(window.location.href)}
    >
      <Share2 aria-hidden="true" className="size-5" />
    </Button>
  );
}
