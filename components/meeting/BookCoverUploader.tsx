'use client';

import { useRef, useState } from 'react';
import * as Sentry from '@sentry/nextjs';
import { toast } from 'sonner';
import { ImagePlus, X } from 'lucide-react';
import { getSupabaseBrowser } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';

const MAX_SIZE = 5 * 1024 * 1024;
const EXTENSIONS: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

/**
 * 모임 폼의 표지 미리보기 아래 버튼. 표지가 없으면 사진을 올리고, 있으면 지울 수 있다.
 * 미리보기는 폼이 그리고, 이 컴포넌트는 업로드한 공개 URL만 돌려준다.
 */
export function BookCoverUploader({
  hasCover,
  onChange,
}: {
  hasCover: boolean;
  onChange: (url: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const ext = EXTENSIONS[file.type];
    if (!ext) return toast.error('JPG, PNG, WEBP 사진만 올릴 수 있어요.');
    if (file.size > MAX_SIZE) return toast.error('5MB 이하의 사진을 선택해 주세요.');

    setUploading(true);
    try {
      const supabase = getSupabaseBrowser();
      const path = `${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from('book-covers').upload(path, file, { upsert: false });
      if (error) throw error;
      onChange(supabase.storage.from('book-covers').getPublicUrl(path).data.publicUrl);
    } catch (err) {
      console.error('[BookCoverUploader:handleFile]', err);
      Sentry.captureException(err, { tags: { component: 'BookCoverUploader' } });
      toast.error('표지 사진을 올리지 못했어요. 잠시 후 다시 시도해 주세요.');
    } finally {
      setUploading(false);
    }
  }

  if (hasCover) {
    return (
      <Button type="button" variant="ghost" size="sm" className="min-h-11 w-20 gap-1 px-1 text-xs text-muted-foreground" onClick={() => onChange('')}>
        <X aria-hidden="true" className="size-3.5" />
        표지 제거
      </Button>
    );
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        aria-label="표지 사진 파일"
        onChange={handleFile}
        disabled={uploading}
      />
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="min-h-11 w-20 gap-1 px-1 text-xs"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
      >
        {!uploading && <ImagePlus aria-hidden="true" className="size-3.5" />}
        {uploading ? '올리는 중' : '표지 올리기'}
      </Button>
    </>
  );
}
