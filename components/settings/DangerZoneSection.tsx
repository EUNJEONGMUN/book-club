'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { leaveMembership } from '@/lib/actions/club';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
export function DangerZoneSection({ clubName, isAdmin }: { clubName: string; isAdmin: boolean }) {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  if (isAdmin) return null;
  async function handleLeave() {
    try {
      const result = await leaveMembership();
      if (!result.ok) {
        toast.error(result.error);
        return false;
      }
      toast.success(`${clubName}에서 탈퇴했어요.`);
      router.push('/onboarding');
      router.refresh();
      return true;
    } catch {
      toast.error('탈퇴 결과를 확인하지 못했어요.');
      return false;
    }
  }
  return <section className="space-y-3 border-t pt-4">
    <p className="text-sm text-muted-foreground">탈퇴하면 모임 기록을 더 이상 볼 수 없어요.</p>
    <Button variant="outline" onClick={() => setConfirmOpen(true)}>모임 탈퇴</Button>
    <ConfirmDialog
      open={confirmOpen}
      onOpenChange={setConfirmOpen}
      title={`“${clubName}”에서 탈퇴할까요?`}
      description="다시 참여하려면 초대코드로 가입 신청을 해야 해요."
      confirmLabel="탈퇴"
      onConfirm={handleLeave}
    />
  </section>;
}
