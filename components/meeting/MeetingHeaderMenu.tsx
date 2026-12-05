'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { MoreVertical, Pencil, Trash2 } from 'lucide-react';
import { deleteMeeting } from '@/lib/actions/meetings';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function MeetingHeaderMenu({
  meetingId,
  editHref,
  bookshelfYear,
  canEdit,
  canDelete,
}: {
  meetingId: string;
  editHref: string;
  bookshelfYear?: number;
  canEdit: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  async function handleDelete() {
    try {
      const result = await deleteMeeting(meetingId, bookshelfYear);
      if (result && !result.ok) {
        toast.error(result.error);
        return false;
      }
      return true;
    } catch (err) {
      if (err instanceof Error && err.message === 'NEXT_REDIRECT') return true;
      toast.error('삭제에 실패했어요.');
      return false;
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              ref={menuButton}
              variant="ghost"
              size="icon"
              className="size-11 shrink-0 text-muted-foreground hover:text-foreground"
              aria-label="모임 메뉴"
            />
          }
        >
          <MoreVertical className="w-5 h-5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={6} className="min-w-44 p-1.5 space-y-0.5">
          {canEdit && (
            <DropdownMenuItem
              className="py-2.5 gap-2"
              onClick={() => router.push(editHref)}
            >
              <Pencil className="w-4 h-4" />
              모임 정보 수정
            </DropdownMenuItem>
          )}
          {canDelete && (
            <DropdownMenuItem className="py-2.5 gap-2" variant="destructive" onClick={() => setConfirmOpen(true)}>
              <Trash2 className="w-4 h-4" />
              모임 삭제
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="모임을 삭제하시겠어요?"
        description="관련 참석 정보와 발제문도 함께 삭제돼요."
        confirmLabel="삭제"
        pendingLabel="삭제 중..."
        finalFocus={menuButton}
        onConfirm={handleDelete}
      />
    </>
  );
}
