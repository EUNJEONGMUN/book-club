'use server';

import * as Sentry from '@sentry/nextjs';

export type KakaoBook = {
  title: string;
  authors: string[];
  thumbnail: string;
  publisher: string;
};

export async function searchBooks(query: string): Promise<{ ok: true; books: KakaoBook[] } | { ok: false; error: string }> {
  if (!query.trim()) return { ok: true, books: [] };

  const apiKey = process.env.KAKAO_REST_API_KEY;
  if (!apiKey) return { ok: false, error: '검색을 사용할 수 없어요. 관리자에게 문의해 주세요.' };

  try {
    const url = `https://dapi.kakao.com/v3/search/book?query=${encodeURIComponent(query)}&size=8`;
    const res = await fetch(url, {
      headers: { Authorization: `KakaoAK ${apiKey}` },
      cache: 'no-store',
    });

    if (!res.ok) return { ok: false, error: '책 검색에 실패했어요.' };

    const json = await res.json();
    const books: KakaoBook[] = (json.documents ?? []).map((d: {
      title: string;
      authors: string[];
      thumbnail: string;
      publisher: string;
    }) => ({
      title: d.title,
      authors: d.authors,
      thumbnail: d.thumbnail,
      publisher: d.publisher,
    }));

    return { ok: true, books };
  } catch (e) {
    console.error('[searchBooks]', e);
    Sentry.captureException(e, { tags: { action: 'searchBooks' } });
    return { ok: false, error: '네트워크 오류가 발생했어요.' };
  }
}
