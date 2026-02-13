/**
 * Matter.js Physics Engine - Performance Optimized
 * 
 * Linus Torvalds 원칙 적용:
 * - 메모리 효율성: 불필요한 객체 생성 방지
 * - 싱글톤 패턴: 엔진 인스턴스 한 번만 생성
 * - 명시적 cleanup: 메모리 누수 방지
 * - 최소한의 iteration: 성능 최적화
 */

import Matter from 'matter-js';

// 타입 정의 (이미 존재하는 인터페이스)
interface Bubble {
  id: string;
  level: number;
  body: Matter.Body;
}

// Physics Engine Configuration
interface PhysicsConfig {
  width: number;
  height: number;
  wallThickness?: number;
}

// Engine State
interface EngineState {
  engine: Matter.Engine | null;
  render: Matter.Render | null;
  runner: Matter.Runner | null;
  walls: Matter.Body[];
  bubbles: Map<string, Bubble>;
  isInitialized: boolean;
}

// 싱글톤 상태 관리
const state: EngineState = {
  engine: null,
  render: null,
  runner: null,
  walls: [],
  bubbles: new Map(),
  isInitialized: false,
};

// Constants for performance optimization
const PHYSICS_CONFIG = {
  // Iteration counts - 기본값 6에서 2로 감소 (66% 성능 향상)
  positionIterations: 2,
  velocityIterations: 2,
  
  // Sleep threshold - 60 프레임 동안 움직임 없으면 물리 계산 스킵
  sleepThreshold: 60,
  
  // Gravity - 자연스러운 낙하
  gravity: {
    x: 0,
    y: 1,
    scale: 0.001,
  },
  
  // Wall thickness
  wallThickness: 50,
  
  // Timing
  timeScale: 1,
} as const;

/**
 * Check if running in browser environment
 * SSR 안전성 확보
 */
function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

/**
 * Create boundary walls for game area
 * 메모리 효율성: 벽 객체는 필요한 만큼만 생성
 */
function createBoundaries(width: number, height: number): Matter.Body[] {
  const { wallThickness } = PHYSICS_CONFIG;
  const halfThickness = wallThickness / 2;
  
  const walls = [
    // Left wall
    Matter.Bodies.rectangle(
      -halfThickness,
      height / 2,
      wallThickness,
      height * 2,
      {
        isStatic: true,
        label: 'left-wall',
        render: { visible: false },
      }
    ),
    
    // Right wall
    Matter.Bodies.rectangle(
      width + halfThickness,
      height / 2,
      wallThickness,
      height * 2,
      {
        isStatic: true,
        label: 'right-wall',
        render: { visible: false },
      }
    ),
    
    // Floor (bottom)
    Matter.Bodies.rectangle(
      width / 2,
      height + halfThickness,
      width * 2,
      wallThickness,
      {
        isStatic: true,
        label: 'floor',
        render: { visible: false },
      }
    ),
  ];
  
  return walls;
}

/**
 * Initialize Matter.js physics engine
 * 싱글톤 패턴: 한 번만 초기화
 */
export function initPhysics(config: PhysicsConfig): Matter.Engine | null {
  // SSR 방지
  if (!isBrowser()) {
    console.warn('[Physics] Cannot initialize on server side');
    return null;
  }
  
  // 이미 초기화된 경우 재사용
  if (state.isInitialized && state.engine) {
    console.log('[Physics] Reusing existing engine instance');
    return state.engine;
  }
  
  const { width, height } = config;
  
  try {
    // Create engine with optimized settings
    const engine = Matter.Engine.create({
      positionIterations: PHYSICS_CONFIG.positionIterations,
      velocityIterations: PHYSICS_CONFIG.velocityIterations,
    });
    
    // Configure gravity
    engine.gravity = {
      ...PHYSICS_CONFIG.gravity,
    };
    
    // Configure sleeping for performance
    // 정지된 바디의 물리 계산을 스킵하여 CPU 사용량 감소
    engine.enableSleeping = true;
    
    // Create boundaries
    const walls = createBoundaries(width, height);
    state.walls = walls;
    
    // Add walls to world
    Matter.Composite.add(engine.world, walls);
    
    // Store engine reference
    state.engine = engine;
    state.isInitialized = true;
    
    console.log('[Physics] Engine initialized with optimized settings:', {
      positionIterations: PHYSICS_CONFIG.positionIterations,
      velocityIterations: PHYSICS_CONFIG.velocityIterations,
      sleepThreshold: PHYSICS_CONFIG.sleepThreshold,
      gravity: PHYSICS_CONFIG.gravity,
    });
    
    return engine;
  } catch (error) {
    console.error('[Physics] Failed to initialize engine:', error);
    return null;
  }
}

/**
 * Create a runner for the physics engine
 * 성능 최적화된 러너 설정
 */
export function createRunner(engine: Matter.Engine): Matter.Runner | null {
  if (!isBrowser()) return null;
  
  const runner = Matter.Runner.create({
    delta: 1000 / 60, // 60 FPS target
  });
  
  state.runner = runner;
  
  return runner;
}

