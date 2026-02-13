/**
 * 게임 상태 관리 (Zustand)
 * 
 * Dan Abramov의 상태 관리 원칙:
 * - 단일 진실 공급원 (Single source of truth)
 * - 읽기 전용 상태 (Immutability)
 * - 순수 함수로 상태 변경 (Pure reducers)
 * - 선택적 구독으로 성능 최적화
 * 
 * 추가된 기능:
 * - 버블 머지(합성) 추적
 * - Lv7(수박) 달성 체크 및 피버 타임
 * - 머지 카운트 통계
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  type GameState,
  type GameActions,
  type BubbleLevel,
  generateRandomBubbleLevel,
  BUBBLE_SIZES,
} from '../types/game';

// 머지 통계 인터페이스
interface MergeStats {
  totalMerges: number;
  mergeCountByLevel: Record<BubbleLevel, number>;
  maxLevelReached: BubbleLevel;
  feverTimeCount: number;
}

// 초기 상태
const initialState: Omit<GameState, keyof GameActions> = {
  score: 0,
  highScore: 0,
  currentBubble: 1 as BubbleLevel,
  nextBubble: 2 as BubbleLevel,
  isGameOver: false,
  isShooting: false,
  shootPosition: { x: 0, y: 0 },
  lastResetTime: 0, // 마지막 리셋 시간 (타임스탬프)
};

// 초기 머지 통계
const initialMergeStats: MergeStats = {
  totalMerges: 0,
  mergeCountByLevel: {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
    6: 0,
    7: 0,
  },
  maxLevelReached: 1,
  feverTimeCount: 0,
};

// 레벨별 점수
const LEVEL_SCORES: Record<BubbleLevel, number> = {
  1: 10,
  2: 20,
  3: 40,
  4: 80,
  5: 160,
  6: 320,
  7: 640,
};

// 확장된 Game Store 타입
interface GameStore extends GameState, GameActions {
  // 머지 통계
  mergeStats: MergeStats;
  // 피버 타임 상태
  isFeverTime: boolean;
  // 디버깅용
  _debugState: () => void;
}

/**
 * 사용자별 sessionStorage 키 생성
 * 현재 로그인한 사용자의 이메일 기반
 * 
 * 보안 개선: localStorage → sessionStorage 변경
 * 브라우저 탭/창 닫히면 데이터 자동 삭제
 */
function getUserStorageKey(): string {
  // 클라이언트 사이드에서만 실행
  if (typeof window === 'undefined') {
    return 'merge-bubble-game-storage-guest';
  }

  // sessionStorage에서 마지막 로그인한 사용자 확인
  // 마이그레이션: localStorage에 있으면 이동
  let lastUser = sessionStorage.getItem('merge-bubble-last-user');

  // 마이그레이션: localStorage에서 sessionStorage로 이동
  if (!lastUser) {
    const legacyUser = localStorage.getItem('merge-bubble-last-user');
    if (legacyUser) {
      sessionStorage.setItem('merge-bubble-last-user', legacyUser);
      localStorage.removeItem('merge-bubble-last-user');
      lastUser = legacyUser;
      console.log('[GameStore] Migrated user data from localStorage to sessionStorage');
    }
  }

  if (lastUser) {
    // 이메일에서 특수문자 제거하여 키 생성
    const userId = lastUser.replace(/[^a-zA-Z0-9]/g, '');
    return `merge-bubble-game-storage-${userId}`;
  }

  // 사용자 정보가 없으면 게스트용 키 사용 (데이터 격리를 위해 무작위 ID)
  return 'merge-bubble-game-storage-guest';
}

/**
 * 게임 스토어 생성
 *
 * persist 미들웨어로 sessionStorage에 최고 점수 저장 (사용자별)
 * 상태 변경은 항상 새 객체 생성 (불변성)
 *
 * 보안 개선: localStorage → sessionStorage 변경
 * - 브라우저 탭/창 닫히면 게임 데이터 자동 삭제
 * - XSS 공격 범위 제한 (탭 단위 격리)
 */
