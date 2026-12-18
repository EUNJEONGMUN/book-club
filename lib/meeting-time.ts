const meetingDateTimeFormatter = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function getKoreanMeetingDateTime(value: string | Date) {
  const parts = Object.fromEntries(
    meetingDateTimeFormatter.formatToParts(new Date(value)).map(({ type, value }) => [type, value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}`,
    weekday: parts.weekday,
  };
}

export function getKoreanMeetingDayDifference(scheduledAt: string, now = new Date()): number {
  const meetingDate = getKoreanMeetingDateTime(scheduledAt).date;
  const currentDate = getKoreanMeetingDateTime(now).date;
  // Treat the Seoul date labels as UTC midnights to subtract calendar days.
  return (Date.parse(`${meetingDate}T00:00:00Z`) - Date.parse(`${currentDate}T00:00:00Z`)) / 86_400_000;
}

/** 다가오는/지난 모임을 나누는 기준: 한국 시간 오늘 0시. 모임 당일은 시작 후에도 다가오는 모임에 남는다. */
export function getKoreanDayStart(now = new Date()): Date {
  return new Date(`${getKoreanMeetingDateTime(now).date}T00:00:00+09:00`);
}

/** 모임 날짜(한국 시간)가 지났는지. 본인 참석 여부는 이때까지 바꿀 수 있다. */
export function hasMeetingDayEnded(scheduledAt: string, now = new Date()): boolean {
  return Date.parse(scheduledAt) < getKoreanDayStart(now).getTime();
}

export function hasMeetingStarted(scheduledAt: string, now = Date.now()): boolean {
  return Date.parse(scheduledAt) <= now;
}

/** `2026.11.22` — 한줄 평 등 날짜만 필요한 자리. */
export function formatMeetingDate(value: string | Date): string {
  return getKoreanMeetingDateTime(value).date.replace(/-/g, '.');
}

/** `2026-11-22 14:30` — 신청자 접수 시각 등 분까지 필요한 자리. */
export function formatMeetingDateTime(value: string | Date): string {
  const { date, time } = getKoreanMeetingDateTime(value);
  return `${date} ${time}`;
}