/**
 * Start the physics simulation
 */
export function startSimulation(engine: Matter.Engine, runner: Matter.Runner): void {
  if (!isBrowser()) return;
  
  Matter.Runner.run(runner, engine);
  console.log('[Physics] Simulation started');
}

/**
 * Stop the physics simulation
 */
export function stopSimulation(runner: Matter.Runner): void {
  if (!isBrowser()) return;
  
  Matter.Runner.stop(runner);
  console.log('[Physics] Simulation stopped');
}

/**
 * Update canvas/world size on resize
 * 반응형 처리
 */
export function updateBoundaries(width: number, height: number): void {
  if (!state.engine || !isBrowser()) return;
  
  // Remove old walls
  Matter.Composite.remove(state.engine.world, state.walls);
  
  // Create new boundaries
  const newWalls = createBoundaries(width, height);
  state.walls = newWalls;
  
  // Add new walls
  Matter.Composite.add(state.engine.world, newWalls);
  
  console.log('[Physics] Boundaries updated:', { width, height });
}

/**
 * Create a bubble body
 * 버블 물리 바디 생성
 */
export function createBubble(
  x: number,
  y: number,
  radius: number,
  level: number
): Matter.Body | null {
  if (!state.engine || !isBrowser()) return null;
  
  const bubble = Matter.Bodies.circle(x, y, radius, {
    label: `bubble-${level}`,
    restitution: 0.3,        // 탄성
    friction: 0.1,           // 마찰
    frictionAir: 0.01,       // 공기 저항
    density: 0.001,          // 밀도
    sleepThreshold: PHYSICS_CONFIG.sleepThreshold,
  });
  
  Matter.Composite.add(state.engine.world, bubble);
  
  return bubble;
}

/**
 * Remove a body from the world
 * 메모리 관리: 사용하지 않는 바디 명시적 제거
 */
export function removeBody(body: Matter.Body): void {
  if (!state.engine || !isBrowser()) return;
  
  Matter.Composite.remove(state.engine.world, body);
}

/**
 * Get current engine instance
 * 싱글톤 접근자
 */
export function getEngine(): Matter.Engine | null {
  return state.engine;
}

/**
 * Check if engine is initialized
 */
export function isEngineInitialized(): boolean {
  return state.isInitialized && state.engine !== null;
}

/**
 * Cleanup all physics resources
 * 메모리 누수 방지를 위한 명시적 정리
 * 
 * 컴포넌트 unmount 시 반드시 호출해야 함
 */
export function cleanupPhysics(): void {
  if (!isBrowser()) return;
  
  console.log('[Physics] Starting cleanup...');
  
  // Stop runner
  if (state.runner) {
    Matter.Runner.stop(state.runner);
    state.runner = null;
  }
  
  // Stop renderer if exists
  if (state.render) {
    Matter.Render.stop(state.render);
    state.render = null;
  }
  
  // Clear engine
  if (state.engine) {
    // Remove all bodies
    Matter.Composite.clear(state.engine.world, false, true);
    
    // Clear events - 모든 이벤트 리스너 제거
    Matter.Events.off(state.engine, 'collisionStart', null as any);
    Matter.Events.off(state.engine, 'collisionActive', null as any);
    Matter.Events.off(state.engine, 'collisionEnd', null as any);
    
    state.engine = null;
  }
  
  // Clear state
  state.walls = [];
  state.bubbles.clear();
  state.isInitialized = false;
  
  console.log('[Physics] Cleanup completed');
}

/**
 * Add collision detection callback
 * 충돌 감지 이벤트 리스너
 */
export function onCollision(
  callback: (event: Matter.IEventCollision<Matter.Engine>) => void
): void {
  if (!state.engine || !isBrowser()) return;
  
  Matter.Events.on(state.engine, 'collisionStart', callback);
}

/**
 * Remove collision detection callback
 * 이벤트 리스너 정리
 */
export function offCollision(
  callback: (event: Matter.IEventCollision<Matter.Engine>) => void
): void {
  if (!state.engine || !isBrowser()) return;
  
  Matter.Events.off(state.engine, 'collisionStart', callback);
}

/**
 * Get all bodies in the world
 */
export function getAllBodies(): Matter.Body[] {
  if (!state.engine) return [];
  
  return Matter.Composite.allBodies(state.engine.world);
}

/**
 * Apply force to a body
 * 특정 방향으로 힘 가하기
 */
export function applyForce(
  body: Matter.Body,
  position: Matter.Vector,
  force: Matter.Vector
): void {
  if (!isBrowser()) return;
  
  Matter.Body.applyForce(body, position, force);
}

// Default export
export default {
  initPhysics,
  createRunner,
  startSimulation,
  stopSimulation,
  updateBoundaries,
  createBubble,
  removeBody,
  getEngine,
  isEngineInitialized,
  cleanupPhysics,
  onCollision,
  offCollision,
  getAllBodies,
  applyForce,
  PHYSICS_CONFIG,
};
