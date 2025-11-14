# CORS 에러 해결 가이드

## 🔴 발생한 에러

서버 로그에서 "Error: Not allowed by CORS" 에러가 발생했습니다.

## ✅ 해결 방법

### 1. 코드 수정 완료

서버 코드를 수정하여 Vercel 도메인을 자동으로 허용하도록 했습니다:
- `.vercel.app` 도메인 패턴 허용
- 더 유연한 CORS 매칭 로직

### 2. Cloudtype 환경 변수 설정

Cloudtype 대시보드에서 `CLIENT_URL` 환경 변수를 설정해야 합니다:

1. **Cloudtype 대시보드 접속**
2. **프로젝트 선택**: `shopping-mall-server`
3. **환경 변수 메뉴**로 이동
4. **`CLIENT_URL` 추가 또는 수정**:
   ```
   CLIENT_URL=https://your-client-name.vercel.app
   ```
   - `your-client-name.vercel.app`을 실제 클라이언트 URL로 변경
   - 예: `https://shopping-mall-client.vercel.app`

### 3. 서버 재배포

1. 코드 변경사항을 GitHub에 푸시:
   ```bash
   git add .
   git commit -m "Fix CORS configuration and MongoDB warnings"
   git push
   ```

2. Cloudtype에서 자동 재배포되거나 수동으로 재배포

### 4. 확인

재배포 후:
- [ ] 서버 로그에서 CORS 에러가 사라졌는지 확인
- [ ] 클라이언트에서 API 요청이 성공하는지 확인
- [ ] 개발자 도구 Console에서 CORS 에러가 없는지 확인

---

## 🔧 추가 수정 사항

### MongoDB 경고 제거
- `useNewUrlParser`와 `useUnifiedTopology` 옵션 제거 (MongoDB Driver 4.0.0 이후 불필요)

### User 모델 인덱스 중복 경고
- `email` 필드의 `unique: true`와 `schema.index()` 중복 제거

---

## 📝 참고사항

### CORS 설정 로직

수정된 CORS 설정은 다음을 허용합니다:
1. 개발 환경: 모든 origin 허용
2. 프로덕션 환경:
   - `CLIENT_URL` 환경 변수에 설정된 URL
   - `.vercel.app` 도메인 패턴 (모든 Vercel 배포)
   - origin이 없는 요청 (Postman, curl 등)

### 디버깅

CORS가 차단되면 서버 로그에 다음 정보가 출력됩니다:
```
CORS blocked: {
  origin: 'https://...',
  allowedOrigins: [...],
  clientUrl: '...'
}
```

이 로그를 확인하여 어떤 origin이 차단되었는지 확인할 수 있습니다.

