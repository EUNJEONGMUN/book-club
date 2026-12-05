'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { getSupabaseBrowser } from '@/lib/supabase/client';
import { authPath } from '@/lib/auth/safe-next';
import { createProfile } from '@/lib/actions/profile';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function CompleteProfileForm({ userEmail, next }: { userEmail: string; next: string }) {
  const router = useRouter();
  const supabase = getSupabaseBrowser();
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const profile = await createProfile(displayName);
    setLoading(false);
    if (!profile.ok) return toast.error(profile.error);
    toast.success('가입했어요.');
    router.push(next);
    router.refresh();
  }

  async function cancel() {
    await supabase.auth.signOut();
    router.push(authPath('/login', next));
    router.refresh();
  }

  return (
    <div className="bg-card rounded-2xl shadow-sm border border-border p-6 space-y-4">
      <p className="text-sm text-muted-foreground">
        <span className="font-medium text-foreground">{userEmail}</span>로 로그인되었어요.
        <br />
        모임에서 사용할 이름을 입력해 주세요.
      </p>
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="complete-profile-name" className="text-foreground">이름</Label>
          <Input
            id="complete-profile-name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="홍길동"
            required
            maxLength={20}
            className="bg-muted/50 border-border focus:bg-card"
          />
        </div>
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? '처리 중...' : '완료'}
        </Button>
        <Button type="button" variant="ghost" onClick={cancel} className="w-full text-muted-foreground hover:text-foreground">
          취소 (로그아웃)
        </Button>
      </form>
    </div>
  );
}
