import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { AttendanceSummary } from '@/components/meeting/AttendanceSummary';
import { DiscussionFileUploader } from '@/components/meeting/DiscussionFileUploader';
import { DiscussionQuestionList } from '@/components/meeting/DiscussionQuestionList';
import { MeetingHeaderMenu } from '@/components/meeting/MeetingHeaderMenu';
import { MeetingReviews } from '@/components/meeting/MeetingReviews';
import { DangerZoneSection } from '@/components/settings/DangerZoneSection';
import { PendingApplicantsList } from '@/components/settings/PendingApplicantsList';

const actions = vi.hoisted(() => ({
  deleteAttendance: vi.fn(),
  deleteMeeting: vi.fn(),
  deleteMyReview: vi.fn(),
  deleteQuestion: vi.fn(),
  leaveMembership: vi.fn(),
  rejectMember: vi.fn(),
  removeDiscussionFile: vi.fn(),
}));

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock('@/lib/actions/attendance', () => ({ deleteAttendance: actions.deleteAttendance, setAttendanceFor: vi.fn() }));
vi.mock('@/lib/actions/meetings', () => ({ deleteMeeting: actions.deleteMeeting }));
vi.mock('@/lib/actions/reviews', () => ({ deleteMyReview: actions.deleteMyReview, upsertMyReview: vi.fn() }));
vi.mock('@/lib/actions/questions', () => ({ deleteQuestion: actions.deleteQuestion, updateQuestion: vi.fn(), addQuestionsInBulk: vi.fn() }));
vi.mock('@/lib/actions/club', () => ({ leaveMembership: actions.leaveMembership, rejectMember: actions.rejectMember, approveMember: vi.fn() }));
vi.mock('@/lib/actions/discussion-files', () => ({
  removeDiscussionFile: actions.removeDiscussionFile,
  prepareDiscussionFileUpload: vi.fn(),
  finishDiscussionFileUpload: vi.fn(),
}));
vi.mock('@/lib/actions/discussion-file-extraction', () => ({ extractQuestionsFromPdf: vi.fn() }));
vi.mock('@/lib/supabase/discussion-file-upload', () => ({ uploadDiscussionFileToStorage: vi.fn() }));

const date = '2026-12-01T00:00:00.000Z';
const fileUrl = 'https://storage.example.test/notes.png';
const attendances = ['가나다', '라마바'].map((name, index) => ({
  id: `attendance-${index}`,
  meeting_id: 'meeting',
  status: 'attending' as const,
  updated_at: date,
  user_id: `member-${index}`,
  profile: { id: `member-${index}`, joined_at: date, display_name: name, avatar_url: null },
}));
const applicants = ['가나다', '라마바'].map((name, index) => ({
  user_id: `applicant-${index}`, display_name: name, joined_at: date,
}));

function clickRowButton(name: string, label: string) {
  const row = screen.getByText(name).closest('li');
  if (!row) throw new Error(`Row missing for ${name}`);
  fireEvent.click(within(row).getByRole('button', { name: label }));
}

beforeEach(() => vi.resetAllMocks());

