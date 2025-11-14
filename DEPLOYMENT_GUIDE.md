# 배포 가이드 (Vercel + Cloudtype)

## 📋 배포 순서

**중요: GitHub에 코드를 먼저 올려야 합니다!**

1. **GitHub에 코드 업로드** - 필수 선행 작업
2. **서버 배포 (Cloudtype)** - 먼저 진행
3. **서버 URL 확인 및 환경 변수 설정**
4. **클라이언트 배포 (Vercel)** - 서버 배포 후 진행

---

## 🔴 0단계: GitHub에 코드 올리기 (필수!)

**⚠️ 중요**: Cloudtype과 Vercel은 GitHub 저장소 연결이 필요합니다.
배포 전에 반드시 GitHub에 코드를 먼저 올려야 합니다.

### GitHub 푸시 단계

1. **Git 초기화** (아직 안 했다면)
   ```bash
   git init
   ```

2. **파일 추가 및 커밋**
   ```bash
   git add .
   git commit -m "Initial commit: Shopping Mall Demo project"
   ```

3. **GitHub 원격 저장소 연결**
   ```bash
   git remote add origin https://github.com/spchon72/vibe-coding-shopping-mall-demo.git
   git branch -M main
   git push -u origin main
   ```

4. **GitHub에서 확인**
   - https://github.com/spchon72/vibe-coding-shopping-mall-demo 접속
   - 모든 파일이 올라갔는지 확인

**자세한 가이드**: [GITHUB_SETUP.md](./GITHUB_SETUP.md) 참고

**✅ GitHub 푸시 완료 후 다음 단계로 진행하세요!**

---

## 🚀 1단계: 서버 배포 (Cloudtype)

### 1-1. 배포 전 준비사항

#### ✅ 필수 환경 변수 확인
서버 배포 전에 다음 환경 변수들을 준비하세요:

```bash
# MongoDB 연결
MONGODB_ATLAS_URL=mongodb+srv://username:password@cluster.mongodb.net/dbname
# 또는
MONGODB_URI=mongodb://localhost:27017/shopping-mall

# 서버 설정
PORT=3000
NODE_ENV=production

# JWT 인증
JWT_SECRET=your-super-secret-jwt-key-here
JWT_EXPIRE=7d

# 포트원 결제 (선택사항 - 결제 기능 사용 시 필수)
IMP_KEY=your-portone-api-key
IMP_SECRET=your-portone-secret-key
```

#### ✅ Cloudtype 배포 설정 파일 생성

`server/cloudtype.yml` 파일을 생성하세요:

```yaml
name: shopping-mall-server
runtime: nodejs
version: 18
build:
  commands:
    - npm install --production
run:
  command: npm start
  port: 3000
env:
  - key: NODE_ENV
    value: production
  - key: PORT
    value: "3000"
```

### 1-2. Cloudtype 배포 단계

1. **Cloudtype 계정 생성 및 로그인**
   - https://cloudtype.io 접속
   - GitHub 계정으로 로그인 (권장)

2. **새 프로젝트 생성**
   - "새 프로젝트" 클릭
   - 프로젝트 이름: `shopping-mall-server`
   - 런타임: Node.js 18 선택

3. **소스 코드 연결**
   - GitHub 저장소 연결
   - 브랜치: `main` 또는 `master`
   - 루트 디렉토리: `/server` 지정

4. **환경 변수 설정**
   - Cloudtype 대시보드에서 "환경 변수" 메뉴로 이동
   - 위에서 준비한 모든 환경 변수 추가:
     ```
     MONGODB_ATLAS_URL=...
     PORT=3000
     NODE_ENV=production
     JWT_SECRET=...
     JWT_EXPIRE=7d
     IMP_KEY=... (선택사항)
     IMP_SECRET=... (선택사항)
     ```

5. **빌드 및 배포 설정**
   - 빌드 명령어: `npm install --production`
   - 시작 명령어: `npm start`
   - 포트: `3000`

6. **배포 실행**
   - "배포" 버튼 클릭
   - 배포 완료까지 대기 (약 2-5분)

7. **서버 URL 확인**
   - 배포 완료 후 제공되는 URL 확인
   - 예: `https://your-server-name.cloudtype.app`
   - 이 URL을 복사해두세요 (다음 단계에서 사용)

8. **서버 동작 확인**
   - 브라우저에서 `https://your-server-name.cloudtype.app/api` 접속
   - 정상 응답 확인

---

## 🌐 2단계: 클라이언트 배포 (Vercel)

### 2-1. 배포 전 준비사항

#### ✅ API URL 설정
서버 배포 후 받은 URL을 사용하여 클라이언트 환경 변수를 설정합니다.

#### ✅ Vercel 배포 설정 파일 생성

`client/vercel.json` 파일을 생성하세요:

