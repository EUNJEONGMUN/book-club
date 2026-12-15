import { requireMember } from '@/lib/auth/membership';
import { notFound } from 'next/navigation';
import { FileText, ImageIcon } from 'lucide-react';
import { getMeetingDetail } from '@/lib/queries/meetings';
import { getCurrentProfile, getActiveMembers } from '@/lib/queries/members';
import { getMeetingDetailNavigation, type MeetingDetailSearchParams } from '@/lib/meeting-navigation';
import { canEditMeeting } from '@/lib/meeting-permissions';
import { getMeetingReviews } from '@/lib/queries/reviews';
import { getKoreanMeetingDateTime, hasMeetingDayEnded, hasMeetingStarted } from '@/lib/meeting-time';
import { MeetingDetailHeader } from '@/components/meeting/MeetingDetailHeader';
import { MeetingSectionTitle } from '@/components/meeting/MeetingSectionTitle';
import { DiscussionQuestionList } from '@/components/meeting/DiscussionQuestionList';
import { DiscussionQuestionForm } from '@/components/meeting/DiscussionQuestionForm';
import { DiscussionFileUploader } from '@/components/meeting/DiscussionFileUploader';
import { MeetingReviews } from '@/components/meeting/MeetingReviews';
import { AttendanceSummary } from '@/components/meeting/AttendanceSummary';
import { AttendanceSection } from '@/components/meeting/AttendanceSection';

export default async function MeetingDetailPage({ params, searchParams }: {
  params: Promise<{ meetingId: string }>;
  searchParams: Promise<MeetingDetailSearchParams>;
}) {
  const [{ meetingId }, navigation] = await Promise.all([params, searchParams]);
  const { user, role: myRole } = await requireMember();
  const meeting = await getMeetingDetail(meetingId);
  if (!meeting) notFound();
  const me = await getCurrentProfile();
  const isCreator = user.id === meeting.created_by;
  const canEdit = canEditMeeting(meeting, user.id, myRole);
  const isAdmin = myRole === 'admin';
  const reviews = await getMeetingReviews(meeting.id);
  const isPastMeeting = hasMeetingStarted(meeting.scheduled_at);
  const isMeetingDayEnded = hasMeetingDayEnded(meeting.scheduled_at);
  const attendee = isMeetingDayEnded ? null : me;
  const listYear = isMeetingDayEnded ? Number(getKoreanMeetingDateTime(meeting.scheduled_at).date.slice(0, 4)) : undefined;
  const { fromHome, bookshelfYear, search } = getMeetingDetailNavigation(navigation, listYear);

  const canEditAttendance = isPastMeeting && (isCreator || isAdmin);
  const eligibleMembers = canEditAttendance
    ? (await getActiveMembers()).map((m) => ({ user_id: m.user_id, display_name: m.display_name }))
    : [];

  return (
    <div className="space-y-6">
      <MeetingDetailHeader
        meeting={meeting}
        canEdit={canEdit}
        canDelete={isCreator}
        editHref={`/meetings/${meetingId}/edit${search}`}
        fromHome={fromHome}
        listYear={listYear}
        bookshelfYear={bookshelfYear}
      />
      {attendee && (
        <AttendanceSection
          meetingId={meeting.id}
          initialAttendances={meeting.attendances}
          viewerProfile={attendee}
          eligibleMembers={eligibleMembers}
          canEdit={canEditAttendance}
          inDetail
        />
      )}
      <section className="space-y-3">
        <MeetingSectionTitle>발제 자료</MeetingSectionTitle>
        {canEdit && (
          <DiscussionFileUploader
            meetingId={meeting.id}
            currentFileUrl={meeting.discussion_file_url ?? null}
            currentFileName={meeting.discussion_file_name ?? null}
          />
        )}
        {!canEdit && meeting.discussion_file_url && (() => {
          const url = meeting.discussion_file_url;
          const storedName = meeting.discussion_file_name;
          const isPdf = /\.pdf(\?|$)/i.test(url);
          const FileIcon = isPdf ? FileText : ImageIcon;
          let fallback = '';
          try {
            fallback = decodeURIComponent(url.split('/').pop()?.split('?')[0] ?? '');
          } catch {
            fallback = url.split('/').pop()?.split('?')[0] ?? '';
          }
          const name = storedName || fallback || '발제 파일';
          const downloadUrl = storedName ? `${url}?download=${encodeURIComponent(storedName)}` : url;
          return (
            <a
              href={downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 p-3 bg-muted/50 rounded-xl border border-border text-sm text-foreground hover:bg-muted transition-colors"
            >
              <FileIcon aria-hidden="true" className="size-4 shrink-0" />
              {name}
            </a>
          );
        })()}
      </section>
      {!attendee && (
        <AttendanceSummary
          meetingId={meeting.id}
          attendances={meeting.attendances}
          eligibleMembers={eligibleMembers}
          canEdit={canEditAttendance}
          inDetail
        />
      )}
      <DiscussionQuestionList meetingId={meeting.id} questions={meeting.questions} canEdit={canEdit} />
      {canEdit && (
        <DiscussionQuestionForm meetingId={meeting.id} />
      )}
      <MeetingReviews
        meetingId={meeting.id}
        initialOwn={reviews.own}
        others={reviews.others}
        isPastMeeting={isPastMeeting}
      />
    </div>
  );
}
