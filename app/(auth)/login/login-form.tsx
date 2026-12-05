'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { isAuthError, isAuthRetryableFetchError } from '@supabase/supabase-js';
import { toast } from 'sonner';
import { getSupabaseBrowser } from '@/lib/supabase/client';
import { authPath, sanitizeNext } from '@/lib/auth/safe-next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SeasonalBookIcon } from '@/components/theme/SeasonalIcon';

function getLoginErrorMessage(error: unknown, method: 'email' | 'google') {
  if (isAuthError(error)) {
    if (error.code === 'over_request_rate_limit' || error.status === 429) {
      return '로그인 시도가 너무 많아요. 잠시 후 다시 시도해 주세요.';
    }
    if (method === 'email' && error.code === 'invalid_credentials') {
      return '이메일과 비밀번호를 다시 확인해 주세요.';
    }
    if (method === 'email' && error.code === 'email_not_confirmed') {
      return '가입할 때 받은 메일에서 이메일 인증을 완료해 주세요.';
    }
  }
  if (isAuthRetryableFetchError(error)) {
    return '로그인 서비스에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.';
  }
  return method === 'google'
    ? 'Google 로그인을 시작하지 못했어요. 잠시 후 다시 시도해 주세요.'
    : '로그인하지 못했어요. 잠시 후 다시 시도해 주세요.';
}

export default function LoginForm({ clubName }: { clubName: string }) {
  return (
    <Suspense fallback={null}>
      <LoginContent clubName={clubName} />
    </Suspense>
  );
}

function LoginContent({ clubName }: { clubName: string }) {
  const searchParams = useSearchParams();
  const next = sanitizeNext(searchParams.get('next'));
  const oauthError = searchParams.get('error');
  const oauthMessage = oauthError === 'oauth_cancelled'
    ? 'Google 로그인이 취소됐어요.'
    : oauthError === 'oauth_callback_failed'
      ? '로그인을 완료하지 못했어요. 다시 시도해 주세요.'
      : null;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const supabase = getSupabaseBrowser();

  async function signInEmail(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      window.location.replace(next);
    } catch (error) {
      setLoading(false);
      toast.error(getLoginErrorMessage(error, 'email'));
    }
  }

  async function signInOAuth(provider: 'google') {
    const callbackUrl = new URL(authPath('/auth/callback', next), window.location.origin);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: callbackUrl.toString() },
      });
      if (error) throw error;
    } catch (error) {
      toast.error(getLoginErrorMessage(error, 'google'));
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-muted/50">
      <div className="w-full max-w-sm space-y-8">

        {/* 헤더 */}
        <div className="text-center space-y-2">
          <div className="text-4xl"><SeasonalBookIcon /></div>
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">{clubName}</h1>
          <p className="text-sm text-muted-foreground">함께 책 읽는 사람들</p>
        </div>

        {/* 폼 카드 */}
        <div className="bg-card rounded-2xl shadow-sm border border-border p-6 space-y-5">
          {oauthMessage && (
            <p role="alert" className="rounded-xl border border-warning-border bg-warning p-3 text-sm text-warning-foreground">
              {oauthMessage}
            </p>
          )}
          <form onSubmit={signInEmail} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="login-email" className="text-foreground">이메일</Label>
              <Input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                required
                className="bg-muted/50 border-border focus:bg-card"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="login-password" className="text-foreground">비밀번호</Label>
              <Input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                required
                className="bg-muted/50 border-border focus:bg-card"
              />
            </div>
            <Button
              type="submit"
              disabled={loading}
              className="w-full"
            >
              {loading ? '로그인 중...' : '로그인'}
            </Button>
          </form>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-muted" />
            <span className="text-xs text-muted-foreground">또는</span>
            <div className="flex-1 h-px bg-muted" />
          </div>

          <Button
            variant="outline"
            onClick={() => signInOAuth('google')}
            className="w-full border-border text-foreground hover:bg-muted/50"
          >
            <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Google로 계속하기
          </Button>
        </div>

        <p className="text-sm text-center text-muted-foreground">
          처음이신가요?{' '}
          <Link href={authPath('/signup', next)} className="text-foreground font-medium underline underline-offset-4">
            회원가입
          </Link>
        </p>

      </div>
    </div>
  );
}
