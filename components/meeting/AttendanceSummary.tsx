'use client';

import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Pencil, Check, X, Plus, ChevronDown } from 'lucide-react';
import { setAttendanceFor, deleteAttendance } from '@/lib/actions/attendance';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { MeetingSectionTitle } from './MeetingSectionTitle';
import type { Attendance, AttendanceStatus, Profile } from '@/lib/types';

type AttendanceWithProfile = Attendance & { profile: Profile };

type MemberOption = {
  user_id: string;
  display_name: string;
};

const VIEW_STATUSES: { value: AttendanceStatus; label: string; bg: string; text: string; countColor: string; summaryColor: string; divider: string }[] = [
  { value: 'attending', label: '참석', bg: 'bg-info', text: 'text-info-foreground', countColor: 'text-info-foreground', summaryColor: 'text-info-foreground', divider: 'border-info-border' },
  { value: 'not_attending', label: '불참', bg: 'bg-danger', text: 'text-danger-foreground', countColor: 'text-danger-foreground', summaryColor: 'text-danger-foreground', divider: 'border-danger-border' },
  { value: 'undecided', label: '미정', bg: 'bg-warning', text: 'text-warning-foreground', countColor: 'text-warning-foreground', summaryColor: 'text-warning-foreground', divider: 'border-warning-border' },
];

export function AttendanceSummary({
  meetingId,
  attendances,
  eligibleMembers = [],
  canEdit = false,
  inDetail = false,
}: {
  meetingId: string;
  attendances: AttendanceWithProfile[];
  /** 편집 모드의 "추가하기" pool 계산용 (active 멤버 전체) */
  eligibleMembers?: MemberOption[];
  /** true면 "수정" 버튼 노출. 호스트/admin이 지난 모임 정정용. */
  canEdit?: boolean;
  inDetail?: boolean;
}) {
  const [editing, setEditing] = useState(false);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        {inDetail ? <MeetingSectionTitle>참석 현황</MeetingSectionTitle> : <p className="text-sm font-medium">참석 현황</p>}
        {canEdit && (
          editing ? (
            <Button variant="outline" size="sm" onClick={() => setEditing(false)} className="h-7 gap-1 rounded-lg text-xs">
              <Check className="w-3.5 h-3.5" />
              완료
            </Button>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => setEditing(true)} className="h-7 gap-1 rounded-lg text-xs text-muted-foreground">
              <Pencil className="w-3.5 h-3.5" />
              수정
            </Button>
          )
        )}
      </div>

      {editing ? (
        // EditPanel은 자기 자신의 로컬 state(initial=attendances)로 optimistic 편집.
        // editing=false로 돌아오면 prop(attendances)에서 다시 읽음 (서버 refresh 반영).
        <EditPanel
          key={editing ? 'editing' : 'view'}
          meetingId={meetingId}
          initial={attendances}
          eligibleMembers={eligibleMembers}
        />
      ) : (
        // 보기 모드 — prop 직접 사용. AttendanceToggle 같은 외부 변경 후
        // router.refresh()로 prop 갱신되면 자동 반영.
        <ViewGrid items={attendances} inDetail={inDetail} />
      )}
    </div>
  );
}

