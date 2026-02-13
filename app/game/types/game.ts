/**
 * 버블 레벨에 따른 반지름 가져오기
 */
export function getBubbleRadius(level: BubbleLevel): number {
  return BUBBLE_SIZES[level] / 2;
}

/**
 * 랜덤 버블 레벨 생성
 * 게임 시작/버블 발사 후 새로운 버블을 생성
 */
export function generateRandomBubbleLevel(): BubbleLevel {
  // 1-5 레벨만 랜덤 생성 (6, 7은 합성으로만 생성)
  const level = Math.floor(Math.random() * 5) + 1;
  return level as BubbleLevel;
}

/**
 * 터치 이벤트에서 좌표 추출
 * 터치와 마우스 이벤트를 통일된 인터페이스로 변환
 */

import type Matter from 'matter-js';

// 버블 레벨 (1-7)
export type BubbleLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7;

// 버블 객체 인터페이스
export interface Bubble {
  id: string;
  level: BubbleLevel;
  body: Matter.Body;
}

// 버블 크기 설정
export const BUBBLE_SIZES: Record<BubbleLevel, number> = {
  1: 40,
  2: 56,
  3: 72,
  4: 88,
  5: 104,
  6: 120,
  7: 136,
};

// 버블 색상 설정
export const BUBBLE_COLORS: Record<BubbleLevel, string> = {
  1: '#ff9a9e', // 연한 핑크
  2: '#fad0c4', // 연한 살구
  3: '#f6d365', // 노란색
  4: '#84fab0', // 민트
  5: '#a8edea', // 하늘색
  6: '#d299c2', // 복숭아
  7: '#fa709a', // 진한 핑크
};

// 버블 글로우 색상 설정 (네온 효과용)
export const BUBBLE_GLOW_COLORS: Record<BubbleLevel, string> = {
  1: 'rgba(255, 154, 158, 0.6)', // 핑크 코랄 글로우
  2: 'rgba(250, 208, 196, 0.6)', // 피치 오렌지 글로우
  3: 'rgba(246, 211, 101, 0.6)', // 레몬 크림 글로우
  4: 'rgba(132, 250, 176, 0.6)', // 민트 초록 글로우
  5: 'rgba(168, 237, 234, 0.6)', // 시안 블루 글로우
  6: 'rgba(210, 153, 194, 0.6)', // 라벤더 퍼플 글로우
  7: 'rgba(250, 112, 154, 0.8)', // 홀로그램 수박 글로우
};

// 투척 설정
export const SHOOTING_CONFIG = {
  // 최소 투척 거리 (픽셀)
  minDragDistance: 20,
  // 최대 투척 거리 (픽셀)
  maxDragDistance: 200,
  // 최소 힘 크기
  minForce: 0.02,
  // 최대 힘 크기
  maxForce: 0.08,
  // 힘 배율
  forceMultiplier: 0.0003,
  // 발사 각도 제한 (라디안) - 상단 180도만 허용
  maxAngle: Math.PI,
  // 터치 타겟 크기 (44px - 접근성 기준)
  touchTargetSize: 44,
} as const;

// 게임 상태 인터페이스
export interface GameState {
  // 점수
  score: number;
  // 최고 점수
  highScore: number;
  // 현재 버블 레벨 (발사될 버블)
  currentBubble: BubbleLevel;
  // 다음 버블 레벨 (미리보기)
  nextBubble: BubbleLevel;
  // 게임 오버 여부
  isGameOver: boolean;
  // 투척 중 여부
  isShooting: boolean;
  // 발사 위치 (화면 하단 중앙)
  shootPosition: { x: number; y: number };
  // 마지막 리셋 시간 (타임스탬프) - 초기화 후 발생한 머지만 점수로 인정
  lastResetTime: number;
}

// 게임 액션 인터페이스
export interface GameActions {
  // 점수 추가
  addScore: (points: number) => void;
  // 현재 버블 발사 후 다음 버블로 교체
  shootBubble: () => void;
  // 새로운 버블 레벨 생성 (1-5 범위)
  generateNewBubble: () => BubbleLevel;
  // 게임 오버 설정
  setGameOver: (isOver: boolean) => void;
  // 투척 상태 설정
  setShooting: (isShooting: boolean) => void;
  // 발사 위치 설정
  setShootPosition: (position: { x: number; y: number }) => void;
  // 게임 리셋
  resetGame: () => void;
  // 버블 머지 기록 (통계 업데이트)
  recordMerge: (level: BubbleLevel) => void;
  // 피버 타임 트리거 (Lv7 달성 시)
  triggerFeverTime: () => void;
}

// 머지 통계 인터페이스
export interface MergeStats {
  totalMerges: number;
  mergeCountByLevel: Record<BubbleLevel, number>;
  maxLevelReached: BubbleLevel;
  feverTimeCount: number;
}

// 투척 결과 인터페이스
export interface ShootingResult {
  // 발사 각도 (라디안)
  angle: number;
  // 힘의 크기
  force: number;
  // 발사 가능 여부
  isValid: boolean;
}

// 터치/마우스 이벤트 위치
export interface PointerPosition {
  x: number;
  y: number;
}
