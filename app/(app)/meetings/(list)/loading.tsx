import { LoadingContent } from '@/components/layout/LoadingContent';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

function MeetingCardSkeleton() {
  return (
    <Card>
      <CardContent className="flex gap-3 p-4">
        <Skeleton className="h-20 w-16 shrink-0" />
        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-3 w-2/3" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      </CardContent>
    </Card>
  );
}

export default function MeetingsLoading() {
  return (
    <LoadingContent label="모임 목록을 불러오는 중이에요.">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">모임</h1>
          <Skeleton className="h-11 w-24" />
        </div>
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-foreground">다가오는 모임</h2>
          <MeetingCardSkeleton />
        </section>
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-foreground">지난 모임</h2>
          <div className="flex justify-between gap-2">
            <Skeleton className="h-11 w-24" />
            <Skeleton className="h-11 w-24" />
          </div>
          <MeetingCardSkeleton />
          <MeetingCardSkeleton />
        </section>
      </div>
    </LoadingContent>
  );
}
