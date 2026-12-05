import Link from 'next/link';
import { Search } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="text-center space-y-3">
        <p className="flex items-center justify-center gap-2 text-xl">
          <Search aria-hidden="true" className="size-5" /> 찾으시는 페이지가 없어요.
        </p>
        <Link href="/" className="underline text-sm">홈으로</Link>
      </div>
    </div>
  );
}
