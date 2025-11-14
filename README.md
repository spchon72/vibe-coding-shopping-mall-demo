# Shopping Mall Demo

React + Node.js + MongoDB를 사용한 쇼핑몰 데모 프로젝트입니다.

## 프로젝트 구조

```
shopping-mall-demo/
├── client/          # React + Vite 프론트엔드
├── server/          # Node.js + Express 백엔드
├── DEPLOYMENT_GUIDE.md  # 배포 가이드
└── README.md        # 이 파일
```

## 기술 스택

### Frontend
- React 18
- Vite
- React Router DOM
- Axios

### Backend
- Node.js
- Express
- MongoDB (Mongoose)
- JWT 인증
- PortOne 결제 연동

## 시작하기

### 개발 환경 설정

1. **저장소 클론**
   ```bash
   git clone https://github.com/spchon72/vibe-coding-shopping-mall-demo.git
   cd vibe-coding-shopping-mall-demo
   ```

2. **클라이언트 설정**
   ```bash
   cd client
   npm install
   npm run dev
   ```

3. **서버 설정**
   ```bash
   cd server
   npm install
   # .env 파일 생성 및 환경 변수 설정
   npm run dev
   ```

### 환경 변수

서버 `.env` 파일 예시:
```bash
PORT=3000
NODE_ENV=development
MONGODB_ATLAS_URL=mongodb+srv://...
JWT_SECRET=your-secret-key
JWT_EXPIRE=7d
IMP_KEY=your-portone-key
IMP_SECRET=your-portone-secret
```

클라이언트 `.env` 파일 예시:
```bash
VITE_API_BASE_URL=http://localhost:3000/api
```

## 배포

이 프로젝트는 다음 플랫폼에 배포됩니다:
- **Client**: Vercel
- **Server**: Cloudtype

자세한 배포 가이드는 [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)를 참고하세요.

## 주요 기능

- 사용자 인증 (회원가입, 로그인)
- 상품 조회 및 검색
- 장바구니 관리
- 주문 및 결제 (PortOne)
- 관리자 대시보드
- 고객 관리
- 주문 관리

## 라이선스

ISC

