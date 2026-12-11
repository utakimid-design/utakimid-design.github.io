# UTA — 포트폴리오 · 커미션 안내 사이트 + 관리자 CMS

빌드 도구 없이 동작하는 정적 사이트입니다(HTML · CSS · 바닐라 JS 모듈).
GitHub Pages, Netlify, Vercel 같은 정적 호스팅에 그대로 올릴 수 있습니다.
콘텐츠는 **Supabase(DB + Storage)** 에서 읽고 씁니다. 그래서 관리자 페이지에서 저장한 내용은 **다시 배포하지 않아도**, 배포 사이트를 새로고침하면 바로 반영됩니다.

## 폴더 구조

```
site/
├─ index.html              배포용 사이트 (해시 라우팅 SPA)
├─ admin.html              관리자 CMS (PIN 로그인 → 대시보드)
├─ serve.mjs               로컬 미리보기 서버 (node serve.mjs)
├─ supabase/schema.sql     DB 테이블 · RLS · Storage 버킷 설정
└─ assets/
   ├─ css/tokens.css       Figma Variables 1:1 매핑 (색상 · Layout_Tokens · 텍스트 스타일, Desktop/Mobile)
   ├─ css/site.css         배포 사이트 컴포넌트
   ├─ css/admin.css        관리자 컴포넌트
   ├─ js/config.js         ★ Supabase 연결값 · PIN 설정
   ├─ js/store.js          데이터 계층 (Supabase ↔ 로컬 자동 전환, 인증, 이미지 업로드)
   ├─ js/default-data.js   초기 콘텐츠 (작품 · 카테고리 · 가격표 · 안내문 · 연락처)
   ├─ js/util.js           모달 · 토스트 · 아이콘 · 이미지 리사이즈
   ├─ js/site.js           배포 사이트 (GNB · 히어로 · 갤러리 · 서브페이지 · 안내/가격표 · 문의)
   ├─ js/admin.js          관리자 (히어로 · 포트폴리오 · 가격 설정 · 가격표 · 안내 · 마이페이지)
   └─ img/works/*.jpg      기본 작품 이미지
```

## 1. 바로 실행하기 (로컬 테스트 모드)

`config.js` 의 Supabase 값이 비어 있으면 **로컬 모드**로 동작합니다. 이때 내용은 브라우저 localStorage에 저장됩니다.

```powershell
cd site
node serve.mjs
```

- 사이트: http://localhost:5173
- 관리자: http://localhost:5173/admin.html (또는 사이트 푸터의 `Admin`)
- 관리자 PIN 기본값: **0000** (4자리). 마이페이지 → 관리자 PIN에서 변경할 수 있습니다.

로컬 모드에서는 **같은 브라우저 안에서만** 사이트와 관리자가 연동됩니다. 실제 배포에는 아래 Supabase 모드를 사용하세요.

> ES 모듈을 쓰기 때문에 `index.html` 을 더블클릭(file://)으로 열면 동작하지 않습니다. 반드시 서버로 여세요.

## 2. 실시간 반영 설정 (Supabase)

1. https://supabase.com 에서 프로젝트를 만듭니다. 무료 플랜으로 충분합니다.
2. **SQL Editor** 에 `supabase/schema.sql` 을 붙여넣습니다. `YOUR_ADMIN_EMAIL@example.com` 4곳을 관리자 이메일로 바꾼 뒤 실행합니다.
3. **Authentication → Users → Add user** 로 관리자 계정을 만듭니다.
   - Email: 위에서 넣은 관리자 이메일
   - Password: **`uta-admin-pin-0000`** (= `PIN_PREFIX` + 기본 PIN `0000`)
   - Auto Confirm User 체크
4. **Authentication → Sign In / Providers → Allow new users to sign up** 을 끕니다. 관리자 외에는 가입하지 못하게 하기 위해서입니다.
5. **Project Settings → API** 의 값을 `assets/js/config.js` 에 입력합니다.
   ```js
   SUPABASE_URL: 'https://xxxx.supabase.co',
   SUPABASE_ANON_KEY: 'eyJ...',      // anon public key (공개용 키, 커밋해도 됨)
   ADMIN_EMAIL: '관리자 이메일',
   ```
6. 관리자 페이지에 PIN `0000` 으로 로그인합니다. 아무 항목이나 수정하고 **저장**을 누르면 DB에 첫 문서가 만들어집니다. 그 다음 **마이페이지에서 PIN을 꼭 바꾸세요.**

이후의 흐름은 다음과 같습니다.
- 관리자에서 저장하면 `site_content` 테이블이 갱신됩니다.
- 배포 사이트는 열릴 때마다 이 테이블을 새로 읽습니다.
- 그래서 **새로고침만 하면 즉시 반영**됩니다.

이미지는 Storage `media` 버킷에 올라가고, 공개 URL로 연결됩니다.

### 보안 구조
- 읽기는 누구나 할 수 있습니다(RLS `select using (true)`). 쓰기와 업로드는 **관리자 이메일로 로그인한 세션만** 할 수 있습니다(RLS).
- 4자리 PIN은 Supabase 비밀번호 최소 길이(6자)를 맞추기 위해 `PIN_PREFIX + PIN` 형태로 변환해 인증합니다.
- 4자리 PIN은 경우의 수가 1만 개라 추측에 약합니다. 이를 보완하는 장치는 다음과 같습니다.
  - Supabase Auth 자체의 로그인 횟수 제한
  - 화면에서 5회 실패하면 30초 동안 잠금
  - 관리자 이메일은 화면에 드러나지 않음
- 더 강하게 하려면 `config.js` 의 `PIN_PREFIX` 를 길고 무작위한 값으로 바꾸세요. 바꾼 경우 Supabase 계정 비밀번호도 `새 접두어 + PIN` 으로 다시 설정해야 합니다.
- 관리자 로그인 세션은 저장하지 않습니다(메모리 전용). 관리자 페이지에 들어갈 때마다, 새로고침할 때마다 항상 빈 PIN 화면부터 시작합니다.
- 로컬 모드의 PIN은 브라우저 안에서만 확인하는 테스트용입니다. 실제 보안은 Supabase 모드에서만 보장됩니다.

## 3. 배포 (GitHub Pages 예시)

`site/` 폴더의 내용을 저장소에 올리고, Settings → Pages 에서 브랜치를 지정하면 됩니다.
이후 작품이나 가격을 수정할 때는 **다시 배포할 필요가 없습니다.** 관리자 페이지에서 저장하면 끝입니다.

## 라우트

| 주소 | 화면 |
|---|---|
| `#/` | 메인 (히어로 배너 + Works 갤러리) |
| `#/works/{카테고리ID}` | 카테고리 서브페이지 (3단: 카테고리 · 가격/상세 · 작업물) |
| `#/info` | 안내 (기본 사양 · 진행 순서 · 주의사항) |
| `#/price` | 가격표 (아코디언) |
| `#/work/{작품ID}` | 작품 상세 딥링크 (메인 + 상세 팝업) |
| `#/contact` | 문의 팝업 딥링크 |
| `admin.html#hero` · `#works` · `#categories` · `#pricing` · `#info` · `#mypage` | 관리자 탭 |