export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      ...initialState,
      mergeStats: { ...initialMergeStats },
      isFeverTime: false,

      /**
       * 점수 추가
       * 합성된 버블 레벨에 따라 점수 계산
       */
      addScore: (points: number) => {
        set((state) => {
          const newScore = state.score + points;
          const newHighScore = Math.max(state.highScore, newScore);
          
          return {
            score: newScore,
            highScore: newHighScore,
          };
        });
      },

      /**
       * 버블 발사 후 다음 버블로 교체
       * currentBubble -> 발사됨
       * nextBubble -> currentBubble
       * 새로운 랜덤 레벨 -> nextBubble
       */
      shootBubble: () => {
        set((state) => ({
          currentBubble: state.nextBubble,
          nextBubble: generateRandomBubbleLevel(),
          isShooting: true,
        }));
      },

      /**
       * 새로운 버블 레벨 생성
       * 1-5 레벨 중 랜덤 선택
       */
      generateNewBubble: () => {
        return generateRandomBubbleLevel();
      },

      /**
       * 게임 오버 상태 설정
       */
      setGameOver: (isOver: boolean) => {
        set({ isGameOver: isOver });
      },

      /**
       * 투척 중 상태 설정
       * 물리 시뮬레이션 중에는 추가 발사 방지
       */
      setShooting: (isShooting: boolean) => {
        set({ isShooting });
      },

      /**
       * 발사 위치 설정
       * 캔버스 크기 변경 시 업데이트
       */
      setShootPosition: (position: { x: number; y: number }) => {
        set({ shootPosition: position });
      },

      /**
       * 게임 리셋
       * 모든 상태를 초기값으로 되돌림
       */
      resetGame: () => {
        const now = Date.now();
        set({
          ...initialState,
          highScore: get().highScore, // 최고 점수는 유지
          mergeStats: { ...initialMergeStats },
          isFeverTime: false,
          currentBubble: generateRandomBubbleLevel(),
          nextBubble: generateRandomBubbleLevel(),
          lastResetTime: now, // 리셋 시간 기록
        });
        console.log('[GameStore] Game reset at:', now);
      },

      /**
       * 머지(합성) 기록
       * 통계 업데이트 및 Lv7 달성 체크
       */
      recordMerge: (level: BubbleLevel) => {
        set((state) => {
          const newMergeCountByLevel = {
            ...state.mergeStats.mergeCountByLevel,
            [level]: state.mergeStats.mergeCountByLevel[level] + 1,
          };

          const newMaxLevelReached = Math.max(
            state.mergeStats.maxLevelReached,
            level
          ) as BubbleLevel;

          return {
            mergeStats: {
              ...state.mergeStats,
              totalMerges: state.mergeStats.totalMerges + 1,
              mergeCountByLevel: newMergeCountByLevel,
              maxLevelReached: newMaxLevelReached,
            },
          };
        });
      },

      /**
       * 피버 타임 트리거
       * Lv7(수박) 달성 시 호출
       */
      triggerFeverTime: () => {
        set((state) => ({
          isFeverTime: true,
          mergeStats: {
            ...state.mergeStats,
            feverTimeCount: state.mergeStats.feverTimeCount + 1,
          },
        }));

        // 피버 타임은 5초 후 자동 종료
        setTimeout(() => {
          set({ isFeverTime: false });
          console.log('[GameStore] Fever time ended');
        }, 5000);

        console.log('[GameStore] Fever time triggered!');
      },

      /**
       * 디버깅용 상태 출력
       */
      _debugState: () => {
        console.log('[GameStore] Current state:', get());
      },
    }),
    {
      name: getUserStorageKey(),
      // sessionStorage에 저장 (보안 강화: 탭 종료 시 자동 삭제)
      storage: {
        getItem: (name) => {
          if (typeof window === 'undefined') return null;
          const str = sessionStorage.getItem(name);
          return str ? JSON.parse(str) : null;
        },
        setItem: (name, value) => {
          if (typeof window !== 'undefined') {
            sessionStorage.setItem(name, JSON.stringify(value));
          }
        },
        removeItem: (name) => {
          if (typeof window !== 'undefined') {
            sessionStorage.removeItem(name);
          }
        },
      },
      // sessionStorage에 저장할 필드만 선택
      partialize: (state) => ({
        highScore: state.highScore,
        mergeStats: state.mergeStats,
      }) as GameStore,
    }
  )
);

/**
 * 선택자(Selector) 함수들
 * React 리렌더링 최적화를 위해 사용
 * 
 * 사용 예:
 * const score = useGameStore(selectScore);
 * // score만 변경될 때만 리렄더링
 */

export const selectScore = (state: GameStore) => state.score;
export const selectHighScore = (state: GameStore) => state.highScore;
export const selectCurrentBubble = (state: GameStore) => state.currentBubble;
export const selectNextBubble = (state: GameStore) => state.nextBubble;
export const selectIsGameOver = (state: GameStore) => state.isGameOver;
export const selectIsShooting = (state: GameStore) => state.isShooting;
export const selectShootPosition = (state: GameStore) => state.shootPosition;
export const selectMergeStats = (state: GameStore) => state.mergeStats;
export const selectIsFeverTime = (state: GameStore) => state.isFeverTime;

// 액션 선택자
export const selectAddScore = (state: GameStore) => state.addScore;
export const selectShootBubble = (state: GameStore) => state.shootBubble;
export const selectSetShooting = (state: GameStore) => state.setShooting;
export const selectResetGame = (state: GameStore) => state.resetGame;
export const selectSetShootPosition = (state: GameStore) => state.setShootPosition;
export const selectRecordMerge = (state: GameStore) => state.recordMerge;
export const selectTriggerFeverTime = (state: GameStore) => state.triggerFeverTime;

/**
 * 레벨별 점수 계산 헬퍼
 */
export function calculateMergeScore(level: BubbleLevel): number {
  return LEVEL_SCORES[level] || 0;
}

/**
 * 두 버블 합성 시 점수 계산
 */
export function calculateMergeTotalScore(level: BubbleLevel): number {
  // 합성된 버블의 다음 레벨 점수를 부여
  const nextLevel = (level + 1) as BubbleLevel;
  return LEVEL_SCORES[nextLevel] || LEVEL_SCORES[level];
}

/**
 * 통계 요약 헬퍼
 */
export function getMergeStatsSummary(stats: MergeStats): string {
  const { totalMerges, maxLevelReached, feverTimeCount } = stats;
  return `
=== 머지 통계 ===
총 합성 횟수: ${totalMerges}
최고 레벨: ${maxLevelReached}
피버 타임: ${feverTimeCount}회
  `.trim();
}
