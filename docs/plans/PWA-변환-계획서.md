# Merge Bubble PWA 변환 계획서

**작성일**: 2026-02-13  
**플랜 이름**: `merge-bubble-pwa`  
**예상 소요시간**: 2.5시간

---

## 프로젝트 개요

| 항목 | 내용 |
|------|------|
| **프로젝트명** | Merge Bubble PWA |
| **기존 스택** | Next.js 16 + React 19 + TypeScript + Matter.js + Zustand + Neon Auth |
| **목표** | 홈 화면 설치, 오프라인 게임 플레이, 앱 경험 제공 |
| **소스 프로젝트** | `neon-auth-app` |

---

## 비전

기존 Neon Auth + Merge Bubble 게임을 PWA(Progressive Web App)로 변환하여  
사용자가 홈 화면에 앱을 설치하고 오프라인에서도 게임을 즐길 수 있게 합니다.

기존 인증 시스템(Neon Auth)과 통합하여 로그인 상태를 유지하면서  
오프라인 모드에서도 게임 플레이가 가능하도록 구현합니다.

---

## Phase 계획

| Phase | 이름 | 완료 조건 | 예상 시간 |
|-------|------|----------|----------|
| **P1** | PWA 기초 설정 | manifest.json, 아이콘, 메타태그 설정 완료 | 30분 |
| **P2** | Service Worker 구현 | 오프라인 캐싱, SW 등록, 캐싱 전략 적용 | 45분 |
| **P3** | 오프라인 게임 경험 | 온라인 상태 감지, 점수 동기화, 오프라인 UI | 45분 |
| **P4** | PWA 테스트 및 최적화 | Lighthouse 90점+, 모바일 설치 테스트 | 30분 |

---

## Phase 1: PWA 기초 설정

### 목표
PWA 기반 마련 (Manifest, 아이콘, 메타태그)

### 완료 기준
- [ ] `manifest.json` 생성 (앱 이름, 아이콘, 테마색상, display: standalone)
- [ ] 192x192, 512x512 아이콘 파일 생성/배치
- [ ] `layout.tsx`에 manifest 연결 및 PWA 메타태그 추가
- [ ] DevTools > Application > Manifest에서 정상 표시 확인

### 생성 파일
```
public/
├── manifest.json
└── icons/
    ├── icon-192x192.png
    └── icon-512x512.png
```

### 주의사항
- 기존 Neon Auth 인증 유지
- `display: standalone` 설정 (브라우저 주소창 제거)
- 테마색상은 기존 게임 디자인(시안/블루)과 통일

---

## Phase 2: Service Worker 구현

### 목표
오프라인 캐싱 및 백그라운드 동기화

### 완료 기준
- [ ] `public/sw.js` 생성 (Cache API 활용)
- [ ] 정적 asset 캐싱 (JS, CSS, 게임 로직)
- [ ] `/game` 페이지 캐싱
- [ ] 인증 API는 Network Only로 제외
- [ ] ServiceWorker 등록 컴포넌트 생성 및 layout.tsx에 추가
- [ ] DevTools > Application > Service Workers에서 등록 확인

### 캐싱 전략

| 리소스 | 전략 | 설명 |
|--------|------|------|
| 정적 파일 | Cache First | JS, CSS, 이미지 오프라인 제공 |
| 게임 페이지 | Cache First | /game 오프라인에서 실행 |
| 인증 API | Network Only | 보안 유지, 항상 실시간 |
| 기타 | Network First | 온라인 우선, 실패 시 캐시 |

### 주의사항
- Matter.js, Zustand 등 라이브러리 캐싱
- Canvas 및 게임 로직 캐싱
- CACHE_NAME에 버전 포함 (캐시 무효화)
- 로그인 상태는 localStorage로 관리 (별도 캐싱 불필요)

---

## Phase 3: 오프라인 게임 경험

### 목표
인증 + 오프라인 모드 통합

### 완료 기준
- [ ] `useOnlineStatus` 훅 구현 (네트워크 상태 감지)
- [ ] 오프라인 시에도 게임 플레이 가능하도록 처리
- [ ] 온라인 복귀 시 점수 동기화 로직 구현
- [ ] "오프라인 모드" UI 표시 (GameUI에 추가)
- [ ] `beforeinstallprompt` 이벤트 처리 (설치 버튼)
- [ ] 로그인하지 않은 사용자도 게임 체험 가능하도록 처리

### 시나리오 처리

| 상황 | 동작 |
|------|------|
| 온라인 + 로그인 | 정상 게임 + 점수 서버 저장 |
| 오프라인 + 로그인 | 게임 가능 + 점수는 localStorage 임시 저장 |
| 오프라인 → 온라인 | localStorage 점수를 서버에 동기화 |
| 로그인 안 함 | 게임 가능 (점수는 세션 동안만) |

---

## Phase 4: PWA 테스트 및 최적화

### 목표
Lighthouse 100점 달성 및 실제 설치 테스트

### 완료 기준
- [ ] Chrome DevTools > Lighthouse PWA Audit 90점 이상
- [ ] 실제 모바일 기기(Android/iOS)에서 설치 테스트
- [ ] 홈 화면 아이콘 클릭 시 standalone 모드 실행 확인
- [ ] 오프라인 모드에서 게임 플레이 테스트
- [ ] 점수 저장/동기화 정상 작동 확인

### 테스트 체크리스트
- [ ] 홈 화면에 추가 버튼 표시
- [ ] 앱 아이콘 클릭 시 전체 화면 실행
- [ ] 비행기 모드에서 게임 로딩 가능
- [ ] 점수 정상 저장/표시
- [ ] 로그인 상태 유지
- [ ] 사운드/애니메이션 정상 작동

---

## 위험 요소 및 대응

### High Risk
| 위험 | 대응 방안 |
|------|----------|
| 인증 + 오프라인 충돌 | API는 항상 Network Only로 설정 |
| 캐시 무효화 | CACHE_NAME에 버전 포함 (예: merge-bubble-v1) |

### Medium Risk
| 위험 | 대응 방안 |
|------|----------|
| Canvas 성능 저하 | Matter.js 캐시, WebGL 컨텍스트 재생성 |
| iOS Safari 미지원 | iOS 11.3+ 지원, 홈 화면에 추가 메뉴 사용 |

### Low Risk
| 위험 | 대응 방안 |
|------|----------|
| SW 업데이트 딜레이 | skipWaiting() 사용, 사용자에게 업데이트 알림 |

---

## 아키텍처

```
Frontend: Next.js 16 + React 19 + TypeScript
Backend: Neon Auth (@neondatabase/neon-js)
Database: Neon PostgreSQL (Auth managed)
Physics: Matter.js
State Management: Zustand
Styling: Tailwind CSS
PWA Technologies:
  - Web App Manifest
  - Service Worker (Cache API)
  - beforeinstallprompt API
```

---

## 다음 단계

1. **Phase 1 시작**: `/weave-craft P1`
2. **진행 상황 확인**: `/weave-status`
3. **원래 플랜으로 돌아가기**: `/weave-switch asmr-merge-bubble`

---

## 참고

- 기존 Neon Auth 프로젝트에 PWA 기능 추가
- 인증 시스템과 오프라인 모드 분리 설계
- Service Worker는 public/sw.js에 위치
- 아이콘은 PNG 형식 권장 (투명도 지원)
- 테마색상: #0284c7 (시안 블루)
