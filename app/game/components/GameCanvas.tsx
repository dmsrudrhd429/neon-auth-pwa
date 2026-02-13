'use client';

/**
 * GameCanvas Component
 * 
 * Dan Abramov의 React 패턴 + Linus Torvalds의 성능 원칙:
 * - useRef로 DOM 접근 (직접 조작 최소화)
 * - useEffect에서 이벤트 리스너 등록/해제
 * - Zustand 선택자로 리렌더링 최적화
 * - cleanup 함수로 메모리 누수 방지
 * - 충돌/머지 시스템 통합
 */

import { useEffect, useRef, useCallback } from 'react';
import Matter from 'matter-js';
import {
  useGameStore,
  selectCurrentBubble,
  selectNextBubble,
  selectIsShooting,
  selectShootBubble,
  selectSetShooting,
  selectSetShootPosition,
  selectShootPosition,
  selectAddScore,
  selectRecordMerge,
  selectTriggerFeverTime,
} from '../store/gameStore';
import {
  type BubbleLevel,
  BUBBLE_SIZES,
} from '../types/game';
import {
  calculateShooting,
  calculateTrajectory,
  calculateAngleQuick,
  calculateArrowAngle,
  getPointerPosition,
  getBubbleRadius,
} from '../lib/shooting';
import {
  renderBubble,
  renderMergeBubble,
  getBubbleStyle,
} from '../lib/renderer';
import {
  initPhysics,
  createRunner,
  startSimulation,
  stopSimulation,
  createBubble,
  cleanupPhysics,
  getEngine,
  applyForce,
} from '../../../src/lib/physics';
import {
  initMergeSystem,
  cleanupMergeSystem,
} from '../../../src/lib/collision';

// 머지 애니메이션 인터페이스
interface MergeAnimation {
  x: number;
  y: number;
  level: BubbleLevel;
  scale: number;
  alpha: number;
  timestamp: number;
}

