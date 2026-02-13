/**
 * 버블 렌더러 - 글래스모피즘 + 네온 글로우 + 색맹 지원
 * 
 * Dan Abramov의 React/Canvas 패턴:
 * - Canvas gradient로 글래스모피즘 구현 (CSS backdrop-filter ❌ - 성능 이슈)
 * - 그림자는 batch로 한 번에 적용
 * - 색맹 지원: 형태로 레벨 구분
 * - 젤리 애니메이션: 150-200ms로 제한
 * - 홀로그램 효과: requestAnimationFrame 기반
 */

import type { BubbleLevel } from '../types/game';
import { BUBBLE_COLORS, BUBBLE_SIZES, BUBBLE_GLOW_COLORS } from '../types/game';

export interface RenderOptions {
  rotation?: number;
  glowIntensity?: number;
  showShapeIndicator?: boolean;
  isHologram?: boolean;
  hologramTime?: number;
}

/**
 * 버블 반지름 가져오기
 */
export function getBubbleRadius(level: BubbleLevel): number {
  return BUBBLE_SIZES[level] / 2;
}

/**
 * 버블 스타일 정보 가져오기
 */
export function getBubbleStyle(level: BubbleLevel) {
  return {
    color: BUBBLE_COLORS[level],
    radius: getBubbleRadius(level),
    glowColor: BUBBLE_GLOW_COLORS[level],
  };
}

/**
 * 글래스모피즘 그라데이션 생성
 * Canvas API로 유리 느낌의 입체감 구현
 */
function createBubbleGradient(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  level: BubbleLevel
): CanvasGradient {
  // 입체감 있는 라이팅: 좌상단에서 광원
  const gradient = ctx.createRadialGradient(
    x - radius * 0.35,
    y - radius * 0.35,
    radius * 0.1,
    x,
    y,
    radius
  );

  const colors = getBubbleGradientColors(level);
  gradient.addColorStop(0, colors.highlight);   // 가장 밝은 부분 (반사광)
  gradient.addColorStop(0.25, colors.main);      // 본체 색상
  gradient.addColorStop(0.7, colors.main);       // 본체 색상 유지
  gradient.addColorStop(1, colors.shadow);       // 그림자 (입체감)

  return gradient;
}

/**
 * 글래스 효과용 반투명 오버레이 그라데이션
 */
function createGlassOverlayGradient(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number
): CanvasGradient {
  const gradient = ctx.createLinearGradient(
    x - radius * 0.5,
    y - radius * 0.5,
    x + radius * 0.3,
    y + radius * 0.3
  );
  
  gradient.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
  gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.1)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  
  return gradient;
}

/**
 * 버블 그라데이션 색상
 */
function getBubbleGradientColors(level: BubbleLevel): { main: string; highlight: string; shadow: string } {
  const colorMap: Record<BubbleLevel, { main: string; highlight: string; shadow: string }> = {
    1: { main: '#ff9a9e', highlight: '#fecfef', shadow: '#f5576c' }, // 핑크 코랄
    2: { main: '#fad0c4', highlight: '#ffd1ff', shadow: '#f6b3a7' }, // 피치 오렌지
    3: { main: '#f6d365', highlight: '#fda085', shadow: '#f6ad55' }, // 레몬 크림
    4: { main: '#84fab0', highlight: '#8fd3f4', shadow: '#43e97b' }, // 민트 초록
    5: { main: '#a8edea', highlight: '#fed6e3', shadow: '#5ee7df' }, // 시안 블루
    6: { main: '#d299c2', highlight: '#fef9d7', shadow: '#b784c7' }, // 라벤더 퍼플
    7: { main: '#fa709a', highlight: '#fee140', shadow: '#fa709a' }, // 홀로그램 수박
  };

  return colorMap[level];
}

/**
 * 네온 글로우 효과
 * 성능 최적화: shadowBlur는 비용이 크므로 적절히 조절
 */
function applyGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  intensity: number = 1
): void {
  ctx.save();
  ctx.shadowColor = color;
  // shadowBlur는 성능에 민감 - 너무 높지 않게 조절
  ctx.shadowBlur = Math.min(radius * 0.4 * intensity, 20);
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
  
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.95, 0, Math.PI * 2);
  ctx.fillStyle = color + Math.floor(40 * intensity).toString(16).padStart(2, '0');
  ctx.fill();
  ctx.restore();
}

/**
 * 배치 글로우 효과 (성능 최적화)
 * 여러 버블의 그림자를 한 번에 적용
 */
