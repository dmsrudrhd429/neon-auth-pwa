'use client';

import { useSyncExternalStore, useCallback, useState, useEffect } from 'react';

/**
 * PWA 설치 프롬프트 이벤트 인터페이스
 */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/**
 * Window 객체에 확장 속성을 추가한 타입
 */
interface WindowWithDeferredPrompt extends Window {
  deferredPrompt?: BeforeInstallPromptEvent;
}

/**
 * PWA 설치 상태를 나타내는 타입
 */
interface InstallState {
  canInstall: boolean;
  isInstalled: boolean;
  prompt: BeforeInstallPromptEvent | null;
}

/**
 * PWA 설치 상태의 초기값
 */
const INITIAL_STATE: InstallState = { canInstall: false, isInstalled: false, prompt: null };

/**
 * 현재 앱이 standalone 모드(설치된 상태)로 실행 중인지 확인
 */
function checkStandalone(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  // iOS Safari의 standalone 모드 확인
  if ('standalone' in window.navigator && window.navigator.standalone === true) {
    return true;
  }

  // display-mode: standalone 미디어 쿼리 확인
  return window.matchMedia('(display-mode: standalone)').matches;
}

/**
 * PWA 설치 가능 상태를 관리하는 React 훅
 * 
 * @example
 * ```tsx
 * function InstallButton() {
 *   const { canInstall, isInstalled, prompt } = useInstallPrompt();
 *   
 *   if (!canInstall) return null;
 *   
 *   return (
 *     <button onClick={() => prompt?.prompt()}>
 *       앱 설치
 *     </button>
 *   );
 * }
 * ```
 */
function useInstallPrompt(): InstallState {
  const [state, setState] = useState<InstallState>(INITIAL_STATE);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // 이미 standalone 모드인지 확인
    if (checkStandalone()) {
      setState({ canInstall: false, isInstalled: true, prompt: null });
      return;
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      // 기본 동작 방지 (Chrome 등에서 자동으로 표시되는 것을 막음)
      e.preventDefault();
      setState({
        canInstall: true,
        isInstalled: false,
        prompt: e as BeforeInstallPromptEvent,
      });
    };

    const handleAppInstalled = () => {
      setState({ canInstall: false, isInstalled: true, prompt: null });
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  return state;
}

/**
 * 앱 설치 프롬프트를 표시하는 함수를 반환하는 훅
 */
function useInstallApp(prompt: BeforeInstallPromptEvent | null): () => Promise<void> {
  return useCallback(async (): Promise<void> => {
    if (!prompt) {
      console.warn('설치 프롬프트를 사용할 수 없습니다.');
      return;
    }

    try {
      // 설치 프롬프트 표시
      await prompt.prompt();

      // 사용자의 응답 대기
      const { outcome } = await prompt.userChoice;

      if (outcome === 'accepted') {
        console.log('사용자가 앱 설치를 수락했습니다.');
      } else {
        console.log('사용자가 앱 설치를 취소했습니다.');
      }
    } catch (error) {
      console.error('앱 설치 중 오류가 발생했습니다:', error);
    }
  }, [prompt]);
}

export { useInstallPrompt, useInstallApp };
export type { BeforeInstallPromptEvent, InstallState };
