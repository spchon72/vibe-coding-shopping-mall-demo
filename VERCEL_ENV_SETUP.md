# Vercel 환경 변수 설정 가이드

## 🔴 현재 발생한 에러

1. **Cloudinary 설정 누락**: "Cloudinary 설정이 누락되었습니다. 환경변수를 확인하세요."
2. **API 404 에러**: API 요청이 404를 반환

---

## ✅ 해결 방법

### 1. Vercel 환경 변수 설정

Vercel 대시보드에서 다음 환경 변수들을 추가해야 합니다:

#### 필수 환경 변수

```
VITE_API_BASE_URL=https://port-0-shopping-mall-server-mhytakil071af92f.sel3.cloudtype.app/api
```

#### Cloudinary 환경 변수 (상품 이미지 업로드용)

```
VITE_CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
VITE_CLOUDINARY_UPLOAD_PRESET=your-upload-preset
VITE_CLOUDINARY_API_KEY=your-api-key
```

---

## 📝 Vercel 환경 변수 설정 단계

### 1단계: Vercel 대시보드 접속
1. https://vercel.com 접속
2. 프로젝트 선택: `shopping-mall-client` (또는 프로젝트 이름)

### 2단계: 환경 변수 메뉴로 이동
1. Settings 클릭
2. Environment Variables 메뉴 선택

### 3단계: 환경 변수 추가

#### API URL 설정 (이미 설정했어도 다시 확인)
- **Key**: `VITE_API_BASE_URL`
- **Value**: `https://port-0-shopping-mall-server-mhytakil071af92f.sel3.cloudtype.app/api`
- **Environment**: Production, Preview, Development 모두 선택

#### Cloudinary 설정 추가

**1. VITE_CLOUDINARY_CLOUD_NAME**
- **Key**: `VITE_CLOUDINARY_CLOUD_NAME`
- **Value**: Cloudinary 대시보드에서 확인 (예: `dg3x1mn4z`)
- **Environment**: Production, Preview, Development 모두 선택

**2. VITE_CLOUDINARY_UPLOAD_PRESET**
- **Key**: `VITE_CLOUDINARY_UPLOAD_PRESET`
- **Value**: Cloudinary에서 생성한 Upload Preset 이름
- **Environment**: Production, Preview, Development 모두 선택

**3. VITE_CLOUDINARY_API_KEY**
- **Key**: `VITE_CLOUDINARY_API_KEY`
- **Value**: Cloudinary API Key (선택사항, 일부 설정에서 필요)
- **Environment**: Production, Preview, Development 모두 선택

### 4단계: 재배포
1. 환경 변수 저장 후
2. Deployments 탭으로 이동
3. 최신 배포의 "..." 메뉴 클릭
4. "Redeploy" 선택
5. 또는 자동으로 재배포될 수 있음

---

## 🔍 Cloudinary 설정 확인 방법

### Cloudinary 계정이 없는 경우
1. https://cloudinary.com 접속
2. 무료 계정 생성
3. Dashboard에서 다음 정보 확인:
   - **Cloud Name**: 대시보드 상단에 표시됨
   - **API Key**: Account Details에서 확인
   - **Upload Preset**: Settings → Upload → Upload presets에서 생성

### Upload Preset 생성 방법
1. Cloudinary Dashboard → Settings → Upload
2. "Upload presets" 섹션으로 이동
3. "Add upload preset" 클릭
4. 설정:
   - **Preset name**: 원하는 이름 (예: `shopping-mall-products`)
   - **Signing mode**: "Unsigned" 선택 (간단한 설정)
   - **Folder**: `products` (선택사항)
5. "Save" 클릭

---

## ✅ 확인 사항

### 환경 변수 확인
- [ ] `VITE_API_BASE_URL` 설정됨
- [ ] `VITE_CLOUDINARY_CLOUD_NAME` 설정됨
- [ ] `VITE_CLOUDINARY_UPLOAD_PRESET` 설정됨
- [ ] `VITE_CLOUDINARY_API_KEY` 설정됨 (필요한 경우)

### 재배포 확인
- [ ] Vercel에서 재배포 완료
- [ ] 배포 로그에 에러 없음

### 기능 테스트
- [ ] 클라이언트 페이지 정상 로드
- [ ] API 요청 성공 (개발자 도구 Network 탭 확인)
- [ ] 상품 추가 페이지에서 Cloudinary 에러 없음
- [ ] 이미지 업로드 버튼 클릭 시 Cloudinary 위젯 열림

---

## 🐛 문제 해결

### 여전히 Cloudinary 에러가 나는 경우
1. 환경 변수가 올바르게 설정되었는지 확인
2. 재배포가 완료되었는지 확인
3. 브라우저 캐시 클리어 후 다시 시도
4. 개발자 도구 Console에서 환경 변수 값 확인:
   ```javascript
   console.log(import.meta.env.VITE_CLOUDINARY_CLOUD_NAME);
   ```

### API 404 에러가 계속 나는 경우
1. `VITE_API_BASE_URL`이 올바른지 확인 (끝에 `/api` 포함)
2. 서버가 정상 작동하는지 확인:
   - `https://port-0-shopping-mall-server-mhytakil071af92f.sel3.cloudtype.app/api` 접속
3. CORS 설정 확인 (서버의 `CLIENT_URL` 환경 변수)

---

## 📝 참고사항

- 환경 변수는 재배포 후에만 적용됩니다
- Vite 환경 변수는 `VITE_` 접두사가 필요합니다
- 프로덕션, 프리뷰, 개발 환경 모두에 설정하는 것을 권장합니다