export function applyBatchGlow(
  ctx: CanvasRenderingContext2D,
  bubbles: Array<{ x: number; y: number; radius: number; color: string }>,
  intensity: number = 1
): void {
  ctx.save();
  
  bubbles.forEach(({ x, y, radius, color }) => {
    ctx.shadowColor = color;
    ctx.shadowBlur = Math.min(radius * 0.4 * intensity, 20);
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.95, 0, Math.PI * 2);
    ctx.fillStyle = color + Math.floor(30 * intensity).toString(16).padStart(2, '0');
    ctx.fill();
  });
  
  ctx.restore();
}

/**
 * 글래스 효과 (유리 느낌)
 * Canvas API로 backdrop-filter 없이 구현
 */
function applyGlassEffect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  level: BubbleLevel
): void {
  ctx.save();
  
  // 1. 반투명 테두리 (유리 느낌)
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  
  // 2. 글래스 오버레이 (반투명 그라데이션)
  const overlayGradient = createGlassOverlayGradient(ctx, x, y, radius);
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.9, 0, Math.PI * 2);
  ctx.fillStyle = overlayGradient;
  ctx.fill();

  // 3. 상단 하이라이트 (반사광) - Lv7은 더 강하게
  const highlightOpacity = level === 7 ? 0.5 : 0.35;
  ctx.beginPath();
  ctx.ellipse(
    x - radius * 0.35,
    y - radius * 0.35,
    radius * 0.25,
    radius * 0.15,
    -Math.PI / 4,
    0,
    Math.PI * 2
  );
  ctx.fillStyle = `rgba(255, 255, 255, ${highlightOpacity})`;
  ctx.fill();
  
  // 4. 작은 반짝이 포인트
  ctx.beginPath();
  ctx.arc(
    x - radius * 0.25,
    y - radius * 0.4,
    radius * 0.08,
    0,
    Math.PI * 2
  );
  ctx.fillStyle = `rgba(255, 255, 255, ${highlightOpacity + 0.1})`;
  ctx.fill();
  
  ctx.restore();
}

/**
 * 색맹 지원 - 형태 구분자
 */
function drawShapeIndicator(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  level: BubbleLevel
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.lineWidth = 2;

  switch (level) {
    case 1:
      // 기본 원 - 표시 없음
      break;
    
    case 2:
      // 작은 점 2개
      ctx.beginPath();
      ctx.arc(x - radius * 0.3, y, 3, 0, Math.PI * 2);
      ctx.arc(x + radius * 0.3, y, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    
    case 3:
      // 작은 점 3개
      ctx.beginPath();
      ctx.arc(x - radius * 0.35, y, 2.5, 0, Math.PI * 2);
      ctx.arc(x, y - radius * 0.2, 2.5, 0, Math.PI * 2);
      ctx.arc(x + radius * 0.35, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    
    case 4:
      // 반지름 선
      ctx.beginPath();
      ctx.moveTo(x, y - radius * 0.5);
      ctx.lineTo(x, y + radius * 0.5);
      ctx.stroke();
      break;
    
    case 5:
      // 십자선
      ctx.beginPath();
      ctx.moveTo(x, y - radius * 0.5);
      ctx.lineTo(x, y + radius * 0.5);
      ctx.moveTo(x - radius * 0.5, y);
      ctx.lineTo(x + radius * 0.5, y);
      ctx.stroke();
      break;
    
    case 6:
      // 별 모양 (단순화)
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const angle = (i * 4 * Math.PI) / 5 - Math.PI / 2;
        const px = x + Math.cos(angle) * radius * 0.3;
        const py = y + Math.sin(angle) * radius * 0.3;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      break;
    
    case 7:
      // 홀로그램 - 애니메이션 효과는 별도 처리
      ctx.beginPath();
      ctx.arc(x, y, radius * 0.3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, radius * 0.15, 0, Math.PI * 2);
      ctx.fill();
      break;
  }

  ctx.restore();
}

/**
 * 홀로그램 효과 (Lv7)
 */
function applyHologramEffect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  time: number
): void {
  ctx.save();
  
  // 무지개 회전 그라데이션
  const hue = (time * 0.1) % 360;
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, `hsla(${hue}, 100%, 70%, 0.8)`);
  gradient.addColorStop(0.5, `hsla(${(hue + 60) % 360}, 100%, 60%, 0.6)`);
  gradient.addColorStop(1, `hsla(${(hue + 120) % 360}, 100%, 50%, 0.4)`);
  
  ctx.globalCompositeOperation = 'screen';
  ctx.beginPath();
  ctx.arc(x, y, radius * 1.2, 0, Math.PI * 2);
  ctx.fillStyle = gradient;
  ctx.fill();
  
  // 반짝이 효과
  const sparkleCount = 4;
  for (let i = 0; i < sparkleCount; i++) {
    const angle = (time * 0.05 + (i * Math.PI * 2) / sparkleCount) % (Math.PI * 2);
    const sx = x + Math.cos(angle) * radius * 0.7;
    const sy = y + Math.sin(angle) * radius * 0.7;
    
    ctx.beginPath();
    ctx.arc(sx, sy, 3, 0, Math.PI * 2);
    ctx.fillStyle = `hsla(${(hue + i * 30) % 360}, 100%, 80%, 0.9)`;
    ctx.fill();
  }
  
  ctx.restore();
}

