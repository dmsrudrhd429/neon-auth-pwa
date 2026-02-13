'use client';

import { useSyncExternalStore } from 'react';

/**
 * useOnlineStatus 훅의 반환 타입
 * @interface UseOnlineStatusReturn
 */
interface UseOnlineStatusReturn {
  /** 현재 온라인 상태인지 여부 */
  isOnline: boolean;
  /** 현재 오프라인 상태인지 여부 */
  isOffline: boolean;
}

/**
 * 브라우저의 네트워크 연결 상태를 구독하는 함수
 * online과 offline 이벤트를 감지하여 콜백을 실행합니다.
 * 
 * @param callback - 네트워크 상태 변경 시 호출될 콜백 함수
 * @returns 구독 해제 함수 (cleanup)
 */
function subscribe(callback: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);

  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

/**
 * 현재 네트워크 연결 상태를 반환하는 함수
 * 
 * @returns navigator.onLine 값 (boolean)
 */
function getSnapshot(): boolean {
  return navigator.onLine;
}

/**
 * 서버 사이드 렌더링(SSR) 환경에서 사용할 기본값을 반환하는 함수
 * 서버에서는 navigator 객체가 없으므로 기본적으로 true(온라인)를 반환합니다.
 * 
 * @returns SSR 환경의 기본값 (true)
 */
function getServerSnapshot(): boolean {
  return true;
}

/**
 * 브라우저의 온라인/오프라인 네트워크 상태를 감지하는 React 훅
 * 
 * useSyncExternalStore를 사용하여 navigator.onLine API와 'online', 'offline' 
 * 이벤트를 구독합니다. SSR 환경에서도 안전하게 작동하며, 서버에서는 
 * 기본적으로 true(온라인) 상태를 반환합니다.
 * 
 * @example
 * ```tsx
 * function NetworkStatus() {
 *   const { isOnline, isOffline } = useOnlineStatus();
 *   
 *   return (
 *     <div>
 *       {isOnline ? '🟢 온라인' : '🔴 오프라인'}
 *       {isOffline && <p>네트워크 연결을 확인해주세요.</p>}
 *     </div>
 *   );
 * }
 * ```
 * 
 * @returns {UseOnlineStatusReturn} 현재 네트워크 상태 객체
 * @returns {boolean} returns.isOnline - 온라인 상태 여부
 * @returns {boolean} returns.isOffline - 오프라인 상태 여부
 */
function useOnlineStatus(): UseOnlineStatusReturn {
  const isOnline = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  return {
    isOnline,
    isOffline: !isOnline,
  };
}

export { useOnlineStatus };
export type { UseOnlineStatusReturn };
