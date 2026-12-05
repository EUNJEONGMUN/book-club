'use client';

import type { AttendanceStatus } from '@/lib/types';
import { cn } from '@/lib/utils';
import { MeetingSectionTitle } from './MeetingSectionTitle';

const OPTIONS: { value: AttendanceStatus; label: string }[] = [
  { value: 'attending', label: '참석' },
  { value: 'not_attending', label: '불참' },
  { value: 'undecided', label: '미정' },
];

/**
 * Controlled — 상태/액션 호출은 부모 (AttendanceSection)에서.
 * 이 컴포넌트는 prop status 강조 + onChange 콜백만.
 */
export function AttendanceToggle({
  status,
  onChange,
  inDetail = false,
}: {
  status: AttendanceStatus | null;
  onChange: (s: AttendanceStatus) => void;
  inDetail?: boolean;
}) {
  return (
    <div className="space-y-2">
      {inDetail ? <MeetingSectionTitle>내 참석 여부</MeetingSectionTitle> : <p className="text-sm font-medium">내 참석 여부</p>}
      <div className="grid grid-cols-3 gap-2">
        {OPTIONS.map((o) => (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={cn(
              'py-3 border text-sm font-medium transition',
              inDetail ? 'rounded-lg' : 'rounded',
              status === o.value
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-card text-foreground border-border hover:bg-muted/50'
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
