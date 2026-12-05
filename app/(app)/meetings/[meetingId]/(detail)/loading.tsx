import { LoadingContent } from '@/components/layout/LoadingContent';
import { Skeleton } from '@/components/ui/skeleton';

export default function MeetingDetailLoading() {
  return (
    <LoadingContent label="모임 상세를 불러오는 중이에요.">
      <div className="space-y-6">
        <div className="space-y-2">
          <div className="-mt-2 flex items-center justify-between">
            <Skeleton className="h-11 w-24" />
            <Skeleton className="size-11 rounded-lg" />
          </div>
          <div className="flex gap-3">
            <Skeleton className="h-28 w-20 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </div>
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
        <div className="space-y-3">
          <Skeleton className="h-6 w-16" />
          <Skeleton className="h-12 w-full rounded-lg" />
        </div>
        <div className="space-y-3">
          <Skeleton className="h-6 w-20" />
          <Skeleton className="h-16 w-full rounded-xl" />
        </div>
      </div>
    </LoadingContent>
  );
}
