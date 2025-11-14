# Shopping Mall Client

React + Vite를 사용한 쇼핑몰 프론트엔드 프로젝트입니다.

## 시작하기

### 1. 의존성 설치

```bash
npm install
```

### 2. 환경 변수 설정 (선택사항)

`.env.example` 파일을 참고하여 `.env` 파일을 생성하고 필요한 환경 변수를 설정하세요.

```bash
VITE_API_BASE_URL=http://localhost:3000/api
```

### 3. 개발 서버 실행

```bash
npm run dev
```

개발 서버가 `http://localhost:5173`에서 실행됩니다.

### 4. 프로덕션 빌드

```bash
npm run build
```

빌드된 파일은 `dist` 폴더에 생성됩니다.

### 5. 빌드 미리보기

```bash
npm run preview
```

## 프로젝트 구조

```
client/
├── public/              # 정적 파일
├── src/
│   ├── components/      # 재사용 가능한 컴포넌트
│   ├── pages/          # 페이지 컴포넌트
│   ├── hooks/          # 커스텀 훅
│   ├── services/       # API 서비스
│   │   └── api.js      # Axios 인스턴스 설정
│   ├── utils/          # 유틸리티 함수
│   │   └── constants.js # 상수 정의
│   ├── App.jsx         # 메인 앱 컴포넌트
│   ├── App.css         # 앱 스타일
│   ├── main.jsx        # 진입점
│   └── index.css      # 전역 스타일
├── index.html          # HTML 템플릿
├── vite.config.js      # Vite 설정
├── .eslintrc.cjs       # ESLint 설정
├── .gitignore
└── package.json
```

## 사용된 기술

- **React 18**: UI 라이브러리
- **Vite**: 빌드 도구 및 개발 서버
- **React Router DOM**: 라우팅
- **Axios**: HTTP 클라이언트
- **ESLint**: 코드 품질 도구

## 주요 기능

- ⚡ 빠른 HMR (Hot Module Replacement)
- 🎨 모던한 React 개발 환경
- 🔄 API 프록시 설정 (vite.config.js)
- 📦 최적화된 프로덕션 빌드
- 🛠️ ESLint 통합

## Vite 설정

`vite.config.js`에서 다음을 설정할 수 있습니다:

- **포트**: 기본값 5173
- **API 프록시**: `/api` 요청을 `http://localhost:3000`으로 프록시
- **빌드 옵션**: 소스맵, 출력 디렉토리 등

## 개발 팁

1. **컴포넌트 생성**: `src/components/` 폴더에 재사용 가능한 컴포넌트를 생성하세요.
2. **페이지 생성**: `src/pages/` 폴더에 페이지 컴포넌트를 생성하고 React Router로 연결하세요.
3. **API 호출**: `src/services/api.js`의 axios 인스턴스를 사용하여 API를 호출하세요.
4. **커스텀 훅**: `src/hooks/` 폴더에 재사용 가능한 커스텀 훅을 생성하세요.

## 다음 단계

1. React Router 설정
2. 컴포넌트 라이브러리 추가 (예: Material-UI, Tailwind CSS)
3. 상태 관리 라이브러리 추가 (예: Zustand, Redux)
4. API 통합
5. 인증/인가 구현





