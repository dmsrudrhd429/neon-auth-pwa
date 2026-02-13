/**
 * 충돌 감지 및 버블 머지(합성) 시스템
 * 
 * Linus Torvalds 원칙 적용:
 * - O(1) 중복 체크: Set을 사용하여 이미 처리된 버블 추적
 * - 단일 이벤트 리스너: 중복 등록 방지
 * - 메모리 효율: WeakMap 대신 명시적 정리
 * - 최소한의 락: 처리 중인 충돌 세트로 중복 방지
 */

import Matter from 'matter-js';
import { canMerge, getNextLevel, getBubbleRadius } from '@/app/game/lib/shooting';
import type { BubbleLevel } from '@/app/game/types/game';
import { createBubble, removeBody } from './physics';

// 머지 콜백 타입
export interface MergeCallbacks {
  onMerge: (level: BubbleLevel, score: number, position: { x: number; y: number }) => void;
  onMaxLevelReached?: (position: { x: number; y: number }) => void;
}

// 머지 시스템 상태
interface MergeSystemState {
  isInitialized: boolean;
  processedPairs: Set<string>; // 이미 처리된 충돌 쌍 추적
  bodiesToRemove: Set<Matter.Body>; // 이번 프레임에서 제거될 바디
  callbacks: MergeCallbacks | null;
}

// 싱글톤 상태
const state: MergeSystemState = {
  isInitialized: false,
  processedPairs: new Set(),
  bodiesToRemove: new Set(),
  callbacks: null,
};

/**
 * 충돌 쌍의 고유 키 생성
 * 중복 체크를 위한 정렬된 키 (idA < idB)
 */
function getCollisionPairKey(bodyA: Matter.Body, bodyB: Matter.Body): string {
  const idA = bodyA.id;
  const idB = bodyB.id;
  return idA < idB ? `${idA}-${idB}` : `${idB}-${idA}`;
}

/**
 * 버블 레벨 추출
 * body.label = "bubble-{level}"
 */
function getBubbleLevel(body: Matter.Body): BubbleLevel | null {
  if (!body.label?.startsWith('bubble-')) return null;
  const level = parseInt(body.label.replace('bubble-', ''), 10);
  if (isNaN(level) || level < 1 || level > 7) return null;
  return level as BubbleLevel;
}

/**
 * 두 버블의 머지 가능 여부 확인
 */
function canBodiesMerge(bodyA: Matter.Body, bodyB: Matter.Body): boolean {
  // 이미 제거 예정인 바디는 무시
  if (state.bodiesToRemove.has(bodyA) || state.bodiesToRemove.has(bodyB)) {
    return false;
  }

  const levelA = getBubbleLevel(bodyA);
  const levelB = getBubbleLevel(bodyB);

  if (!levelA || !levelB) return false;

  return canMerge(levelA, levelB);
}

/**
 * 머지 위치 계산
 * 두 버블의 중간 지점 (무게중심)
 */
function calculateMergePosition(bodyA: Matter.Body, bodyB: Matter.Body): { x: number; y: number } {
  return {
    x: (bodyA.position.x + bodyB.position.x) / 2,
    y: (bodyA.position.y + bodyB.position.y) / 2,
  };
}

/**
 * 충돌 이벤트 핸들러
 * Matter.js collisionStart 이벤트 처리
 */
function handleCollision(event: Matter.IEventCollision<Matter.Engine>): void {
  if (!state.callbacks) return;

  const pairs = event.pairs;

  for (const pair of pairs) {
    const { bodyA, bodyB } = pair;

    // 충돌 쌍 키 생성
    const pairKey = getCollisionPairKey(bodyA, bodyB);

    // 이미 처리된 충돌이면 스킵
    if (state.processedPairs.has(pairKey)) continue;

    // 머지 가능 여부 확인
    if (!canBodiesMerge(bodyA, bodyB)) continue;

    // 머지 처리
    processMerge(bodyA, bodyB, pairKey);
  }

  // 프레임 종료 시 처리된 쌍 정리
  // 다음 requestAnimationFrame에서 정리되도록 예약
  scheduleCleanup();
}

/**
 * 머지 처리
 */
