'use client';

import { useOptimistic, useTransition, type ComponentProps } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { setAttendance } from '@/lib/actions/attendance';
import { AttendanceToggle } from './AttendanceToggle';
import { AttendanceSummary } from './AttendanceSummary';
import type { Attendance, AttendanceStatus, Profile } from '@/lib/types';

type AttendanceWithProfile = Attendance & { profile: Profile };

/**
 * 모임 당일까지 + 클럽 멤버 케이스 전용: 본인 토글 + 전체 카운트를 한 client wrapper에서 관리.
 * useOptimistic으로 클릭 즉시 본인 status와 카운트가 동시에 업데이트됨.
 * 서버 라운드트립이 끝나면 실제 prop으로 자연 전환.
 */
export function AttendanceSection({
  meetingId,
  initialAttendances,
  viewerProfile,
  eligibleMembers,
  canEdit,
  inDetail = false,
}: {
  meetingId: string;
  initialAttendances: AttendanceWithProfile[];
  viewerProfile: Profile;
  eligibleMembers?: ComponentProps<typeof AttendanceSummary>['eligibleMembers'];
  /** 시작된 모임에서 작성자/관리자가 다른 멤버의 참석을 정정할 때. */
  canEdit?: boolean;
  inDetail?: boolean;
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  const [optimisticAttendances, addOptimistic] = useOptimistic(
    initialAttendances,
    (state: AttendanceWithProfile[], next: AttendanceStatus) => {
      const filtered = state.filter((a) => a.user_id !== viewerProfile.id);
      return [
        ...filtered,
        {
          id: `temp-${viewerProfile.id}`,
          meeting_id: meetingId,
          user_id: viewerProfile.id,
          status: next,
          updated_at: new Date().toISOString(),
          profile: viewerProfile,
        },
      ];
    }
  );

  const myStatus =
    optimisticAttendances.find((a) => a.user_id === viewerProfile.id)?.status ?? null;

  function handleChange(s: AttendanceStatus) {
    startTransition(async () => {
      addOptimistic(s);
      const r = await setAttendance(meetingId, s);
      if (!r.ok) {
        toast.error(r.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <>
      <AttendanceToggle status={myStatus} onChange={handleChange} inDetail={inDetail} />
      <AttendanceSummary meetingId={meetingId} attendances={optimisticAttendances} eligibleMembers={eligibleMembers} canEdit={canEdit} inDetail={inDetail} />
    </>
  );
}
