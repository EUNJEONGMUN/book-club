'use client';

import { Suspense, use, useState } from 'react';
import { getKoreanMeetingDateTime } from '@/lib/meeting-time';
import { ChevronUp, ChevronDown } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { SeasonalMemberIcon } from '@/components/theme/SeasonalIcon';
import type { MemberWithStats, MemberHistoryItem } from '@/lib/queries/members';

type Props = {
  member: MemberWithStats;
  history: Promise<MemberHistoryItem[]>;
  defaultExpanded: boolean;
};

export function MemberCard({ member, history, defaultExpanded }: Props) {
  return (
    <div className="px-4 py-4 flex gap-3">
      <Avatar className="w-12 h-12 shrink-0">
        <AvatarImage src={member.avatar_url ?? undefined} alt={member.display_name} />
        <AvatarFallback data-slot="member-avatar" className="bg-muted text-muted-foreground text-base font-medium">
          <SeasonalMemberIcon memberId={member.user_id}>
            {member.display_name.slice(0, 1)}
          </SeasonalMemberIcon>
        </AvatarFallback>
      </Avatar>
      <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3">
        <div>
          <div className="flex items-center gap-2">
            <p className="font-semibold text-foreground truncate">{member.display_name}</p>
            {member.role === 'admin' && (
              <span className="text-xs bg-warning text-warning-foreground px-2 py-0.5 rounded-full font-medium shrink-0">
                admin
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            참석 {member.attended_count}회 · 발제 {member.hosted_count}회
          </p>
        </div>
        <Suspense fallback={defaultExpanded && (
          <span role="status" className="col-span-2 mt-3 text-xs text-muted-foreground">
            이력을 불러오는 중이에요.
          </span>
        )}>
          <MemberHistory name={member.display_name} history={history} defaultExpanded={defaultExpanded} />
        </Suspense>
      </div>
    </div>
  );
}

function MemberHistory({ name, history, defaultExpanded }: {
  name: string;
  history: Promise<MemberHistoryItem[]>;
  defaultExpanded: boolean;
}) {
  const items = use(history);
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <>
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
        aria-expanded={expanded}
        aria-label={`${name}님의 이력 ${items.length}건 ${expanded ? '접기' : '펼치기'}`}
      >
        이력 {items.length}건
        {expanded ? (
          <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
        ) : (
          <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
        )}
      </button>
      {expanded && items.length > 0 && (
        <ul className="col-span-2 mt-3 space-y-2">
          {items.map((item) => (
            <li key={item.meeting_id} className="flex items-center gap-3 text-sm">
              <span className="text-muted-foreground tabular-nums shrink-0 w-14">
                {getKoreanMeetingDateTime(item.scheduled_at).date.slice(0, 7).replace('-', '.')}
              </span>
              <span className="text-foreground truncate flex-1">{item.book_title}</span>
              {item.is_host && (
                <span className="text-xs bg-warning text-warning-foreground px-2 py-0.5 rounded-full font-medium shrink-0">
                  발제
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