function ViewGrid({ items, inDetail }: { items: AttendanceWithProfile[]; inDetail: boolean }) {
  const grouped = (status: AttendanceStatus) => items.filter((a) => a.status === status);
  const radius = inDetail ? 'rounded-xl' : 'rounded-lg';
  return (
    <div className="grid grid-cols-3 gap-2 items-start">
      {VIEW_STATUSES.map((s) => {
        const members = grouped(s.value);
        return (
          <div key={s.value} className={`${s.bg} ${radius} p-3 space-y-2`}>
            <div className="text-center">
              <p className={`text-xs font-medium ${s.text}`}>{s.label}</p>
              <p className={`text-2xl font-bold ${s.countColor}`}>{members.length}</p>
            </div>
            {members.length > 0 && (
              <details className={`group text-xs border-t pt-2 ${s.divider}`}>
                <summary className={`flex min-h-11 cursor-pointer list-none items-center justify-center gap-1 text-center select-none ${s.summaryColor}`}>
                  <span aria-hidden="true" className="group-open:hidden">▶</span>
                  <span aria-hidden="true" className="hidden group-open:inline">▼</span>
                  <span>명단 보기</span>
                </summary>
                <ul className="mt-2 space-y-1">
                  {members.map((a) => (
                    <li key={a.id} className={`${s.text} truncate`}>· {a.profile.display_name}</li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        );
      })}
    </div>
  );
}

function EditPanel({
  meetingId,
  initial,
  eligibleMembers,
}: {
  meetingId: string;
  initial: AttendanceWithProfile[];
  eligibleMembers: MemberOption[];
}) {
  // optimistic 편집용 로컬 state — 부모의 key prop으로 view→edit 전환 시 새로 초기화됨
  const [items, setItems] = useState(initial);
  const attending = items.filter((a) => a.status === 'attending');
  const notAttending = items.filter((a) => a.status === 'not_attending');
  const recordedUserIds = new Set(
    items.filter((a) => a.status === 'attending' || a.status === 'not_attending').map((a) => a.user_id)
  );
  const available = eligibleMembers.filter((m) => !recordedUserIds.has(m.user_id));

  const [pending, startTransition] = useTransition();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AttendanceWithProfile | null>(null);

  async function handleDelete() {
    if (!deleteTarget || pending) return false;
    const userId = deleteTarget.user_id;
    const prev = items;
    setItems((cur) => cur.filter((a) => a.user_id !== userId));
    try {
      const r = await deleteAttendance(meetingId, userId);
      if (r.ok) return true;
      toast.error(r.error);
    } catch {
      toast.error('참석 기록 삭제 결과를 확인하지 못했어요.');
    }
    setItems(prev);
    return false;
  }

  function handleAdd(userId: string, displayName: string, status: AttendanceStatus) {
    const prev = items;
    const optimistic: AttendanceWithProfile = {
      id: `temp-${userId}`,
      meeting_id: meetingId,
      user_id: userId,
      status,
      updated_at: new Date().toISOString(),
      profile: { id: userId, display_name: displayName } as Profile,
    };
    setItems((cur) => [...cur.filter((a) => a.user_id !== userId), optimistic]);
    startTransition(async () => {
      const r = await setAttendanceFor(meetingId, userId, status);
      if (!r.ok) {
        setItems(prev);
        toast.error(r.error);
      }
    });
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 items-start">
        <EditColumn
          label="참석"
          members={attending}
          bg="bg-info"
          text="text-info-foreground"
          countColor="text-info-foreground"
          divider="border-info-border"
          onDelete={setDeleteTarget}
          pending={pending}
        />
        <EditColumn
          label="불참"
          members={notAttending}
          bg="bg-danger"
          text="text-danger-foreground"
          countColor="text-danger-foreground"
          divider="border-danger-border"
          onDelete={setDeleteTarget}
          pending={pending}
        />
      </div>

      <div className="border border-border rounded-xl p-3 bg-muted/50 space-y-2">
        <button
          type="button"
          onClick={() => setPickerOpen((v) => !v)}
          className="w-full flex items-center justify-between text-sm font-medium text-foreground"
        >
          <span className="flex items-center gap-1.5">
            <Plus className="w-4 h-4" />
            추가하기
            <span className="text-xs text-muted-foreground">({available.length}명 추가 가능)</span>
          </span>
          <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${pickerOpen ? 'rotate-180' : ''}`} />
        </button>
        {pickerOpen && (
          available.length === 0 ? (
            <p className="text-xs text-muted-foreground px-1">추가할 멤버가 없어요.</p>
          ) : (
            <ul className="space-y-1.5">
              {available.map((m) => (
                <li key={m.user_id} className="flex items-center gap-2 text-sm">
                  <span className="flex-1 truncate text-foreground">{m.display_name}</span>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => handleAdd(m.user_id, m.display_name, 'attending')}
                    className="text-xs px-2 py-1 rounded-lg bg-info text-info-foreground hover:bg-info-border transition-colors disabled:opacity-50"
                  >
                    참석으로
                  </button>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => handleAdd(m.user_id, m.display_name, 'not_attending')}
                    className="text-xs px-2 py-1 rounded-lg bg-danger text-danger-foreground hover:bg-danger-border transition-colors disabled:opacity-50"
                  >
                    불참으로
                  </button>
                </li>
              ))}
            </ul>
          )
        )}
      </div>
      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}
        title="이 참석 기록을 지울까요?"
        description={deleteTarget ? `${deleteTarget.profile.display_name}님의 참석 기록을 삭제해요.` : undefined}
        confirmLabel="삭제"
        pendingLabel="삭제 중..."
        onConfirm={handleDelete}
      />
    </div>
  );
}

function EditColumn({
  label,
  members,
  bg,
  text,
  countColor,
  divider,
  onDelete,
  pending,
}: {
  label: string;
  members: AttendanceWithProfile[];
  bg: string;
  text: string;
  countColor: string;
  divider: string;
  onDelete: (attendance: AttendanceWithProfile) => void;
  pending: boolean;
}) {
  return (
    <div className={`${bg} rounded-xl p-3 space-y-2`}>
      <div className="text-center">
        <p className={`text-xs font-medium ${text}`}>{label}</p>
        <p className={`text-2xl font-bold ${countColor}`}>{members.length}</p>
      </div>
      {members.length > 0 && (
        <ul className={`space-y-1 border-t pt-2 ${divider}`}>
          {members.map((a) => (
            <li key={a.id} className={`flex items-center gap-1.5 text-xs ${text}`}>
              <span className="flex-1 truncate">{a.profile.display_name}</span>
              <button
                type="button"
                disabled={pending}
                onClick={() => onDelete(a)}
                className="inline-grid size-11 shrink-0 place-items-center rounded-lg hover:bg-card/60 transition-colors disabled:opacity-50"
                title="삭제"
              >
                <X className="w-3 h-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
