# 배포 전 체크리스트

## ✅ 완료된 정리 작업

### 1. 불필요한 파일 삭제
- ✅ `DEBUG_INFO.md` - 디버깅 가이드 문서 삭제
- ✅ `LOGIN_IMPLEMENTATION_GUIDE.md` - 구현 가이드 문서 삭제

### 2. 콘솔 로그 정리
- ✅ 개발용 `console.log` 제거 또는 개발 모드에서만 실행되도록 수정
- ✅ 에러 로그(`console.error`)는 유지 (프로덕션에서도 필요)
- ✅ 디버깅 로그는 `process.env.NODE_ENV === 'development'` 조건 추가

### 3. 클라이언트 코드 정리
- ✅ `imageUtils.js` - 프로덕션에서 디버깅 로그 비활성화
- ✅ `Home.jsx` - 이미지 로딩 성공 로그 제거
- ✅ `ProductDetail.jsx` - 이미지 로딩 성공 로그 제거
- ✅ `Checkout.jsx` - 포트원 초기화 로그 및 경고 로그 제거

### 4. 서버 코드 정리
- ✅ `userController.js` - 특정 사용자 디버깅 로그 제거
- ✅ `orderController.js` - 주문 생성/조회/취소 로그를 개발 모드에서만 실행
- ✅ `orderController.js` - 중복 주문 감지 로그 제거
- ✅ `orderController.js` - 결제 검증 성공 로그 제거

## 📋 배포 전 추가 확인 사항

### 환경 변수 설정
- [ ] `.env` 파일이 `.gitignore`에 포함되어 있는지 확인
- [ ] 프로덕션 환경 변수 설정:
  - `NODE_ENV=production`
  - `MONGODB_ATLAS_URL` 또는 `MONGODB_URI` 설정
  - `JWT_SECRET` 설정
  - `PORT` 설정 (필요시)
  - `PORTONE_API_KEY` 설정 (결제 검증용)

### 보안 확인
- [ ] 하드코딩된 API 키나 비밀번호가 없는지 확인
- [ ] CORS 설정이 프로덕션 도메인에 맞게 설정되어 있는지 확인
- [ ] JWT 토큰 만료 시간이 적절한지 확인

### 성능 최적화
- [ ] 클라이언트 빌드 최적화 확인 (`npm run build`)
- [ ] 이미지 최적화 (Cloudinary 사용 중)
- [ ] 불필요한 의존성 제거 확인

### 테스트
- [ ] 주요 기능 테스트:
  - [ ] 사용자 회원가입/로그인
  - [ ] 상품 조회/검색
  - [ ] 장바구니 추가/수정/삭제
  - [ ] 결제 프로세스
  - [ ] 주문 생성/조회
  - [ ] 관리자 기능

### 문서
- [ ] `README.md` 파일이 최신 상태인지 확인
- [ ] API 문서가 필요한 경우 작성

## 🚀 배포 단계

### 1. 클라이언트 빌드
```bash
cd client
npm run build
```

### 2. 서버 준비
```bash
cd server
npm install --production
```

### 3. 환경 변수 설정
프로덕션 서버에 `.env` 파일 생성 및 설정

### 4. 서버 실행
```bash
npm start
```

## 📝 참고사항

- 프로덕션에서는 `NODE_ENV=production`으로 설정하면 개발용 로그가 자동으로 비활성화됩니다.
- 에러 로그는 프로덕션에서도 유지되어 문제 추적에 도움이 됩니다.
- 중요한 이벤트(주문 생성, 취소 등)는 필요시 로깅 시스템(예: Winston, Pino)으로 전환하는 것을 고려하세요.

