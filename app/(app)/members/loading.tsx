import { LoadingContent } from '@/components/layout/LoadingContent';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function MembersLoading() {
  return (
    <LoadingContent label="멤버 목록을 불러오는 중이에요.">
      <div className="space-y-4">
        <Skeleton className="h-5 w-20" />
        <Card className="overflow-hidden">
          <ul className="divide-y divide-border">
            {[1, 2, 3].map((row) => (
              <li key={row} className="flex items-center gap-3 p-4">
                <Skeleton className="size-10 shrink-0 rounded-full" />
                <div className="min-w-0 flex-1 space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-3 w-36 max-w-full" />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </LoadingContent>
  );
}
