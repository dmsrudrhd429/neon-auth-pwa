'use client';

import dynamic from 'next/dynamic';
import { useState, useEffect } from 'react';
import { GameUI } from './components/GameUI';
import { GameIntro } from './components/GameIntro';
import { useGameStore } from './store/gameStore';
import { authClient, tokenManager } from '@/lib/auth';
import { User, LogOut } from 'lucide-react';

// 사용자별 게임 데이터 관리 키
const LAST_USER_KEY = 'merge-bubble-last-user';

const GameCanvas = dynamic(
  () => import('./components/GameCanvas').then(mod => mod.GameCanvas),
  { 
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex items-center justify-center bg-cyan-400/30 backdrop-blur-sm rounded-lg">
        <div className="text-white text-xl font-bold drop-shadow-md">게임 로딩 중...</div>
      </div>
    )
  }
);

export default function GamePage() {
  const [gameStarted, setGameStarted] = useState(false);
  const [gameKey, setGameKey] = useState(0);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const { resetGame, isGameOver, highScore } = useGameStore();

  useEffect(() => {
    const getUser = async () => {
      try {
        const session = await authClient.getSession();
        if (session.data?.user) {
          const currentUserEmail = session.data.user.email || null;
          setUserEmail(currentUserEmail);
          
          // 사용자 변경 감지 및 데이터 초기화
          if (currentUserEmail) {
            const lastUser = localStorage.getItem(LAST_USER_KEY);
            
            if (lastUser !== currentUserEmail) {
              // 새로운 사용자 - 게임 데이터 초기화
              console.log('[Game] New user detected:', currentUserEmail);
              localStorage.setItem(LAST_USER_KEY, currentUserEmail);
              
              // 최고 점수 초기화 (Zustand persist 데이터)
              const storageKey = `merge-bubble-game-storage-${currentUserEmail.replace(/[^a-zA-Z0-9]/g, '')}`;
              const existingData = localStorage.getItem(storageKey);
              
              if (!existingData) {
                // 이 사용자의 데이터가 없으면 새로 시작 (0점)
                console.log('[Game] Resetting game data for new user');
                resetGame();
                // highScore를 0으로 설정
                useGameStore.setState({ highScore: 0 });
              }
            }
          }
        }
      } catch (error) {
        console.error('Failed to get user:', error);
      }
    };
    getUser();
  }, [resetGame]);
  
  const handleStart = () => {
    resetGame(); // 게임 상태 초기화 (랜덤 버블 레벨 생성)
    setGameStarted(true);
  };
  
  const handleReset = () => {
    resetGame(); // 게임 상태 초기화
    setGameKey(prev => prev + 1); // GameCanvas 리마운트
  };

  const handleLogout = async () => {
    try {
      // Neon Auth 서버에 로그아웃 요청 (CORS 오류 가능성 있음)
      await authClient.signOut();
    } catch (error) {
      // CORS/Origin 오류 시에도 로컬 토큰은 삭제
      console.warn('Server logout failed (possibly CORS), clearing local tokens:', error);
    } finally {
      // 로컬 토큰 강제 삭제 (CORS 오류와 무관하게 실행)
      tokenManager.clearAll();
      setUserEmail(null);
      
      // 로컬 스토리지 정리
      localStorage.removeItem('merge-bubble-last-user');
      
      // 쿠키 수동 삭제 (Neon Auth 세션 쿠키)
      document.cookie = 'session=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
      
      // 로그아웃 후 인증 페이지로 이동
      setTimeout(() => {
        window.location.href = '/auth';
      }, 100);
    }
  };
  
  return (
    <div className="min-h-screen relative bg-gradient-to-b from-cyan-300 via-cyan-400 to-blue-500">
      {!gameStarted ? (
        <GameIntro onStart={handleStart} />
      ) : (
        <div className="min-h-screen p-4">
          <div className="max-w-6xl mx-auto">
            {/* 로그인 상태 표시 + 로그아웃 버튼 */}
            {userEmail && (
              <div className="absolute top-6 right-6 z-50 flex items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" style={{ color: '#0369a1' }} />
                  <span style={{ color: '#0369a1', fontSize: '12px', fontWeight: 500, letterSpacing: '0.02em' }}>
                    {userEmail.split('@')[0]}님
                  </span>
                </div>
                {/* 로그아웃 버튼 (항상 표시) */}
                <button
                  onClick={handleLogout}
                  className="flex items-center justify-center w-7 h-7 rounded-full transition-all duration-200 hover:opacity-80 hover:scale-110"
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.5)',
                    border: '1px solid rgba(255, 255, 255, 0.7)',
                    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
                  }}
                  title="로그아웃"
                >
                  <LogOut className="w-3.5 h-3.5" style={{ color: '#0369a1' }} />
                </button>
              </div>
            )}
            <div className="text-center" style={{ zIndex: 100, marginBottom: '60px' }}>
              <h1 
                className="leading-none"
                style={{
                  fontSize: '52px',
                  fontWeight: '900',
                  fontFamily: 'var(--font-fredoka), "Comic Sans MS", cursive, sans-serif',
                  letterSpacing: '0.06em',
                  background: 'linear-gradient(180deg, #FFEB3B 0%, #FFC107 50%, #FF9800 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                  filter: 'drop-shadow(0 3px 0 #E65100) drop-shadow(0 6px 0 #BF360C) drop-shadow(0 8px 4px rgba(0,0,0,0.25))',
                  WebkitTextStroke: '2.5px #1565C0'
                }}
              >
                MERGE
              </h1>
              <h2 
                className="leading-none -mt-1"
                style={{
                  fontSize: '52px',
                  fontWeight: '900',
                  fontFamily: 'var(--font-fredoka), "Comic Sans MS", cursive, sans-serif',
                  letterSpacing: '0.06em',
                  background: 'linear-gradient(180deg, #FFEB3B 0%, #FFC107 50%, #FF9800 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                  filter: 'drop-shadow(0 3px 0 #E65100) drop-shadow(0 6px 0 #BF360C) drop-shadow(0 8px 4px rgba(0,0,0,0.25))',
                  WebkitTextStroke: '2.5px #1565C0'
                }}
              >
                BUBBLE
              </h2>
            </div>
            
            <div className="flex gap-3" style={{ height: '520px' }}>
              <div className="flex-[3] flex flex-col gap-3 h-full">
                <div className="flex-1 bg-white/10 backdrop-blur-sm rounded-xl overflow-hidden border border-white/30">
                  <GameCanvas key={gameKey} />
                </div>
                {/* 다시 시작 버튼 - 게임 화면 아래쪽 */}
                <button
                  onClick={handleReset}
                  className="font-bold rounded-full transition-all duration-200 mx-auto"
                  style={{
                    fontSize: '18px',
                    fontWeight: '700',
                    backgroundColor: '#FFFFFF',
                    color: '#1e3a8a',
                    boxShadow: '0 4px 15px rgba(255, 255, 255, 0.3), 0 2px 5px rgba(0, 0, 0, 0.1)',
                    border: '3px solid #1e3a8a',
                    padding: '12px 44px'
                  }}
                >
                  다시 시작
                </button>
              </div>
              <GameUI />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
