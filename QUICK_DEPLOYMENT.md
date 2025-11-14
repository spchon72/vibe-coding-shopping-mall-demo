# 빠른 배포 가이드

## 📋 배포 순서 요약

0. **GitHub에 코드 올리기** (필수!) → 저장소 확인
1. **서버 배포 (Cloudtype)** → 서버 URL 확인
2. **클라이언트 배포 (Vercel)** → 클라이언트 URL 확인
3. **서버 CORS 업데이트** → `CLIENT_URL` 환경 변수 업데이트

---

## 🔴 0. GitHub에 코드 올리기 (먼저!)

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/spchon72/vibe-coding-shopping-mall-demo.git
git branch -M main
git push -u origin main
```

자세한 가이드: [GITHUB_SETUP.md](./GITHUB_SETUP.md)

---

## 🚀 1. 서버 배포 (Cloudtype)

### 필수 환경 변수
```
MONGODB_ATLAS_URL=mongodb+srv://...
PORT=3000
NODE_ENV=production
JWT_SECRET=your-secret-key
JWT_EXPIRE=7d
CLIENT_URL=https://your-client.vercel.app (나중에 업데이트)
```

### 배포 단계
1. Cloudtype에 GitHub 저장소 연결
2. 루트 디렉토리: `/server`
3. 환경 변수 모두 설정
4. 배포 실행
5. **서버 URL 복사**: `https://your-server.cloudtype.app`

---

## 🌐 2. 클라이언트 배포 (Vercel)

### 필수 환경 변수
```
VITE_API_BASE_URL=https://your-server.cloudtype.app/api
```

### 배포 단계
1. Vercel에 GitHub 저장소 연결
2. Root Directory: `client`
3. Framework: Vite
4. 환경 변수 설정 (`VITE_API_BASE_URL`)
5. 배포 실행
6. **클라이언트 URL 복사**: `https://your-client.vercel.app`

---

## 🔧 3. 서버 CORS 업데이트

1. Cloudtype 대시보드 → 환경 변수
2. `CLIENT_URL` 값을 클라이언트 URL로 업데이트
3. 서버 재시작 또는 재배포

---

## ✅ 확인사항

- [ ] 서버 URL 정상 작동: `https://your-server.cloudtype.app/api`
- [ ] 클라이언트 URL 정상 작동: `https://your-client.vercel.app`
- [ ] 클라이언트에서 API 호출 성공
- [ ] CORS 에러 없음
- [ ] 로그인/회원가입 정상 작동

---

## 📝 생성된 파일

- `server/cloudtype.yml` - Cloudtype 배포 설정
- `client/vercel.json` - Vercel 배포 설정
- `server/.env.example` - 서버 환경 변수 예시
- `client/.env.example` - 클라이언트 환경 변수 예시

