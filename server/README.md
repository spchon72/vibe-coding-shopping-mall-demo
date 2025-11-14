# Shopping Mall Server

Node.js, Express, MongoDB를 사용한 쇼핑몰 서버 프로젝트입니다.

## 시작하기

### 1. 의존성 설치

```bash
npm install
```

### 2. 환경 변수 설정

`.env.example` 파일을 참고하여 `.env` 파일을 생성하고 필요한 환경 변수를 설정하세요.

```bash
PORT=3000
MONGODB_URI=mongodb://localhost:27017/shopping-mall
NODE_ENV=development
```

### 3. MongoDB 실행

로컬 MongoDB를 사용하는 경우:
- MongoDB가 설치되어 있고 실행 중이어야 합니다.
- 기본 포트: `27017`

또는 MongoDB Atlas를 사용할 수 있습니다.

### 4. 서버 실행

개발 모드 (nodemon 사용):
```bash
npm run dev
```

프로덕션 모드:
```bash
npm start
```

서버가 `http://localhost:3000`에서 실행됩니다.

## 프로젝트 구조

```
server/
├── index.js            # 메인 서버 파일
├── config/
│   └── database.js     # MongoDB 연결 설정
├── routes/
│   └── index.js        # API 라우트
├── models/             # MongoDB 모델 (추가 예정)
├── controllers/        # 컨트롤러 (추가 예정)
├── middleware/         # 커스텀 미들웨어 (추가 예정)
├── .env                # 환경 변수 (gitignore됨)
├── .env.example        # 환경 변수 예시
├── .gitignore
└── package.json
```

## 사용된 기술

- **Node.js**: JavaScript 런타임
- **Express**: 웹 프레임워크
- **MongoDB**: NoSQL 데이터베이스
- **Mongoose**: MongoDB ODM
- **dotenv**: 환경 변수 관리
- **cors**: Cross-Origin Resource Sharing
- **morgan**: HTTP 요청 로거
- **nodemon**: 개발용 자동 재시작 도구

## API 엔드포인트

- `GET /` - 서버 상태 확인
- `GET /api` - API 상태 확인

## 다음 단계

1. MongoDB 모델 생성 (`models/`)
2. 컨트롤러 생성 (`controllers/`)
3. API 라우트 확장 (`routes/`)
4. 인증/인가 미들웨어 추가
5. 에러 핸들링 개선

