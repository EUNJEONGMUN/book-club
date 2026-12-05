'use client';

import { useRef, useState, type RefObject } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

type ConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  confirmLabel: string;
  pendingLabel?: string;
  finalFocus?: RefObject<HTMLElement | null>;
  // Close on success. A failed action leaves the dialog open for another attempt.
  onConfirm: () => Promise<boolean>;
};

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  pendingLabel = '처리 중...',
  finalFocus,
  onConfirm,
}: ConfirmDialogProps) {
  const cancelButton = useRef<HTMLButtonElement>(null);
  const confirming = useRef(false);
  const [pending, setPending] = useState(false);

  function handleOpenChange(nextOpen: boolean) {
    if (!confirming.current) onOpenChange(nextOpen);
  }

  async function handleConfirm() {
    if (!open || confirming.current) return;
    confirming.current = true;
    setPending(true);
    try {
      if (await onConfirm()) onOpenChange(false);
    } finally {
      confirming.current = false;
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent showCloseButton={false} initialFocus={cancelButton} finalFocus={finalFocus}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <DialogFooter>
          <Button ref={cancelButton} type="button" variant="outline" disabled={pending} onClick={() => handleOpenChange(false)}>
            취소
          </Button>
          <Button type="button" variant="destructive" disabled={pending} onClick={handleConfirm}>
            {pending ? (
              <><Loader2 aria-hidden="true" className="size-4 motion-safe:animate-spin" />{pendingLabel}</>
            ) : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
