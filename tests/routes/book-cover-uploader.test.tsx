import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

const { upload, reportError, captureException } = vi.hoisted(() => ({
  upload: vi.fn(),
  reportError: vi.fn(),
  captureException: vi.fn(),
}));
vi.mock('@/lib/supabase/client', () => ({
  getSupabaseBrowser: () => ({
    storage: {
      from: () => ({
        upload,
        getPublicUrl: (path: string) => ({ data: { publicUrl: `https://storage.example.test/book-covers/${path}` } }),
      }),
    },
  }),
}));
vi.mock('@sentry/nextjs', () => ({ captureException }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: reportError } }));

import { BookCoverUploader } from '@/components/meeting/BookCoverUploader';

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

const choose = (file: File) => fireEvent.change(screen.getByLabelText('표지 사진 파일'), { target: { files: [file] } });

it('표지가 없으면 사진을 올려 공개 URL을 돌려준다', async () => {
  upload.mockResolvedValue({ error: null });
  const onChange = vi.fn();
  render(<BookCoverUploader hasCover={false} onChange={onChange} />);

  expect(screen.getByRole('button', { name: '표지 올리기' })).toBeEnabled();
  choose(new File(['cover'], 'cover.HEIC.png', { type: 'image/png' }));

  await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1));
  expect(upload.mock.calls[0][0]).toMatch(/^[0-9a-f-]{36}\.png$/);
  expect(onChange.mock.calls[0][0]).toMatch(/^https:\/\/storage\.example\.test\/book-covers\/[0-9a-f-]{36}\.png$/);
});

it('지원하지 않는 형식이나 5MB를 넘는 사진은 올리지 않는다', () => {
  render(<BookCoverUploader hasCover={false} onChange={vi.fn()} />);
  choose(new File(['gif'], 'cover.gif', { type: 'image/gif' }));
  choose(new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'big.jpg', { type: 'image/jpeg' }));

  expect(upload).not.toHaveBeenCalled();
  expect(reportError).toHaveBeenCalledTimes(2);
});

it('업로드에 실패하면 오류를 기록하고 다시 시도할 수 있다', async () => {
  upload.mockResolvedValue({ error: new Error('storage down') });
  const onChange = vi.fn();
  render(<BookCoverUploader hasCover={false} onChange={onChange} />);
  choose(new File(['cover'], 'cover.jpg', { type: 'image/jpeg' }));

  await waitFor(() => expect(reportError).toHaveBeenCalledTimes(1));
  expect(captureException).toHaveBeenCalledTimes(1);
  expect(onChange).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: '표지 올리기' })).toBeEnabled();
});

it('표지가 있으면 지울 수 있다', () => {
  const onChange = vi.fn();
  render(<BookCoverUploader hasCover onChange={onChange} />);
  fireEvent.click(screen.getByRole('button', { name: '표지 제거' }));
  expect(onChange).toHaveBeenCalledWith('');
});
