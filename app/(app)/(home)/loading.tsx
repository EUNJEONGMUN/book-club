import { LoadingContent } from '@/components/layout/LoadingContent';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function HomeLoading() {
  return (
    <LoadingContent label="홈을 불러오는 중이에요.">
      <div className="space-y-4">
        <Skeleton className="h-7 w-48" />
        <Card>
          <CardContent className="space-y-4 p-4">
            <div className="flex gap-3">
              <Skeleton className="h-28 w-20 shrink-0" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-3 w-10" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            </div>
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </CardContent>
        </Card>
      </div>
    </LoadingContent>
  );
}
