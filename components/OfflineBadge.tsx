'use client';

import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { WifiOff } from 'lucide-react';

/**
 * 오프라인 상태를 표시하는 상단 고정 배지 컴포넌트
 *
 * 사용자의 네트워크 연결이 끊겼을 때 화면 상단에 표시되는 경고 배지입니다.
 * useOnlineStatus 훅을 사용하여 네트워크 상태를 감지하며, 오프라인일 때만 렌더링됩니다.
 *
 * @example
 * ```tsx
 * // layout.tsx에 추가하여 전역적으로 사용
 * export default function RootLayout({ children }) {
 *   return (
 *     <html>
 *       <body>
 *         <OfflineBadge />
 *         {children}
 *       </body>
 *     </html>
 *   );
 * }
 * ```
 */
function OfflineBadge(): React.ReactElement | null {
  const { isOffline } = useOnlineStatus();

  // 온라인 상태일 때는 아무것도 렌더링하지 않음
  if (!isOffline) {
    return null;
  }

  return (
    <div
      role="alert"
      aria-live="polite"
      className="fixed top-0 left-0 right-0 z-50 animate-in slide-in-from-top-full duration-300 ease-out"
    >
      <div className="flex h-10 items-center justify-center gap-2 bg-amber-500 px-4 shadow-lg">
        <WifiOff className="h-4 w-4 shrink-0 text-white" aria-hidden="true" />
        <span className="text-sm font-medium text-white">
          인터넷 연결이 필요합니다
        </span>
      </div>
    </div>
  );
}

export { OfflineBadge };
