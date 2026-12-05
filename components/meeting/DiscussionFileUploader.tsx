'use client';

import { useRef, useState } from 'react';
import { toast } from 'sonner';
import * as Sentry from '@sentry/nextjs';
import { FileText, ImageIcon, Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { CandidateQuestionsEditor, newCandidate, type Candidate } from '@/components/meeting/CandidateQuestionsEditor';
import {
  prepareDiscussionFileUpload,
  finishDiscussionFileUpload,
  removeDiscussionFile,
} from '@/lib/actions/discussion-files';
import { extractQuestionsFromPdf } from '@/lib/actions/discussion-file-extraction';
import { addQuestionsInBulk } from '@/lib/actions/questions';
import { DISCUSSION_FILE_SIZE_ERROR, DISCUSSION_FILE_TYPES, MAX_DISCUSSION_FILE_BYTES } from '@/lib/discussion-file';
import { uploadDiscussionFileToStorage } from '@/lib/supabase/discussion-file-upload';

type Props = {
  meetingId: string;
  currentFileUrl: string | null;
  currentFileName: string | null;
};

export function DiscussionFileUploader({ meetingId, currentFileUrl, currentFileName }: Props) {
  const [fileUrl, setFileUrl] = useState(currentFileUrl);
  const [displayName, setDisplayName] = useState<string | null>(currentFileName);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [removing, setRemoving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileBusy = uploading || removing;
  const fileControlsDisabled = fileBusy || extracting || saving;

  const isPdf = fileUrl ? /\.pdf(\?|$)/i.test(fileUrl) : false;
  const hasStoredName = displayName != null && displayName.length > 0;
  function safeDecodeBasename(url: string): string {
    const raw = url.split('/').pop()?.split('?')[0] ?? '';
    try { return decodeURIComponent(raw); } catch { return raw; }
  }
  const fileName = hasStoredName
    ? displayName!
    : (fileUrl ? safeDecodeBasename(fileUrl) || (isPdf ? 'PDF 파일' : '이미지 파일') : null);
  const linkHref = fileUrl
    ? (hasStoredName ? `${fileUrl}?download=${encodeURIComponent(displayName!)}` : fileUrl)
    : '#';

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || fileControlsDisabled) return;
    e.target.value = '';
    if (file.size > MAX_DISCUSSION_FILE_BYTES) return toast.error(DISCUSSION_FILE_SIZE_ERROR);
    setUploading(true);
    try {
      const prepared = await prepareDiscussionFileUpload(meetingId, {
        name: file.name,
        size: file.size,
        type: file.type,
      }, fileUrl);
      if (!prepared.ok) return toast.error(prepared.error);

      await uploadDiscussionFileToStorage(file, prepared, setUploadProgress);
      setUploadProgress(100);
      const result = await finishDiscussionFileUpload(meetingId, prepared.ticket)
        .catch(() => finishDiscussionFileUpload(meetingId, prepared.ticket));
      if (!result.ok) return toast.error(result.error);
      setFileUrl(result.url);
      setDisplayName(result.fileName);
      setCandidates([]);
      toast.success('파일을 올렸어요.');
    } catch (e) {
      console.error('[DiscussionFileUploader:handleFileChange]', e);
      Sentry.captureException(e, { tags: { component: 'DiscussionFileUploader', step: 'fileChange' } });
      toast.error('파일 변경 결과를 확인하지 못했어요. 페이지를 새로고침해 확인해 주세요.');
    } finally {
      setUploading(false);
      setUploadProgress(null);
    }
  }

  async function handleRemove() {
    if (fileControlsDisabled) return false;
    setRemoving(true);
    try {
      const r = await removeDiscussionFile(meetingId, fileUrl);
      if (!r.ok) {
        toast.error(r.error);
        return false;
      }
      setFileUrl(null);
      setDisplayName(null);
      setCandidates([]);
      return true;
    } catch {
      toast.error('파일 삭제 결과를 확인하지 못했어요.');
      return false;
    } finally {
      setRemoving(false);
    }
  }

  async function handleExtract() {
    if (!fileUrl || extracting) return;
    setExtracting(true);
    try {
      const result = await extractQuestionsFromPdf(meetingId, fileUrl);
      if (!result.ok) return toast.error(result.error);
      setCandidates(result.questions.map((content) => newCandidate(content)));
      toast.success(`${result.questions.length}개의 질문을 추출했어요.`);
    } catch (e) {
      console.error('[DiscussionFileUploader:handleExtract]', e);
      Sentry.captureException(e, { tags: { component: 'DiscussionFileUploader', step: 'extract' } });
      toast.error('발제문을 추출하지 못했어요. 다시 시도해 주세요.');
    } finally {
      setExtracting(false);
    }
  }

  async function handleSaveCandidates() {
    if (saving) return;
    const filtered = candidates
      .map((c) => c.content.trim())
      .filter((content) => content.length > 0);
    if (filtered.length === 0) return;
    setSaving(true);
    try {
      const result = await addQuestionsInBulk(meetingId, filtered);
      if (!result.ok) return toast.error(result.error);
      toast.success(`${filtered.length}개의 질문을 추가했어요.`);
      setCandidates([]);
    } catch (e) {
      console.error('[DiscussionFileUploader:handleSaveCandidates]', e);
      Sentry.captureException(e, { tags: { component: 'DiscussionFileUploader', step: 'saveCandidates' } });
      toast.error('저장 결과를 확인하지 못했어요. 발제문 목록을 확인한 뒤 다시 시도해 주세요.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept={DISCUSSION_FILE_TYPES.join(',')}
        className="hidden"
        onChange={handleFileChange}
      />
      {/* 현재 파일 */}
      {fileUrl ? (
        <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-xl border border-border">
          {isPdf ? (
            <FileText className="w-5 h-5 text-danger-foreground shrink-0" />
          ) : (
            <ImageIcon className="w-5 h-5 text-info-foreground shrink-0" />
          )}
          <a
            href={linkHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 text-sm text-foreground underline underline-offset-2 truncate"
          >
            {fileName}
          </a>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-lg"
            disabled={fileControlsDisabled}
            onClick={() => inputRef.current?.click()}
          >
            {uploading ? '교체 중...' : '파일 교체'}
          </Button>
          <button
            type="button"
            aria-label="발제 파일 삭제"
            disabled={fileControlsDisabled}
            onClick={() => setConfirmOpen(true)}
            className="inline-grid size-11 shrink-0 place-items-center rounded-lg text-muted-foreground hover:text-danger-foreground transition-colors disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div>
          <Button
            type="button"
            variant="outline"
            className="w-full border-border text-muted-foreground"
            disabled={fileControlsDisabled}
            onClick={() => inputRef.current?.click()}
          >
            {uploading ? (
              <><Loader2 className="w-4 h-4 mr-2 animate-spin" />업로드 중...</>
            ) : (
              '+ PDF 또는 이미지 업로드 (최대 20MB)'
            )}
          </Button>
        </div>
      )}
      {uploadProgress !== null && (
        <p role="status" className="text-sm text-muted-foreground">
          {uploadProgress === 100 ? '업로드한 파일 확인 중…' : `파일 업로드 중 ${uploadProgress}%`}
        </p>
      )}

      {/* PDF → 발제문 생성 */}
      {fileUrl && isPdf && candidates.length === 0 && (
        <div className="space-y-2">
          <Button
            type="button"
            variant="outline"
            className="w-full border-border text-muted-foreground"
            disabled={extracting || fileBusy}
            onClick={handleExtract}
          >
            {extracting ? (
              <><Loader2 className="w-4 h-4 mr-2 animate-spin" />AI가 발제문을 추출하고 있어요...</>
            ) : (
              <><FileText aria-hidden="true" className="size-4" />발제문 생성 (PDF에서 질문 추출)</>
            )}
          </Button>
          {extracting ? (
            <div className="flex items-start gap-2 p-2.5 rounded-xl bg-warning border border-warning-border text-xs text-warning-foreground">
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-medium">PDF를 분석하고 있어요. 보통 30초~2분 정도 걸려요.</p>
                <p className="text-warning-foreground">페이지를 닫지 마시고 잠시만 기다려 주세요.</p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground px-1">PDF에서 질문을 찾는 데 30초~2분 정도 걸려요.</p>
          )}
        </div>
      )}

      {/* 추출된 질문 후보 */}
      {candidates.length > 0 && (
        <CandidateQuestionsEditor
          candidates={candidates}
          onChange={setCandidates}
          onSave={handleSaveCandidates}
          onCancel={() => setCandidates([])}
          saving={saving}
        />
      )}
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="파일을 삭제할까요?"
        description={fileName ? `“${fileName}” 파일을 삭제해요.` : undefined}
        confirmLabel="삭제"
        pendingLabel="삭제 중..."
        onConfirm={handleRemove}
      />
    </div>
  );
}
