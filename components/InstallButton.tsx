'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';
import { useInstallPrompt, useInstallApp } from '@/hooks/useInstallPrompt';

/**
 * PWA 앱 설치 버튼 컴포넌트
 * 
 * 브라우저가 PWA 설치를 지원하고, 아직 설치되지 않은 경우에만 표시됩니다.
 * 사용자가 버튼을 클릭하면 앱 설치 프롬프트가 표시됩니다.
 * 
 * ## 동작 흐름
 * 1. 컴포넌트 마운트 시 beforeinstallprompt 이벤트 리스너 등록
 * 2. beforeinstallprompt 이벤트 발생 시 설치 가능 상태로 변경
 * 3. 버튼 클릭 시 prompt() 메서드 호출하여 설치 다이얼로그 표시
 * 4. appinstalled 이벤트 발생 시 버튼 숨김 (설치 완료)
 * 5. 이미 standalone 모드인 경우 버튼 숨김
 * 
 * ## 사용 예시
 * ```tsx
 * import { InstallButton } from '@/components/InstallButton';
 * 
 * function Header() {
 *   return (
 *     <header>
 *       <h1>My App</h1>
 *       <InstallButton />
 *     </header>
 *   );
 * }
 * ```
 * 
 * @returns {React.ReactElement | null} 설치 버튼 또는 null (설치 불가능한 경우)
 */
function InstallButton(): React.ReactElement | null {
  // PWA 설치 상태 가져오기
  const { canInstall, isInstalled, prompt } = useInstallPrompt();
  // 설치 함수 가져오기
  const installApp = useInstallApp(prompt);

  // 설치 불가능한 경우 (이미 설치됨 또는 beforeinstallprompt 이벤트 미발생)
  if (!canInstall || isInstalled) {
    return null;
  }

  /**
   * 버튼 클릭 핸들러
   * 앱 설치 프롬프트를 표시합니다.
   */
  const handleClick = async (): Promise<void> => {
    await installApp();
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleClick}
      className="gap-2"
      aria-label="앱 설치"
      title="앱을 홈 화면에 설치합니다"
    >
      <Download className="size-4" />
      <span>앱 설치</span>
    </Button>
  );
}

export { InstallButton };
export default InstallButton;
