'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Pencil, Trash2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { updateQuestion, deleteQuestion } from '@/lib/actions/questions';
import type { DiscussionQuestion } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { MeetingSectionTitle } from './MeetingSectionTitle';
import { MarkdownEditor, MarkdownModeTabs, PREVIEW_PROSE } from '@/components/meeting/MarkdownEditor';

export function DiscussionQuestionList({
  meetingId,
  questions,
  canEdit,
}: {
  meetingId: string;
  questions: DiscussionQuestion[];
  canEdit: boolean;
}) {
  return (
    <div className="space-y-2">
      <MeetingSectionTitle>발제문 {questions.length}개</MeetingSectionTitle>
      {questions.length === 0 && (
        <p className="text-sm text-muted-foreground">아직 등록된 질문이 없어요.</p>
      )}
      <ul className="space-y-2">
        {questions.map((q, i) => (
          <li key={q.id} className="border rounded-xl p-3 bg-card">
            <QuestionItem index={i + 1} question={q} meetingId={meetingId} editable={canEdit} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function QuestionItem({
  index,
  question,
  meetingId,
  editable,
}: {
  index: number;
  question: DiscussionQuestion;
  meetingId: string;
  editable: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(question.content);
  const [mode, setMode] = useState<'text' | 'preview'>('text');
  const [confirmOpen, setConfirmOpen] = useState(false);

  async function save() {
    const r = await updateQuestion(question.id, meetingId, { content: text });
    if (!r.ok) return toast.error(r.error);
    setEditing(false);
  }

  async function remove() {
    try {
      const r = await deleteQuestion(question.id, meetingId);
      if (r.ok) return true;
      toast.error(r.error);
    } catch {
      toast.error('질문 삭제 결과를 확인하지 못했어요.');
    }
    return false;
  }

  if (editing) {
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-foreground">발제문 입력</p>
          {mode === 'text' && (
            <span className="text-xs text-muted-foreground">**굵게**, *기울임*, {'>'} 인용구</span>
          )}
        </div>
        <MarkdownEditor
          value={text}
          onChange={setText}
          mode={mode}
          onRequestTextMode={() => setMode('text')}
          rows={4}
          className="bg-muted/50 border-border"
        />
        <div className="flex items-center justify-between">
          <MarkdownModeTabs mode={mode} onChange={setMode} />
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" className="rounded-lg" onClick={() => { setText(question.content); setMode('text'); setEditing(false); }}>
              취소
            </Button>
            <Button size="sm" className="rounded-lg" onClick={save}>
              저장
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const questionNumber = <span className="text-sm font-semibold text-muted-foreground">Q{index}.</span>;

  return (
    <div>
      {editable && (
        <div className="mb-1 flex items-center justify-between gap-2">
          {questionNumber}
          <div className="flex shrink-0 gap-1">
            <Button size="icon" variant="ghost" className="size-11" aria-label={`질문 ${index} 수정`} onClick={() => setEditing(true)}>
              <Pencil className="w-4 h-4" />
            </Button>
            <Button size="icon" variant="ghost" className="size-11" aria-label={`질문 ${index} 삭제`} onClick={() => setConfirmOpen(true)}>
              <Trash2 className="w-4 h-4 text-danger-foreground" />
            </Button>
          </div>
          <ConfirmDialog
            open={confirmOpen}
            onOpenChange={setConfirmOpen}
            title={`질문 ${index}번을 삭제할까요?`}
            confirmLabel="삭제"
            pendingLabel="삭제 중..."
            onConfirm={remove}
          />
        </div>
      )}
      <div className="min-w-0 overflow-x-auto [overflow-wrap:anywhere]">
        {!editable && <span className="mr-2">{questionNumber}</span>}
        <div className={editable ? PREVIEW_PROSE : `inline ${PREVIEW_PROSE} [&>p]:inline`}>
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{question.content}</ReactMarkdown>
        </div>
      </div>
    </div>
  );
}
