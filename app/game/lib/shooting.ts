/**
 * 버블 투척 메커니즘
 * 
 * React 성능 최적화 원칙:
 * - 순수 함수로 구현 (사이드 이펙트 없음)
 * - 객체 재사용 최소화 (새 객체 생성 방지)
 * - 수학 연산 최적화
 */

import {
  SHOOTING_CONFIG,
  BUBBLE_SIZES,
  type BubbleLevel,
  type ShootingResult,
  type PointerPosition,
} from '../types/game';

/**
 * 투척 각도와 힘 계산
 * 마우스/터치 위치에서 발사 각도와 힘을 계산합니다
 * 
 * @param startX - 발사 시작 X 좌표 (캐논 위치)
 * @param startY - 발사 시작 Y 좌표 (캐논 위치)
 * @param pointerX - 마우스/터치 X 좌표
 * @param pointerY - 마우스/터치 Y 좌표
 * @returns ShootingResult - 계산된 각도와 힘
 */
export function calculateShooting(
  startX: number,
  startY: number,
  pointerX: number,
  pointerY: number
): ShootingResult {
  // 드래그 거리 계산
  const deltaX = pointerX - startX;
  const deltaY = pointerY - startY;
  
  // 유클리드 거리
  const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
  
  // 최소 드래그 거리 체크
  if (distance < SHOOTING_CONFIG.minDragDistance) {
    return {
      angle: 0,
      force: 0,
      isValid: false,
    };
  }
  
  // 각도 계산 (아크탄젠트)
  // Math.atan2(y, x)는 -PI ~ PI 범위를 반환
  let angle = Math.atan2(deltaY, deltaX);
  
  // 각도 제한: 위쪽 방향만 허용 (-PI ~ 0, 즉 180도 상단)
  // atan2는 위쪽이 -PI/2, 아래쪽이 PI/2
  // 우리는 위쪽(음수 각도)만 허용하고, 좌우 90도까지
  if (angle > 0) {
    // 아래쪽 드래그는 무시
    return {
      angle: 0,
      force: 0,
      isValid: false,
    };
  }
  
  // 힘 계산: 거리에 비례하되 최대값 제한
  const normalizedDistance = Math.min(distance, SHOOTING_CONFIG.maxDragDistance);
  const forceRatio = normalizedDistance / SHOOTING_CONFIG.maxDragDistance;
  
  // 선형 보간으로 힘 계산
  const force =
    SHOOTING_CONFIG.minForce +
    (SHOOTING_CONFIG.maxForce - SHOOTING_CONFIG.minForce) * forceRatio;
  
  return {
    angle,
    force,
    isValid: true,
  };
}

/**
 * 간소화된 각도 계산 (UI 표시용)
 * 빠른 계산이 필요한 렌더링 루프에서 사용
 */
export function calculateAngleQuick(
  startX: number,
  startY: number,
  pointerX: number,
  pointerY: number
): number {
  return Math.atan2(pointerY - startY, pointerX - startX);
}

/**
 * 조준 화살표 각도 계산
 * 마우스 위치를 기준으로 발사대에서 화살표가 바라볼 각도 계산
 * 
 * Math.atan2 사용: y축 방향이 위쪽(-)이므로 마우스가 위에 있으면 음수 각도 반환
 * 
 * @param startX - 발사대(캐논) X 좌표 (화살표 시작점)
 * @param startY - 발사대(캐논) Y 좌표 (화살표 시작점)
 * @param pointerX - 마우스/터치 X 좌표 (목표 방향)
 * @param pointerY - 마우스/터치 Y 좌표 (목표 방향)
 * @returns { angle: number; isValid: boolean } - 계산된 각도(라디안)와 유효성
 * 
 * 각도 범위:
 * - 위쪽(12시 방향): -Math.PI/2 (-90도)
 * - 오른쪽 위(1시 방향): -Math.PI/4 (-45도)
 * - 왼쪽 위(11시 방향): -3*Math.PI/4 (-135도)
 * - 아래쪽은 무효 처리 (바닥 가리키지 않도록)
 */
export function calculateArrowAngle(
  startX: number,
  startY: number,
  pointerX: number,
  pointerY: number
): { angle: number; isValid: boolean } {
  // delta 계산: 마우스 위치 - 발사대 위치
  const deltaX = pointerX - startX;
  const deltaY = pointerY - startY;
  
  // Math.atan2(y, x): -PI ~ PI 범위 반환
  // 위쪽은 음수 값, 아래쪽은 양수 값
  const angle = Math.atan2(deltaY, deltaX);
  
  // 각도 제한: 위쪽 방향만 허용 (음수 각도만 유효)
  // atan2 결과: 위쪽(-PI/2), 오른쪽(0), 아래쪽(PI/2), 왼쪽(PI 또는 -PI)
  // 우리는 위쪽 180도만 허용: -PI ~ 0 범위
  if (angle > 0) {
    // 양수 각도 = 아래쪽 방향 (무효)
    return { angle: -Math.PI / 2, isValid: false };
  }
  
  // 좌우 극단 각도 제한 (너무 옆으로 기울어지지 않도록)
  // -10도 ~ -170도 범위만 허용 (약 ±80도)
  const minAngle = -Math.PI + 0.17; // -170도 (왼쪽 상단 근처)
  const maxAngle = -0.17; // -10도 (오른쪽 상단 근처)
  
  if (angle < minAngle || angle > maxAngle) {
    return { 
      angle: angle < minAngle ? minAngle : maxAngle, 
      isValid: true 
    };
  }
  
  return { angle, isValid: true };
}

