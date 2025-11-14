# GitHub 저장소 설정 가이드

## 📋 배포 전 필수 단계

**중요**: Cloudtype과 Vercel은 GitHub 저장소 연결이 필요하므로, 배포 전에 반드시 GitHub에 코드를 먼저 올려야 합니다.

---

## 🚀 GitHub에 코드 올리기

### 1단계: Git 초기화 (아직 안 했다면)

프로젝트 루트 디렉토리에서 실행:

```bash
git init
```

### 2단계: .gitignore 확인

프로젝트 루트에 `.gitignore` 파일이 있는지 확인하세요. 
이미 생성되어 있습니다. 다음 항목들이 제외됩니다:
- `node_modules/`
- `.env` 파일들
- `dist/`, `build/` 빌드 출력물
- 로그 파일들

### 3단계: 파일 추가 및 커밋

```bash
# 모든 파일 추가
git add .

# 첫 커밋
git commit -m "Initial commit: Shopping Mall Demo project"
```

### 4단계: GitHub 원격 저장소 연결

```bash
# 원격 저장소 추가
git remote add origin https://github.com/spchon72/vibe-coding-shopping-mall-demo.git

# 원격 저장소 확인
git remote -v
```

### 5단계: GitHub에 푸시

```bash
# main 브랜치로 푸시
git branch -M main
git push -u origin main
```

**참고**: GitHub 인증이 필요할 수 있습니다. 
- Personal Access Token 사용 (권장)
- 또는 GitHub CLI 사용

---

## ✅ GitHub 푸시 확인

1. GitHub 저장소 페이지 접속: https://github.com/spchon72/vibe-coding-shopping-mall-demo
2. 모든 파일이 올라갔는지 확인
3. `client/`, `server/` 폴더가 보이는지 확인

---

## 🔐 GitHub 인증 설정

### Personal Access Token 사용 (권장)

1. GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic)
2. "Generate new token" 클릭
3. 권한 선택:
   - `repo` (전체 저장소 접근)
4. 토큰 생성 후 복사
5. Git 푸시 시 비밀번호 대신 토큰 사용

### GitHub CLI 사용

```bash
# GitHub CLI 설치 후
gh auth login
git push -u origin main
```

---

## 📝 커밋 메시지 가이드

좋은 커밋 메시지 예시:
```
Initial commit: Shopping Mall Demo project

- React + Vite 클라이언트 구현
- Node.js + Express 서버 구현
- MongoDB 연동
- JWT 인증 구현
- PortOne 결제 연동
- 배포 설정 파일 추가
```

---

## ⚠️ 주의사항

### 절대 GitHub에 올리면 안 되는 것들

- `.env` 파일 (환경 변수 포함)
- `node_modules/` 폴더
- 개인 API 키나 비밀번호
- 로컬 설정 파일

이미 `.gitignore`에 포함되어 있지만, 다시 한 번 확인하세요.

### 환경 변수는 어디에?

환경 변수는 배포 플랫폼(Cloudtype, Vercel)에서 직접 설정합니다.
GitHub에는 올리지 않습니다.

---

## 🔄 이후 업데이트

코드를 수정한 후:

```bash
# 변경사항 확인
git status

# 변경사항 추가
git add .

# 커밋
git commit -m "설명: 변경 내용"

# 푸시
git push
```

---

## 📚 다음 단계

GitHub에 코드를 올린 후:
1. [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) 참고
2. 서버 배포 (Cloudtype)
3. 클라이언트 배포 (Vercel)

---

## 🐛 문제 해결

### "remote origin already exists" 에러
```bash
# 기존 원격 저장소 제거 후 다시 추가
git remote remove origin
git remote add origin https://github.com/spchon72/vibe-coding-shopping-mall-demo.git
```

### 인증 실패
- Personal Access Token 사용 확인
- GitHub CLI로 재인증

### 푸시 권한 없음
- GitHub 저장소 소유자 확인
- Collaborator 권한 확인