it.each([
  {
    name: '모임 삭제',
    view: <MeetingHeaderMenu meetingId="meeting" editHref="/meetings/meeting/edit" bookshelfYear={2026} canEdit canDelete />,
    open: async () => {
      fireEvent.click(screen.getByRole('button', { name: '모임 메뉴' }));
      fireEvent.click(await screen.findByRole('menuitem', { name: '모임 삭제' }));
    },
    label: '삭제', action: actions.deleteMeeting, args: ['meeting', 2026],
  },
  {
    name: '모임 탈퇴',
    view: <DangerZoneSection clubName="독서모임" isAdmin={false} />,
    open: () => fireEvent.click(screen.getByRole('button', { name: '모임 탈퇴' })),
    label: '탈퇴', action: actions.leaveMembership, args: [],
  },
  {
    name: '가입 신청 거절',
    view: <PendingApplicantsList initialApplicants={applicants} />,
    open: () => clickRowButton('라마바', '거절'),
    label: '거절', action: actions.rejectMember, args: ['applicant-1'],
  },
  {
    name: '참석 기록 삭제',
    view: <AttendanceSummary meetingId="meeting" attendances={attendances} canEdit />,
    prepare: () => fireEvent.click(screen.getByRole('button', { name: '수정' })),
    open: () => clickRowButton('라마바', '삭제'),
    label: '삭제', action: actions.deleteAttendance, args: ['meeting', 'member-1'],
  },
  {
    name: '발제 질문 삭제',
    view: <DiscussionQuestionList meetingId="meeting" questions={[
      { id: 'question', meeting_id: 'meeting', content: '무엇이 인상 깊었나요?', order_idx: 1, created_at: date },
    ]} canEdit />,
    open: () => fireEvent.click(screen.getByRole('button', { name: '질문 1 삭제' })),
    label: '삭제', action: actions.deleteQuestion, args: ['question', 'meeting'],
  },
  {
    name: '발제 파일 삭제',
    view: <DiscussionFileUploader meetingId="meeting" currentFileUrl={fileUrl} currentFileName="notes.png" />,
    open: () => fireEvent.click(screen.getByRole('button', { name: '발제 파일 삭제' })),
    label: '삭제', action: actions.removeDiscussionFile, args: ['meeting', fileUrl],
  },
  {
    name: '한줄 평 삭제',
    view: <MeetingReviews meetingId="meeting" isPastMeeting others={[]} initialOwn={{
      id: 'review', user_id: 'member-0', display_name: '가나다', avatar_url: null, content: '한줄 평',
      visibility: 'private', created_at: date, updated_at: date,
    }} />,
    open: () => fireEvent.click(screen.getByRole('button', { name: '한줄 평 삭제' })),
    label: '삭제', action: actions.deleteMyReview, args: ['meeting'],
  },
])('$name 취소 시 요청하지 않고 연속 확인 시 한 번만 요청한다', async ({ view, prepare, open, label, action, args }) => {
  const completion = Promise.withResolvers<{ ok: true }>();
  action.mockReturnValue(completion.promise);
  render(view);
  prepare?.();

  await open();
  const dialog = await screen.findByRole('dialog');
  const cancel = within(dialog).getByRole('button', { name: '취소' });
  await waitFor(() => expect(cancel).toHaveFocus());
  fireEvent.click(cancel);
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(action).not.toHaveBeenCalled();

  await open();
  const reopened = await screen.findByRole('dialog');
  const confirm = within(reopened).getByRole('button', { name: label });
  act(() => {
    fireEvent.click(confirm);
    fireEvent.click(confirm);
  });
  expect(action).toHaveBeenCalledExactlyOnceWith(...args);
  expect(confirm).toBeDisabled();
  expect(within(reopened).getByRole('button', { name: '취소' })).toBeDisabled();

  await act(async () => completion.resolve({ ok: true }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(action).toHaveBeenCalledTimes(1);
});

it('참석 기록 삭제 실패 시 해당 기록을 복구하고 다시 확인할 수 있다', async () => {
  actions.deleteAttendance.mockResolvedValueOnce({ ok: false, error: '삭제 실패' });
  render(<AttendanceSummary meetingId="meeting" attendances={attendances} canEdit />);
  fireEvent.click(screen.getByRole('button', { name: '수정' }));
  clickRowButton('라마바', '삭제');

  const dialog = within(await screen.findByRole('dialog'));
  fireEvent.click(dialog.getByRole('button', { name: '삭제' }));
  await waitFor(() => expect(dialog.getByRole('button', { name: '삭제' })).toBeEnabled());
  fireEvent.click(dialog.getByRole('button', { name: '취소' }));
  expect(screen.getByText('라마바')).toBeVisible();
});