/**
 * 메인 버블 렌더링 함수
 */
export function renderBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  level: BubbleLevel,
  options: RenderOptions = {}
): void {
  const {
    rotation = 0,
    glowIntensity = 1,
    showShapeIndicator = true,
    isHologram = level === 7,
    hologramTime = Date.now(),
  } = options;

  const radius = getBubbleRadius(level);
  const style = getBubbleStyle(level);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);

  // 1. 네온 글로우 (가장 먼저 그려서 뒤에 배치)
  if (glowIntensity > 0) {
    applyGlow(ctx, 0, 0, radius, style.glowColor, glowIntensity);
  }

  // 2. 홀로그램 효과 (Lv7)
  if (isHologram && level === 7) {
    applyHologramEffect(ctx, 0, 0, radius, hologramTime);
  }

  // 3. 버블 본체 (그라데이션)
  const gradient = createBubbleGradient(ctx, 0, 0, radius, level);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = gradient;
  ctx.fill();

  // 4. 글래스 효과 (유리 느낌)
  applyGlassEffect(ctx, 0, 0, radius, level);

  // 5. 색맹 지원 - 형태 구분자
  if (showShapeIndicator) {
    drawShapeIndicator(ctx, 0, 0, radius, level);
  }

  // 6. 레벨 텍스트
  ctx.fillStyle = 'white';
  ctx.font = `bold ${radius * 0.5}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 4;
  ctx.fillText(level.toString(), 0, 0);

  ctx.restore();
}

/**
 * 머지 애니메이션 버블 렌더링
 * 젤리 효과: 150-200ms 내에 완료 (성능 고려)
 * 
 * Animation phases (0-1 progress):
 * 0.0-0.3: 빠르게 커짐 (pop)
 * 0.3-0.6: 젤리 진동 (wobble)
 * 0.6-1.0: 서서히 사라짐 (fade)
 */
export function renderMergeBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  level: BubbleLevel,
  progress: number // 0 ~ 1
): void {
  const baseRadius = getBubbleRadius(level);
  const style = getBubbleStyle(level);

  // 젤리 애니메이션 스케일 계산
  let scale: number;
  let alpha: number;
  
  if (progress < 0.3) {
    // Phase 1: Pop - 빠르게 커짐
    const t = progress / 0.3;
    scale = 1 + t * 0.3; // 1.0 -> 1.3
    alpha = 1;
  } else if (progress < 0.6) {
    // Phase 2: Wobble - 젤리 진동
    const t = (progress - 0.3) / 0.3;
    // 진동 함수: 빠른 왕복으로 젤리 느낌
    const wobble = Math.sin(t * Math.PI * 4) * 0.1 * (1 - t);
    scale = 1.3 + wobble;
    alpha = 1 - t * 0.2;
  } else {
    // Phase 3: Fade - 서서히 사라짐
    const t = (progress - 0.6) / 0.4;
    scale = 1.2 - t * 0.2;
    alpha = 0.8 - t * 0.8;
  }

  const radius = baseRadius * scale;

  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  ctx.translate(x, y);

  // 글로우 효과 (강조)
  applyGlow(ctx, 0, 0, radius, style.glowColor, 2);

  // 버블 본체 (그라데이션)
  const gradient = createBubbleGradient(ctx, 0, 0, radius, level);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = gradient;
  ctx.fill();

  // 글래스 효과
  applyGlassEffect(ctx, 0, 0, radius, level);

  // 테두리 강조 (머지 시 더 두껍게)
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.9})`;
  ctx.lineWidth = 3;
  ctx.stroke();

  // 레벨 텍스트
  ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
  ctx.font = `bold ${radius * 0.5}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 4;
  ctx.fillText(level.toString(), 0, 0);

  ctx.restore();
}

/**
 * 여러 버블을 batch로 렌더링 (성능 최적화)
 * 그림자는 한 번에 적용
 */
export function renderBubblesBatch(
  ctx: CanvasRenderingContext2D,
  bubbles: Array<{ x: number; y: number; level: BubbleLevel; rotation?: number }>
): void {
  // 그림자 설정을 한 번만 적용
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.2)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 5;

  bubbles.forEach(({ x, y, level, rotation = 0 }) => {
    renderBubble(ctx, x, y, level, { rotation, glowIntensity: 1 });
  });

  ctx.restore();
}

// Default export
export default {
  renderBubble,
  renderMergeBubble,
  renderBubblesBatch,
  applyBatchGlow,
  getBubbleRadius,
  getBubbleStyle,
};