/**
 * 힘 벡터 계산
 * 각도와 힘 크기로부터 X, Y 벡터를 계산
 */
export function calculateForceVector(
  angle: number,
  force: number
): { x: number; y: number } {
  return {
    x: Math.cos(angle) * force,
    y: Math.sin(angle) * force,
  };
}

/**
 * 투척 궤적 예측 포인트 계산
 * 시각적 가이드 라인을 위한 포인트들을 계산
 * 
 * @param startX - 시작 X
 * @param startY - 시작 Y
 * @param angle - 발사 각도
 * @param force - 힘 크기
 * @param pointCount - 계산할 포인트 개수
 * @returns 예측 궤적 포인트 배열
 */
export function calculateTrajectory(
  startX: number,
  startY: number,
  angle: number,
  force: number,
  pointCount: number = 10
): PointerPosition[] {
  const points: PointerPosition[] = [];
  const forceVector = calculateForceVector(angle, force);
  
  // 중력 가속도 (Matter.js와 일치)
  const gravity = 0.001;
  const timeStep = 10; // 시간 간격 (프레임 단위)
  
  for (let i = 0; i < pointCount; i++) {
    const t = i * timeStep;
    
    // 물리 용어:
    // x = x0 + vx * t (등속 용동)
    // y = y0 + vy * t + 0.5 * g * t^2 (등가속도 운동)
    const x = startX + forceVector.x * t * 100;
    const y = startY + forceVector.y * t * 100 + 0.5 * gravity * t * t;
    
    points.push({ x, y });
  }
  
  return points;
}

/**
 * 랜덤 버블 레벨 생성
 * 게임 시작/버블 발사 후 새로운 버블을 생성
 * 
 * @returns BubbleLevel - 1에서 5 사이의 랜덤 레벨
 */
export function generateRandomBubbleLevel(): BubbleLevel {
  // 1-5 레벨만 랜덤 생성 (6, 7은 합성으로만 생성)
  const level = Math.floor(Math.random() * 5) + 1;
  return level as BubbleLevel;
}

/**
 * 버블 레벨에 따른 반지름 가져오기
 */
export function getBubbleRadius(level: BubbleLevel): number {
  return BUBBLE_SIZES[level] / 2;
}

/**
 * 두 버블이 충돌 가능한지 확인
 * 같은 레벨의 버블만 충돌(합성) 가능
 */
export function canMerge(levelA: BubbleLevel, levelB: BubbleLevel): boolean {
  return levelA === levelB;
}

/**
 * 버블 합성 시 다음 레벨 계산
 * 최대 레벨(7)이면 null 반환
 */
export function getNextLevel(currentLevel: BubbleLevel): BubbleLevel | null {
  if (currentLevel >= 7) return null;
  return (currentLevel + 1) as BubbleLevel;
}

/**
 * 터치 이벤트에서 좌표 추출
 * 터치와 마우스 이벤트를 통일된 인터페이스로 변환
 */
export function getPointerPosition(
  event: MouseEvent | TouchEvent,
  canvas?: HTMLCanvasElement
): PointerPosition | null {
  let clientX: number;
  let clientY: number;
  
  if ('touches' in event) {
    // Touch event
    if (event.touches.length === 0) return null;
    clientX = event.touches[0].clientX;
    clientY = event.touches[0].clientY;
  } else {
    // Mouse event
    clientX = (event as MouseEvent).clientX;
    clientY = (event as MouseEvent).clientY;
  }
  
  // 캔버스 기준 좌표로 변환
  if (canvas) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  }
  
  return { x: clientX, y: clientY };
}

/**
 * 터치 타겟 크기 검증
 * 접근성 기준 44x44px 이상인지 확인
 */
export function isValidTouchTarget(width: number, height: number): boolean {
  return width >= SHOOTING_CONFIG.touchTargetSize && 
         height >= SHOOTING_CONFIG.touchTargetSize;
}

/**
 * 포인터가 발사 영역 내에 있는지 확인
 * 화면 하단 영역에서만 발사 가능
 */
export function isInShootingArea(
  pointerY: number,
  canvasHeight: number
): boolean {
  // 하단 20% 영역에서만 발사 가능
  const shootingAreaHeight = canvasHeight * 0.2;
  return pointerY >= canvasHeight - shootingAreaHeight;
}