export function GameCanvas() {
  // DOM refs
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Matter.js refs
  const engineRef = useRef<Matter.Engine | null>(null);
  const runnerRef = useRef<Matter.Runner | null>(null);
  const animationRef = useRef<number | null>(null);
  
  // Bubble refs (렌더링용)
  const bubblesRef = useRef<Map<string, Matter.Body>>(new Map());
  const projectileRef = useRef<Matter.Body | null>(null);
  
  // Interaction refs
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const currentPointerRef = useRef({ x: 0, y: 0 });
  const shootPositionRef = useRef({ x: 0, y: 0 });
  
  // 머지 애니메이션 상태
  const mergeAnimationsRef = useRef<MergeAnimation[]>([]);
  
  // 초기화 중 플래그 (초기 버블 생성 시 머지 점수 무시)
  const isInitializingRef = useRef(false);
  
  // Zustand store - 선택자로 구독 최적화
  const currentBubble = useGameStore(selectCurrentBubble);
  const nextBubble = useGameStore(selectNextBubble);
  const isShooting = useGameStore(selectIsShooting);
  const shootPosition = useGameStore(selectShootPosition);
  const shootBubble = useGameStore(selectShootBubble);
  const setShooting = useGameStore(selectSetShooting);
  const setShootPosition = useGameStore(selectSetShootPosition);
  const addScore = useGameStore(selectAddScore);
  const recordMerge = useGameStore(selectRecordMerge);
  const triggerFeverTime = useGameStore(selectTriggerFeverTime);
  const lastResetTime = useGameStore((state) => state.lastResetTime);
  const isGameOver = useGameStore((state) => state.isGameOver);
  const setGameOver = useGameStore((state) => state.setGameOver);
  const resetGame = useGameStore((state) => state.resetGame);

  // 현재 버블 레벨 ref (최신값 유지 - fireBubble 클로저 문제 해결)
  const currentBubbleRef = useRef<BubbleLevel>(currentBubble);
  
  // 조준 시작 시점의 버블 레벨 저장 (발사 시 이 값을 사용)
  const aimingBubbleRef = useRef<BubbleLevel>(currentBubble);
  
  // currentBubble이 변경되면 ref 업데이트
  useEffect(() => {
    currentBubbleRef.current = currentBubble;
    console.log('[GameCanvas] currentBubble updated:', currentBubble);
  }, [currentBubble]);

  /**
   * 캔버스 크기 업데이트
   */
  const updateCanvasSize = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;

    // 발사 위치 업데이트 (하단 중앙) - 값이 실제로 변경되었을 때만 업데이트
    const newX = rect.width / 2;
    const newY = rect.height - 80;
    
    // 이전 값과 비교하여 변경된 경우에만 업데이트 (무한 루프 방지)
    if (shootPosition.x !== newX || shootPosition.y !== newY) {
      setShootPosition({
        x: newX,
        y: newY,
      });
    }
  }, [setShootPosition, shootPosition]);

  /**
   * 머지 애니메이션 추가
   */
  const addMergeAnimation = useCallback((x: number, y: number, level: BubbleLevel) => {
    mergeAnimationsRef.current.push({
      x,
      y,
      level,
      scale: 1,
      alpha: 1,
      timestamp: Date.now(),
    });
  }, []);

  /**
   * 머지 애니메이션 업데이트 및 렌더링
   * 새로운 renderer 사용 - 글래스모피즘 + 젤리 효과
   * 
   * Performance: 150-200ms 내에 완료 (Dan Abramov 원칙)
   */
  const renderMergeAnimations = useCallback((ctx: CanvasRenderingContext2D) => {
    const now = Date.now();
    const duration = 180; // 애니메이션 지속 시간: 180ms (150-200ms 범위)

    mergeAnimationsRef.current = mergeAnimationsRef.current.filter((anim) => {
      const elapsed = now - anim.timestamp;
      const progress = Math.min(elapsed / duration, 1);

      if (progress >= 1) return false;

      // 새로운 renderMergeBubble 사용 - 젤리 효과 포함
      renderMergeBubble(ctx, anim.x, anim.y, anim.level, progress);

      return true;
    });
  }, []);

  // 디버깅용: 렌더링된 버블 수 카운트
  const bubbleCountRef = useRef(0);

  /**
   * 버블 렌더링
   * 새로운 renderer 사용 - 글래스모피즘 + 네온 글로우 + 색맹 지원
   */
  const renderBubbles = useCallback((ctx: CanvasRenderingContext2D) => {
    // Matter.js 월드에서 모든 버블 가져오기
    const engine = engineRef.current;
    const canvas = canvasRef.current;
    if (!engine || !canvas) return;

    const bodies = Matter.Composite.allBodies(engine.world);
    let bubbleCount = 0;
    
    // 캔버스 크기 가져오기
    const canvasWidth = canvas.width;
    const canvasHeight = canvas.height;
    
    bodies.forEach((body) => {
      // 버블만 필터링 (label이 'bubble-'로 시작)
      if (!body.label?.startsWith('bubble-')) return;

      const level = parseInt(body.label.replace('bubble-', ''), 10) as BubbleLevel;
      if (isNaN(level)) return;

      // 캔버스 가장자리에서 너무 가까운 버블은 그리지 않음
      // 둥근 모서리를 벗어나 보이지 않도록 50px 이상 여유를 둠
      const padding = 50;
      if (body.position.x < padding || 
          body.position.x > canvasWidth - padding ||
          body.position.y < padding || 
          body.position.y > canvasHeight - padding) {
        return;
      }

      bubbleCount++;

      // 새로운 renderBubble 사용 - 글래스모피즘 + 네온 글로우 + 색맹 지원
      renderBubble(ctx, body.position.x, body.position.y, level, {
        rotation: body.angle,
        glowIntensity: 1,
        showShapeIndicator: true,
        isHologram: level === 7,
        hologramTime: Date.now(),
      });
    });

    // 1초마다 버블 수 로그
    if (Date.now() % 60 === 0 && bubbleCount !== bubbleCountRef.current) {
      bubbleCountRef.current = bubbleCount;
      console.log(`[GameCanvas] Rendering ${bubbleCount} bubbles`);
    }
  }, []);

  /**
   * ============================================
   * [새 기능] 조준 화살표(Aim Arrow) 렌더링
   * ============================================
   * 
   * 기능 설명:
   * - 발사대 위치에서 마우스 방향을 실시간으로 가리키는 화살표
   * - Math.atan2를 사용하여 정확한 각도 계산
   * - 화면 아래쪽(바닥)은 가리키지 않도록 각도 제한
   * 
   * 필요 변수:
   * - shootPosition: 발사대 위치 (고정)
   * - currentPointerRef: 현재 마우스/터치 위치
   * - isDraggingRef: 드래그 중인지 여부
   * - isShooting: 발사 중인지 여부
   */
  const renderAimLine = useCallback((ctx: CanvasRenderingContext2D) => {
    // [기존 코드] 드래그 중이거나 발사 중이 아닐 때만 표시
    if (!isDraggingRef.current || isShooting) {
      return;
    }

    // [기존 코드] 발사대 위치 (화살표 시작점 - 고정)
    // shootPositionRef 사용 (동기적 접근 - Zustand store보다 최신값)
    const { x: startX, y: startY } = shootPositionRef.current;
    
    // [기존 코드] 현재 마우스/터치 위치
    const { x: pointerX, y: pointerY } = currentPointerRef.current;

    // ============================================
    // [새 코드] 화살표 각도 계산 (Math.atan2 사용)
    // ============================================
    // calculateArrowAngle 함수는:
    // 1. Math.atan2로 마우스와 발사대 사이의 각도 계산
    // 2. 위쪽 180도만 허용 (아래쪽은 무효)
    // 3. 좌우 극단 각도 제한 (-170도 ~ -10도)
    const { angle: arrowAngle, isValid } = calculateArrowAngle(
      startX, 
      startY, 
      pointerX, 
      pointerY
    );

    // [새 코드] 각도가 유효하지 않으면(아래쪽 방향) 렌더링 중단
    if (!isValid) {
      return;
    }

    // ============================================
    // [기존 코드] 발사 궤적 계산 (점선 표시용)
    // ============================================
    const result = calculateShooting(startX, startY, pointerX, pointerY);
    if (!result.isValid) {
      return;
    }

    const trajectory = calculateTrajectory(
      startX,
      startY,
      result.angle,
      result.force,
      15
    );

    ctx.save();

    // ============================================
    // [기존 코드] 궤적 점선 그리기
    // ============================================
    ctx.beginPath();
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';

    trajectory.forEach((point, index) => {
      if (index === 0) {
        ctx.moveTo(point.x, point.y);
      } else {
        ctx.lineTo(point.x, point.y);
      }
    });

    ctx.stroke();

    // ============================================
    // [새 코드] 조준 화살표 렌더링
    // ============================================
    // 화살표 위치: 발사대에서 10px 위로 (캐논 끝에 거의 붙게)
    const arrowDistance = 10;
    const arrowX = startX + Math.cos(arrowAngle) * arrowDistance;
    const arrowY = startY + Math.sin(arrowAngle) * arrowDistance;
    
    ctx.save();
    
    // 화살표를 계산된 각도로 회전
    ctx.translate(arrowX, arrowY);
    ctx.rotate(arrowAngle);
    
    // --- 화살표 본체 (세련된 삼각형) ---
    ctx.beginPath();
    ctx.moveTo(20, 0);      // 오른쪽 끝 (머리)
    ctx.lineTo(-30, -18);   // 왼쪽 위
    ctx.lineTo(-20, 0);     // 왼쪽 중앙 (오목하게)
    ctx.lineTo(-30, 18);    // 왼쪽 아래
    ctx.closePath();
    
    // 글래스모피즘 스타일 채우기
    const arrowGradient = ctx.createLinearGradient(-30, 0, 20, 0);
    arrowGradient.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
    arrowGradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.95)');
    arrowGradient.addColorStop(1, 'rgba(255, 255, 200, 1)');
    
    ctx.fillStyle = arrowGradient;
    
    // 네온 글로우 효과
    ctx.shadowColor = 'rgba(255, 255, 150, 0.8)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    
    ctx.fill();
    
    // 테두리
    ctx.strokeStyle = 'rgba(255, 255, 255, 1)';
    ctx.lineWidth = 2;
    ctx.stroke();
    
    // --- 화살표 중심점 (회전 중심) ---
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#FFD700'; // 골드 색상
    ctx.fill();
    
    // 중심점 글로우
    ctx.shadowColor = '#FFD700';
    ctx.shadowBlur = 15;
    ctx.strokeStyle = '#FFF';
    ctx.lineWidth = 2;
    ctx.stroke();
    
    ctx.restore();
    
    // ============================================
    // [기존 코드] 궤적 끝에 작은 화살표 표시
    // ============================================
    if (trajectory.length > 0) {
      const lastPoint = trajectory[trajectory.length - 1];
      
      ctx.save();
      ctx.translate(lastPoint.x, lastPoint.y);
      ctx.rotate(arrowAngle);
      
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-20, -12);
      ctx.lineTo(-20, 12);
      ctx.closePath();
      
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.shadowColor = 'rgba(255, 255, 255, 0.5)';
      ctx.shadowBlur = 10;
      ctx.fill();
      
      ctx.restore();
    }

    // ============================================
    // [기존 코드] 캐논(발사대) 시각적 표시
    // ============================================
    ctx.save();
    ctx.translate(startX, startY);
    ctx.rotate(result.angle);

    // 캐논 바디
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.fillRect(0, -12, 50, 24);

    // 캐논 테두리
    ctx.strokeStyle = 'rgba(255, 255, 255, 1)';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, -12, 50, 24);
    
    // 캐논 남부 (그라데이션)
    const cannonGradient = ctx.createLinearGradient(0, -12, 0, 12);
    cannonGradient.addColorStop(0, 'rgba(200, 230, 255, 0.9)');
    cannonGradient.addColorStop(1, 'rgba(150, 200, 255, 0.9)');
    ctx.fillStyle = cannonGradient;
    ctx.fillRect(2, -10, 46, 20);

    ctx.restore();
    ctx.restore();
  }, [isShooting, shootPosition]);

  /**
   * 현재 버블 렌더링 (캐논 위치)
   */
  const renderCurrentBubble = useCallback((ctx: CanvasRenderingContext2D) => {
    if (isShooting) return;

    const { x, y } = shootPosition;

    // 새로운 renderBubble 사용 - 캐논 위치는 더 강한 글로우
    renderBubble(ctx, x, y, currentBubble, {
      glowIntensity: 1.2,
      showShapeIndicator: true,
      isHologram: currentBubble === 7,
      hologramTime: Date.now(),
    });
  }, [currentBubble, isShooting, shootPosition]);

  /**
   * 메인 렌더링 루프
   */
  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 배경 클리어
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 배경 그라데이션
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, '#67e8f9');
    gradient.addColorStop(0.5, '#22d3ee');
    gradient.addColorStop(1, '#3b82f6');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 물리 엔진 바디 렌더링
    renderBubbles(ctx);

    // 머지 애니메이션 렌더링
    renderMergeAnimations(ctx);

    // 발사 예고선
    renderAimLine(ctx);

    // 현재 버블
    renderCurrentBubble(ctx);

    // 게임 오버 체크 - 버블이 상단 100px 이상 쌓이면 (초기화 중에는 체크 안함)
    if (!isGameOver && !isInitializingRef.current && engineRef.current) {
      const bodies = Matter.Composite.allBodies(engineRef.current.world);
      const gameOverHeight = 100; // 상단에서 100px (더 위로)
      
      const hasBubbleAboveLimit = bodies.some((body) => {
        if (!body.label?.startsWith('bubble-')) return false;
        // 버블이 일정 높이보다 위에 있고, 속도가 느리면(안정화된 상태)
        return body.position.y < gameOverHeight && Math.abs(body.velocity.y) < 0.3;
      });
      
      if (hasBubbleAboveLimit) {
        console.log('[GameCanvas] Game Over! Bubble reached top limit');
        setGameOver(true);
      }
    }

    // 다음 프레임 요청
    animationRef.current = requestAnimationFrame(render);
  }, [renderBubbles, renderMergeAnimations, renderAimLine, renderCurrentBubble]);

  /**
   * 머지 콜백 핸들러
   */
  const handleMerge = useCallback((
    level: BubbleLevel,
    score: number,
    position: { x: number; y: number }
  ) => {
    const now = Date.now();
    
    // 초기화 중이거나, 마지막 리셋 시간보다 이전에 발생한 머지는 무시
    if (isInitializingRef.current) {
      console.log('[GameCanvas] Merge during initialization - skipping score');
      return;
    }
    
    // 이전 인스턴스의 Matter.js에서 발생한 이벤트인지 확인
    // (리셋 후 2초 이내의 머지는 이전 인스턴스의 이벤트로 간주)
    if (now - lastResetTime < 2000) {
      console.log('[GameCanvas] Merge from previous instance - skipping score');
      return;
    }
    
    // 점수 추가
    addScore(score);
    
    // 머지 카운트 증가
    recordMerge(level);
    
    // 애니메이션 추가
    addMergeAnimation(position.x, position.y, level);

    console.log(`[GameCanvas] Merged to level ${level}, +${score} points`);
  }, [addScore, recordMerge, addMergeAnimation, lastResetTime]);

  /**
   * 최대 레벨 달성 콜백 (피버 타임 트리거)
   */
  const handleMaxLevelReached = useCallback((position: { x: number; y: number }) => {
    console.log('[GameCanvas] Max level reached! Fever time triggered at:', position);
    
    // 피버 타임 트리거
    triggerFeverTime();
    
    // TODO: P5.js에서 구현될 피버 타임 효과
    // 현재는 로그만 출력
  }, [triggerFeverTime]);

  /**
   * 버블 발사
   */
  const fireBubble = useCallback(() => {
    console.log('[GameCanvas] fireBubble called', { isShooting, hasEngine: !!engineRef.current });
    
    if (isShooting || !engineRef.current) {
      console.log('[GameCanvas] Cannot fire: isShooting=', isShooting, 'hasEngine=', !!engineRef.current);
      return;
    }

    // shootPositionRef 사용 (동기적 접근)
    const startPos = shootPositionRef.current;
    const pointerPos = currentPointerRef.current;
    
    console.log('[GameCanvas] Calculating shot:', {
      startPos,
      pointerPos,
      shootX: shootPosition.x,
      shootY: shootPosition.y
    });

    const result = calculateShooting(
      startPos.x,
      startPos.y,
      pointerPos.x,
      pointerPos.y
    );

    console.log('[GameCanvas] Shooting result:', result);

    if (!result.isValid) {
      console.log('[GameCanvas] Invalid shot');
      return;
    }

    // shootBubble을 먼저 호출하여 currentBubble = nextBubble로 변경
    // 이렇게 하면 사용자가 미리보기에서 본 버블이 발사됨
    const oldCurrentBubble = currentBubbleRef.current; // 발사 전 현재 버블 (디버깅용)
    shootBubble();
    setShooting(true);
    
    // shootBubble 호출 후 새로운 currentBubble(nextBubble)을 가져옴
    const newCurrentBubble = useGameStore.getState().currentBubble;
    console.log('[GameCanvas] shootBubble called, currentBubble changed from', oldCurrentBubble, 'to', newCurrentBubble);
    
    // 물리 버블 생성 (새로운 currentBubble 사용 - 사용자가 미리본 버블)
    const bubbleLevel = newCurrentBubble;
    const radius = getBubbleRadius(bubbleLevel);
    console.log('[GameCanvas] Creating bubble at', startPos.x, startPos.y, 'radius:', radius, 'level:', bubbleLevel, '(previewed bubble)');
    
    const bubble = createBubble(
      startPos.x,
      startPos.y,
      radius,
      bubbleLevel
    );

    if (!bubble) {
      console.log('[GameCanvas] Failed to create bubble');
      return;
    }

    console.log('[GameCanvas] Bubble created with id:', bubble.id);
    projectileRef.current = bubble;
    bubblesRef.current.set(bubble.id.toString(), bubble);

    // 힘 적용
    const forceX = Math.cos(result.angle) * result.force;
    const forceY = Math.sin(result.angle) * result.force;

    console.log('[GameCanvas] Applying force:', { forceX, forceY });
    applyForce(bubble, bubble.position, { x: forceX, y: forceY });
    
    // ref 즉시 업데이트
    currentBubbleRef.current = useGameStore.getState().currentBubble;
    aimingBubbleRef.current = currentBubbleRef.current;

    // 발사 완료 후 상태 리셋 (2초 후)
    setTimeout(() => {
      setShooting(false);
    }, 2000);
  }, [isShooting, shootPosition, shootBubble, setShooting]);

  /**
   * 마우스/터치 이벤트 핸들러
   */
  const handlePointerDown = useCallback((event: MouseEvent | TouchEvent) => {
    event.preventDefault();
    
    const canvas = canvasRef.current;
    if (!canvas || isShooting) return;

    const pos = getPointerPosition(event, canvas);
    if (!pos) return;

    // 조준 시작 시점의 버블 레벨 저장
    aimingBubbleRef.current = currentBubbleRef.current;

    isDraggingRef.current = true;
    dragStartRef.current = { ...pos };
    currentPointerRef.current = { ...pos };
  }, [isShooting]);

  const handlePointerMove = useCallback((event: MouseEvent | TouchEvent) => {
    if (!isDraggingRef.current) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const pos = getPointerPosition(event, canvas);
    if (!pos) return;

    currentPointerRef.current = { ...pos };
  }, []);

  const handlePointerUp = useCallback((event: MouseEvent | TouchEvent) => {
    if (!isDraggingRef.current) return;

    isDraggingRef.current = false;
    fireBubble();
  }, [fireBubble]);

  // 초기화 완료 여부 ref
  const isInitializedRef = useRef(false);

  /**
   * 초기화 및 cleanup
   * Matter.js는 한 번만 초기화 (버블 유지를 위해)
   */
  useEffect(() => {
    // 이미 초기화되었으면 스킵
    if (isInitializedRef.current) return;

    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    // 캔버스 크기 설정
    const rect = container.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;

    // 발사 위치 초기 설정 (ref와 state 모두 업데이트)
    const shootX = rect.width / 2;
    const shootY = rect.height - 80;
    shootPositionRef.current = { x: shootX, y: shootY };
    setShootPosition({ x: shootX, y: shootY });

    // Matter.js 초기화
    const engine = initPhysics({
      width: canvas.width,
      height: canvas.height,
    });

    if (!engine) {
      console.error('[GameCanvas] Failed to initialize physics engine');
      return;
    }

    engineRef.current = engine;

    // 머지 시스템 초기화
    initMergeSystem(engine, {
      onMerge: handleMerge,
      onMaxLevelReached: handleMaxLevelReached,
    });

    // Runner 생성 및 시작
    const runner = createRunner(engine);
    if (runner) {
      runnerRef.current = runner;
      startSimulation(engine, runner);
    }

    // 렌더링 루프 시작
    animationRef.current = requestAnimationFrame(render);

    // 이벤트 리스너 등록
    canvas.addEventListener('mousedown', handlePointerDown);
    canvas.addEventListener('mousemove', handlePointerMove);
    canvas.addEventListener('mouseup', handlePointerUp);
    canvas.addEventListener('mouseleave', handlePointerUp);
    
    // 터치 이벤트
    canvas.addEventListener('touchstart', handlePointerDown, { passive: false });
    canvas.addEventListener('touchmove', handlePointerMove, { passive: false });
    canvas.addEventListener('touchend', handlePointerUp);
    canvas.addEventListener('touchcancel', handlePointerUp);

    // 초기화 시작 플래그 설정
    isInitializingRef.current = true;
    
    // 초기 버블 생성 (게임 시작 시 랜덤 배치)
    // 서로 충돌하지 않도록 격자 형태로 배치 (더 위쪽에 배치)
    const initialBubbleCount = 5;
    const cols = 5; // 5열로 배치
    const colWidth = canvas.width / cols;
    const padding = 40; // 캔버스 가장자리와의 여백
    
    for (let i = 0; i < initialBubbleCount; i++) {
      const level = Math.floor(Math.random() * 3) + 1 as BubbleLevel; // Lv1-3 랜덤
      const radius = getBubbleRadius(level);
      
      // 격자 형태로 배치 (서로 충돌 방지, 캔버스 안쪽에 배치)
      const col = i % cols;
      // padding을 고려한 x 좌표 계산
      const availableWidth = canvas.width - (padding * 2);
      const x = padding + (col * (availableWidth / (cols - 1))) + (Math.random() - 0.5) * 20;
      const y = Math.random() * 60 + radius + 10 + padding; // 상단 60px 영역에만 배치, padding 추가
      
      const bubble = createBubble(x, y, radius, level);
      if (bubble) {
        bubblesRef.current.set(bubble.id.toString(), bubble);
      }
    }
    console.log(`[GameCanvas] Created ${initialBubbleCount} initial bubbles`);
    
    // 물리 엔진 안정화 및 초기 버블 충돌 방지를 위해 2초 동안 점수 무시
    setTimeout(() => {
      isInitializingRef.current = false;
      console.log('[GameCanvas] Initialization complete - scoring enabled');
    }, 2000);

    // 초기화 완료 표시
    isInitializedRef.current = true;
    console.log('[GameCanvas] Initialized successfully');

    // Cleanup (컴포넌트 unmount 시에만 실행)
    return () => {
      // 애니메이션 정지
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }

      // 이벤트 리스너 제거
      canvas.removeEventListener('mousedown', handlePointerDown);
      canvas.removeEventListener('mousemove', handlePointerMove);
      canvas.removeEventListener('mouseup', handlePointerUp);
      canvas.removeEventListener('mouseleave', handlePointerUp);
      
      canvas.removeEventListener('touchstart', handlePointerDown);
      canvas.removeEventListener('touchmove', handlePointerMove);
      canvas.removeEventListener('touchend', handlePointerUp);
      canvas.removeEventListener('touchcancel', handlePointerUp);

      // 머지 시스템 정리
      if (engineRef.current) {
        cleanupMergeSystem(engineRef.current);
      }

      // 물리 엔진 정리
      if (runnerRef.current) {
        stopSimulation(runnerRef.current);
      }
      cleanupPhysics();
      
      isInitializedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // 빈 배열: 컴포넌트 마운트 시에만 실행

  return (
    <div ref={containerRef} className="w-full h-full relative overflow-hidden rounded-lg">
      <canvas
        ref={canvasRef}
        className="w-full h-full cursor-crosshair"
        style={{ 
          touchAction: 'none',
          clipPath: 'inset(0 round 12px)'
        }}
      />
      
      {/* 다음 버블 미리보기 */}
      <div className="absolute top-4 right-4 bg-white/20 backdrop-blur-sm rounded-lg p-3 border border-white/30">
        <div className="text-white text-xs font-medium mb-2 text-center">
          다음 버블
        </div>
        <div
          className="rounded-full mx-auto flex items-center justify-center text-white font-bold shadow-lg"
          style={{
            width: getBubbleRadius(nextBubble) * 2,
            height: getBubbleRadius(nextBubble) * 2,
            background: `linear-gradient(135deg, ${getBubbleStyle(nextBubble).color}, ${getBubbleStyle(nextBubble).color}dd)`,
            boxShadow: `0 4px 15px ${getBubbleStyle(nextBubble).glowColor}`,
          }}
        >
          {nextBubble}
        </div>
      </div>

      {/* 조작 방법 힌트 */}
      <div className="absolute bottom-4 left-4 text-white/60 text-xs">
        <p>마우스/터치로 드래그하여 조준</p>
        <p>놓아서 발사</p>
      </div>

      {/* 게임 오버 화면 */}
      {isGameOver && (
        <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center z-50">
          <div className="text-white text-4xl font-bold mb-4">게임 오버!</div>
          <div className="text-white/80 text-lg mb-8">버블이 꼭대기에 닿았습니다</div>
          <button
            onClick={() => {
              resetGame();
              setGameOver(false);
            }}
            className="px-8 py-3 bg-white text-blue-600 font-bold rounded-full hover:bg-white/90 transition-all"
          >
            다시 시작
          </button>
        </div>
      )}
    </div>
  );
}