```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "devCommand": "npm run dev",
  "installCommand": "npm install",
  "framework": "vite",
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

### 2-2. Vercel 배포 단계

1. **Vercel 계정 생성 및 로그인**
   - https://vercel.com 접속
   - GitHub 계정으로 로그인 (권장)

2. **새 프로젝트 생성**
   - "Add New Project" 클릭
   - GitHub 저장소 선택
   - 프로젝트 이름: `shopping-mall-client`

3. **프로젝트 설정**
   - **Root Directory**: `client` 선택
   - **Framework Preset**: Vite 선택
   - **Build Command**: `npm run build` (자동 감지됨)
   - **Output Directory**: `dist` (자동 감지됨)

4. **환경 변수 설정**
   - "Environment Variables" 섹션으로 이동
   - 다음 환경 변수 추가:
     ```
     VITE_API_BASE_URL=https://your-server-name.cloudtype.app/api
     ```
   - ⚠️ **중요**: 서버 URL 끝에 `/api`를 포함해야 합니다!

5. **배포 실행**
   - "Deploy" 버튼 클릭
   - 배포 완료까지 대기 (약 1-3분)

6. **클라이언트 URL 확인**
   - 배포 완료 후 제공되는 URL 확인
   - 예: `https://your-client-name.vercel.app`

7. **동작 확인**
   - 브라우저에서 클라이언트 URL 접속
   - API 연결이 정상적으로 작동하는지 확인

---

## 🔧 3단계: CORS 설정 업데이트

### 서버 CORS 설정

서버 코드(`server/index.js`)는 이미 CORS 설정이 포함되어 있습니다. 
클라이언트 배포 후 서버의 `CLIENT_URL` 환경 변수를 업데이트하세요:

1. Cloudtype 대시보드로 이동
2. 환경 변수 메뉴에서 `CLIENT_URL` 수정
3. 값: `https://your-client-name.vercel.app` (실제 클라이언트 URL)
4. 서버 재배포 또는 재시작

---

## ✅ 배포 후 확인사항

### 서버 확인
- [ ] 서버 URL로 접속 시 정상 응답
- [ ] `/api` 엔드포인트 정상 작동
- [ ] MongoDB 연결 정상
- [ ] 환경 변수 모두 설정됨

### 클라이언트 확인
- [ ] 클라이언트 URL로 접속 시 정상 로드
- [ ] API 요청이 서버로 정상 전송
- [ ] 로그인/회원가입 기능 정상
- [ ] 상품 조회 기능 정상
- [ ] 장바구니 기능 정상
- [ ] 결제 기능 정상 (포트원 설정 시)

### 통합 확인
- [ ] 클라이언트에서 서버 API 호출 정상
- [ ] CORS 에러 없음
- [ ] 인증 토큰 정상 작동
- [ ] 모든 페이지 정상 로드

---

## 🐛 문제 해결

### 서버 배포 문제

**문제: MongoDB 연결 실패**
- 해결: `MONGODB_ATLAS_URL` 환경 변수 확인
- MongoDB Atlas에서 IP 화이트리스트에 Cloudtype IP 추가

**문제: 포트 에러**
- 해결: Cloudtype에서 포트를 `3000`으로 설정 확인

**문제: 환경 변수 누락**
- 해결: 모든 필수 환경 변수가 설정되었는지 확인

### 클라이언트 배포 문제

**문제: API 연결 실패**
- 해결: `VITE_API_BASE_URL` 환경 변수 확인
- 서버 URL이 올바른지 확인 (끝에 `/api` 포함)

**문제: 빌드 실패**
- 해결: 로컬에서 `npm run build` 성공하는지 확인
- Vercel 로그에서 에러 메시지 확인

**문제: CORS 에러**
- 해결: 서버의 CORS 설정에 클라이언트 도메인 추가
- `server/index.js`의 `corsOptions.origin` 확인

---

## 📝 체크리스트

### 배포 전
- [ ] 서버 코드 테스트 완료
- [ ] 클라이언트 코드 테스트 완료
- [ ] 로컬 빌드 성공 확인
- [ ] 환경 변수 목록 작성
- [ ] MongoDB Atlas 계정 및 연결 문자열 준비
- [ ] 포트원 API 키 준비 (결제 기능 사용 시)

### 서버 배포
- [ ] Cloudtype 계정 생성
- [ ] `cloudtype.yml` 파일 생성
- [ ] GitHub 저장소 연결
- [ ] 환경 변수 모두 설정
- [ ] 배포 실행 및 성공 확인
- [ ] 서버 URL 확인 및 저장

### 클라이언트 배포
- [ ] Vercel 계정 생성
- [ ] `vercel.json` 파일 생성
- [ ] GitHub 저장소 연결
- [ ] Root Directory를 `client`로 설정
- [ ] `VITE_API_BASE_URL` 환경 변수 설정
- [ ] 배포 실행 및 성공 확인
- [ ] 클라이언트 URL 확인

### 배포 후
- [ ] 서버 동작 확인
- [ ] 클라이언트 동작 확인
- [ ] API 연결 확인
- [ ] 주요 기능 테스트
- [ ] CORS 설정 확인

---

## 🔄 업데이트 배포

### 서버 업데이트
1. 코드 수정 및 커밋
2. GitHub에 푸시
3. Cloudtype에서 자동 재배포 또는 수동 재배포

### 클라이언트 업데이트
1. 코드 수정 및 커밋
2. GitHub에 푸시
3. Vercel에서 자동 재배포

---

## 📞 추가 도움말

- **Cloudtype 문서**: https://docs.cloudtype.io
- **Vercel 문서**: https://vercel.com/docs
- **MongoDB Atlas**: https://www.mongodb.com/cloud/atlas
- **포트원 문서**: https://developers.portone.io

