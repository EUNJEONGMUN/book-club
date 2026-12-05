import { LoadingContent } from '@/components/layout/LoadingContent';
import { Skeleton } from '@/components/ui/skeleton';

export default function SettingsLoading() {
  return (
    <LoadingContent label="설정을 불러오는 중이에요.">
      <div className="space-y-8 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">설정</h1>
        <div className="flex items-center gap-4 rounded-2xl border border-border/80 bg-card p-5 shadow-sm">
          <Skeleton className="size-14 shrink-0 rounded-full" />
          <Skeleton className="h-6 w-32" />
        </div>
        <section className="space-y-3">
          <h2 className="px-1 text-sm font-semibold text-muted-foreground">내 그룹</h2>
          <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
            <div className="px-5 py-4"><Skeleton className="h-5 w-28" /></div>
            <div className="px-5 py-4"><Skeleton className="h-5 w-24" /></div>
            <div className="px-5 py-4"><Skeleton className="h-5 w-20" /></div>
          </div>
        </section>
      </div>
    </LoadingContent>
  );
}
