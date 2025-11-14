# 배포 단계별 실행 가이드

## 🎯 배포 전 체크리스트

### 필수 준비사항
- [x] GitHub에 코드 업로드 완료
- [ ] MongoDB Atlas 계정 및 연결 문자열 준비
- [ ] JWT_SECRET 생성 (강력한 랜덤 문자열)
- [ ] 포트원 API 키 준비 (결제 기능 사용 시)

---

## 🚀 1단계: 서버 배포 (Cloudtype)

### 1-1. Cloudtype 접속 및 로그인
1. https://cloudtype.io 접속
2. GitHub 계정으로 로그인

### 1-2. 새 프로젝트 생성
1. "새 프로젝트" 또는 "New Project" 클릭
2. 프로젝트 이름: `shopping-mall-server`
3. 런타임: **Node.js 18** 선택

### 1-3. 소스 코드 연결
1. "소스 연결" 또는 "Connect Source" 클릭
2. GitHub 저장소 선택: `spchon72/vibe-coding-shopping-mall-demo`
3. 브랜치: `main` 선택
4. **⚠️ 중요**: 루트 디렉토리를 `/server`로 설정

### 1-4. 빌드 설정
- 빌드 명령어: `npm install --production`
- 시작 명령어: `npm start`
- 포트: `3000`

### 1-5. 환경 변수 설정
Cloudtype 대시보드의 "환경 변수" 메뉴에서 다음을 추가:

```
MONGODB_ATLAS_URL=mongodb+srv://username:password@cluster.mongodb.net/dbname
PORT=3000
NODE_ENV=production
JWT_SECRET=your-super-secret-jwt-key-here
JWT_EXPIRE=7d
CLIENT_URL=https://your-client-name.vercel.app
IMP_KEY=your-portone-api-key (선택사항)
IMP_SECRET=your-portone-secret-key (선택사항)
```

**⚠️ 주의사항:**
- `CLIENT_URL`은 클라이언트 배포 후에 업데이트해야 합니다
- 지금은 임시로 설정하고 나중에 수정하세요

### 1-6. 배포 실행
1. "배포" 또는 "Deploy" 버튼 클릭
2. 배포 완료까지 대기 (약 2-5분)
3. **서버 URL 확인 및 복사**: `https://your-server-name.cloudtype.app`

### 1-7. 서버 동작 확인
브라우저에서 다음 URL 접속:
- `https://your-server-name.cloudtype.app` → 서버 상태 확인
- `https://your-server-name.cloudtype.app/api` → API 상태 확인

**✅ 서버 URL을 메모해두세요!** 다음 단계에서 필요합니다.

---

## 🌐 2단계: 클라이언트 배포 (Vercel)

### 2-1. Vercel 접속 및 로그인
1. https://vercel.com 접속
2. GitHub 계정으로 로그인

### 2-2. 새 프로젝트 생성
1. "Add New Project" 클릭
2. GitHub 저장소 선택: `spchon72/vibe-coding-shopping-mall-demo`

### 2-3. 프로젝트 설정
1. **프로젝트 이름**: `shopping-mall-client` (또는 원하는 이름)
2. **Root Directory**: `client` 선택 ⚠️ 중요!
3. **Framework Preset**: Vite (자동 감지됨)
4. **Build Command**: `npm run build` (자동 감지됨)
5. **Output Directory**: `dist` (자동 감지됨)

### 2-4. 환경 변수 설정
"Environment Variables" 섹션에서 추가:

```
VITE_API_BASE_URL=https://your-server-name.cloudtype.app/api
```

**⚠️ 중요**: 
- `your-server-name.cloudtype.app`을 1단계에서 받은 실제 서버 URL로 변경
- URL 끝에 `/api`를 반드시 포함

### 2-5. 배포 실행
1. "Deploy" 버튼 클릭
2. 배포 완료까지 대기 (약 1-3분)
3. **클라이언트 URL 확인 및 복사**: `https://your-client-name.vercel.app`

### 2-6. 클라이언트 동작 확인
브라우저에서 클라이언트 URL 접속하여 확인:
- 페이지가 정상적으로 로드되는지
- API 연결이 되는지 (개발자 도구 Network 탭 확인)

**✅ 클라이언트 URL을 메모해두세요!** 다음 단계에서 필요합니다.

---

## 🔧 3단계: 서버 CORS 설정 업데이트

### 3-1. Cloudtype 환경 변수 업데이트
1. Cloudtype 대시보드로 이동
2. 프로젝트 선택: `shopping-mall-server`
3. "환경 변수" 메뉴로 이동
4. `CLIENT_URL` 환경 변수 수정:
   - 기존: `https://your-client-name.vercel.app` (임시)
   - 수정: 2단계에서 받은 실제 클라이언트 URL로 변경
   - 예: `https://shopping-mall-client.vercel.app`

### 3-2. 서버 재시작
1. Cloudtype에서 "재시작" 또는 "Restart" 클릭
2. 또는 자동으로 재배포될 수 있음

### 3-3. CORS 확인
1. 클라이언트 페이지에서 개발자 도구 열기 (F12)
2. Console 탭에서 CORS 에러가 없는지 확인
3. Network 탭에서 API 요청이 성공하는지 확인

---

## ✅ 최종 확인사항

### 서버 확인
- [ ] 서버 URL 접속 시 정상 응답
- [ ] `/api` 엔드포인트 정상 작동
- [ ] MongoDB 연결 정상

### 클라이언트 확인
- [ ] 클라이언트 URL 접속 시 정상 로드
- [ ] API 요청이 서버로 정상 전송
- [ ] CORS 에러 없음

### 기능 테스트
- [ ] 회원가입 기능
- [ ] 로그인 기능
- [ ] 상품 조회 기능
- [ ] 장바구니 기능
- [ ] 주문 기능 (결제 설정 시)

---

## 🐛 문제 해결

### 서버 배포 문제

**문제: MongoDB 연결 실패**
- 해결: `MONGODB_ATLAS_URL` 확인
- MongoDB Atlas에서 Network Access에 Cloudtype IP 추가

**문제: 포트 에러**
- 해결: Cloudtype에서 포트를 `3000`으로 설정 확인

**문제: 빌드 실패**
- 해결: Cloudtype 로그 확인
- 로컬에서 `npm install --production` 성공하는지 확인

### 클라이언트 배포 문제

**문제: API 연결 실패**
- 해결: `VITE_API_BASE_URL` 환경 변수 확인
- 서버 URL이 올바른지 확인 (끝에 `/api` 포함)

**문제: 빌드 실패**
- 해결: Vercel 로그 확인
- 로컬에서 `npm run build` 성공하는지 확인

**문제: CORS 에러**
- 해결: 서버의 `CLIENT_URL` 환경 변수 확인
- 클라이언트 URL과 일치하는지 확인
- 서버 재시작 확인

---

## 📞 추가 도움말

- **Cloudtype 문서**: https://docs.cloudtype.io
- **Vercel 문서**: https://vercel.com/docs
- **MongoDB Atlas**: https://www.mongodb.com/cloud/atlas
- **포트원 문서**: https://developers.portone.io

