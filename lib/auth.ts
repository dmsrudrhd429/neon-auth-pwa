import { createAuthClient } from '@neondatabase/neon-js/auth';

export const authClient = createAuthClient(
  process.env.NEXT_PUBLIC_NEON_AUTH_URL!
);

// ============================================
// Session Storage 기반 토큰 관리 유틸리티
// ============================================
// 보안 강화: 브라우저 탭/창 닫히면 토큰 자동 삭제

/**
 * 저장소 키 상수
 * 키 이름 변경 시 마이그레이션 로직도 업데이트 필요
 */
const STORAGE_KEYS = {
  TOKEN: 'neon-auth-token',
  REFRESH_TOKEN: 'neon-auth-refresh-token',
  USER: 'neon-auth-user',
  LAST_USER: 'merge-bubble-last-user',
} as const;

type StorageKey = keyof typeof STORAGE_KEYS;

/**
 * Session Storage 유틸리티
 * 서버 사이드 렌더링(SSR) 안전하게 처리
 */
export const sessionStorageUtil = {
  /**
   * 아이템 가져오기
   * SSR 환경에서는 null 반환
   */
  get: <T = string>(key: StorageKey): T | null => {
    if (typeof window === 'undefined') {
      return null;
    }

    try {
      const item = sessionStorage.getItem(STORAGE_KEYS[key]);
      if (!item) return null;

      // JSON 파싱 시도 (객체 저장된 경우)
      try {
        return JSON.parse(item) as T;
      } catch {
        // 문자열 그대로 반환
        return item as unknown as T;
      }
    } catch (error) {
      console.error(`[sessionStorage] get error for key "${key}":`, error);
      return null;
    }
  },

  /**
   * 아이템 저장
   * 객체는 자동으로 JSON.stringify
   */
  set: <T = string>(key: StorageKey, value: T): boolean => {
    if (typeof window === 'undefined') {
      return false;
    }

    try {
      const storageKey = STORAGE_KEYS[key];
      const storageValue =
        typeof value === 'string' ? value : JSON.stringify(value);

      sessionStorage.setItem(storageKey, storageValue);
      return true;
    } catch (error) {
      console.error(`[sessionStorage] set error for key "${key}":`, error);
      return false;
    }
  },

  /**
   * 아이템 삭제
   */
  remove: (key: StorageKey): boolean => {
    if (typeof window === 'undefined') {
      return false;
    }

    try {
      sessionStorage.removeItem(STORAGE_KEYS[key]);
      return true;
    } catch (error) {
      console.error(`[sessionStorage] remove error for key "${key}":`, error);
      return false;
    }
  },

  /**
   * 모든 인증 데이터 초기화
   */
  clearAuth: (): boolean => {
    if (typeof window === 'undefined') {
      return false;
    }

    try {
      Object.keys(STORAGE_KEYS).forEach((key) => {
        sessionStorage.removeItem(STORAGE_KEYS[key as StorageKey]);
      });
      return true;
    } catch (error) {
      console.error('[sessionStorage] clearAuth error:', error);
      return false;
    }
  },
};

/**
 * 토큰 관리 유틸리티
 * 타입 안전하게 토큰 저장/조회/삭제
 */
export const tokenManager = {
  /**
   * 액세스 토큰 저장
   */
  setToken: (token: string): boolean => {
    return sessionStorageUtil.set('TOKEN', token);
  },

  /**
   * 액세스 토큰 조회
   */
  getToken: (): string | null => {
    return sessionStorageUtil.get<string>('TOKEN');
  },

  /**
   * 액세스 토큰 삭제
   */
  removeToken: (): boolean => {
    return sessionStorageUtil.remove('TOKEN');
  },

  /**
   * 리프레시 토큰 저장
   */
  setRefreshToken: (token: string): boolean => {
    return sessionStorageUtil.set('REFRESH_TOKEN', token);
  },

  /**
   * 리프레시 토큰 조회
   */
  getRefreshToken: (): string | null => {
    return sessionStorageUtil.get<string>('REFRESH_TOKEN');
  },

  /**
   * 리프레시 토큰 삭제
   */
  removeRefreshToken: (): boolean => {
    return sessionStorageUtil.remove('REFRESH_TOKEN');
  },

  /**
   * 사용자 정보 저장
   */
  setUser: <T extends Record<string, unknown>>(user: T): boolean => {
    return sessionStorageUtil.set('USER', user);
  },

  /**
   * 사용자 정보 조회
   */
  getUser: <T extends Record<string, unknown>>(): T | null => {
    return sessionStorageUtil.get<T>('USER');
  },

  /**
   * 사용자 정보 삭제
   */
  removeUser: (): boolean => {
    return sessionStorageUtil.remove('USER');
  },

  /**
   * 마지막 로그인 사용자 저장 (게임 연동용)
   */
  setLastUser: (email: string): boolean => {
    return sessionStorageUtil.set('LAST_USER', email);
  },

  /**
   * 마지막 로그인 사용자 조회 (게임 연동용)
   */
  getLastUser: (): string | null => {
    return sessionStorageUtil.get<string>('LAST_USER');
  },

  /**
   * 마지막 로그인 사용자 삭제
   */
  removeLastUser: (): boolean => {
    return sessionStorageUtil.remove('LAST_USER');
  },

  /**
   * 모든 인증 정보 초기화 (로그아웃)
   */
  clearAll: (): boolean => {
    return sessionStorageUtil.clearAuth();
  },

  /**
   * 인증 상태 확인
   */
  isAuthenticated: (): boolean => {
    return tokenManager.getToken() !== null;
  },
};

/**
 * LocalStorage → SessionStorage 마이그레이션
 * 기존 localStorage에 저장된 토큰을 sessionStorage로 이동
 */
export function migrateFromLocalStorage(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  try {
    let migrated = false;

    // 마이그레이션할 키 매핑
    const migrationMap: Record<string, StorageKey> = {
      'neon-auth-token': 'TOKEN',
      'neon-auth-refresh-token': 'REFRESH_TOKEN',
      'neon-auth-user': 'USER',
      'merge-bubble-last-user': 'LAST_USER',
    };

    Object.entries(migrationMap).forEach(([oldKey, newKey]) => {
      const oldValue = localStorage.getItem(oldKey);
      if (oldValue) {
        // sessionStorage로 이동
        sessionStorageUtil.set(newKey, oldValue);
        // localStorage에서 삭제
        localStorage.removeItem(oldKey);
        migrated = true;
        console.log(`[Migration] Moved "${oldKey}" from localStorage to sessionStorage`);
      }
    });

    if (migrated) {
      console.log('[Migration] Token migration from localStorage to sessionStorage completed');
    }

    return migrated;
  } catch (error) {
    console.error('[Migration] Migration error:', error);
    return false;
  }
}

/**
 * 보안 헤더 생성 (API 요청용)
 */
export function getAuthHeaders(): Record<string, string> {
  const token = tokenManager.getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}