function processMerge(bodyA: Matter.Body, bodyB: Matter.Body, pairKey: string): void {
  const levelA = getBubbleLevel(bodyA)!;
  const levelB = getBubbleLevel(bodyB)!;

  // 같은 레벨이 아니면 무시 (canBodiesMerge에서 이미 체크했지만 방어코드)
  if (levelA !== levelB) return;

  // 다음 레벨 계산
  const nextLevel = getNextLevel(levelA);

  // 머지 위치 계산
  const position = calculateMergePosition(bodyA, bodyB);

  // 처리된 쌍으로 마크
  state.processedPairs.add(pairKey);
  state.bodiesToRemove.add(bodyA);
  state.bodiesToRemove.add(bodyB);

  // 물리 바디 제거
  removeBody(bodyA);
  removeBody(bodyB);

  if (nextLevel) {
    // 새로운 버블 생성
    const radius = getBubbleRadius(nextLevel);
    const newBubble = createBubble(position.x, position.y, radius, nextLevel);

    if (newBubble) {
      // 점수 계산 및 콜백 호출
      const score = calculateMergeScore(levelA);
      state.callbacks!.onMerge(nextLevel, score, position);
    }
  } else {
    // 최대 레벨(7) 달성 - 피버 타임 트리거
    if (state.callbacks!.onMaxLevelReached) {
      state.callbacks!.onMaxLevelReached(position);
    }
    // 최대 레벨 버블은 점수만 부여하고 생성하지 않음 (또는 특수 효과)
    const score = calculateMergeScore(levelA);
    state.callbacks!.onMerge(7 as BubbleLevel, score * 2, position);
  }
}

/**
 * 머지 점수 계산
 * 레벨 1: 10, 레벨 2: 20, 레벨 3: 40, 레벨 4: 80, 레벨 5: 160, 레벨 6: 320, 레벨 7: 640
 */
function calculateMergeScore(mergedLevel: BubbleLevel): number {
  const scores: Record<BubbleLevel, number> = {
    1: 10,
    2: 20,
    3: 40,
    4: 80,
    5: 160,
    6: 320,
    7: 640,
  };
  return scores[mergedLevel] || 10;
}

/**
 * 정리 예약
 * 다음 프레임에서 처리된 쌍 세트 정리
 */
function scheduleCleanup(): void {
  if (state.processedPairs.size === 0) return;

  requestAnimationFrame(() => {
    state.processedPairs.clear();
    state.bodiesToRemove.clear();
  });
}

/**
 * 머지 시스템 초기화
 * Matter.js 엔진에 충돌 리스너 등록
 */
export function initMergeSystem(
  engine: Matter.Engine,
  callbacks: MergeCallbacks
): boolean {
  if (state.isInitialized) {
    console.warn('[Collision] Merge system already initialized');
    return false;
  }

  try {
    // 상태 초기화
    state.processedPairs.clear();
    state.bodiesToRemove.clear();
    state.callbacks = callbacks;

    // 충돌 이벤트 리스너 등록
    Matter.Events.on(engine, 'collisionStart', handleCollision);

    state.isInitialized = true;
    console.log('[Collision] Merge system initialized');

    return true;
  } catch (error) {
    console.error('[Collision] Failed to initialize merge system:', error);
    return false;
  }
}

/**
 * 머지 시스템 정리
 * 이벤트 리스너 제거 및 메모리 정리
 */
export function cleanupMergeSystem(engine: Matter.Engine): void {
  if (!state.isInitialized) return;

  try {
    // 이벤트 리스너 제거
    Matter.Events.off(engine, 'collisionStart', handleCollision);

    // 상태 정리
    state.processedPairs.clear();
    state.bodiesToRemove.clear();
    state.callbacks = null;
    state.isInitialized = false;

    console.log('[Collision] Merge system cleaned up');
  } catch (error) {
    console.error('[Collision] Error during cleanup:', error);
  }
}

/**
 * 머지 시스템 상태 확인
 */
export function isMergeSystemInitialized(): boolean {
  return state.isInitialized;
}

/**
 * 수동으로 버블 머지 실행
 * 특정 상황에서 프로그래매틱하게 머지가 필요할 때 사용
 */
export function manualMerge(
  bodyA: Matter.Body,
  bodyB: Matter.Body,
  callbacks: MergeCallbacks
): boolean {
  if (!canBodiesMerge(bodyA, bodyB)) return false;

  const pairKey = getCollisionPairKey(bodyA, bodyB);
  processMerge(bodyA, bodyB, pairKey);
  scheduleCleanup();

  return true;
}

// Default export
export default {
  initMergeSystem,
  cleanupMergeSystem,
  isMergeSystemInitialized,
  manualMerge,
};
