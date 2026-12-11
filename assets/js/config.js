/**
 * 사이트 설정
 * ------------------------------------------------------------------
 * ① Supabase 모드(실서비스): SUPABASE_URL / SUPABASE_ANON_KEY / ADMIN_EMAIL 입력
 *    → 관리자에서 저장한 내용이 DB에 기록되고, 배포 사이트를 새로고침하면 즉시 반영됩니다.
 *    → anon key는 공개용 키입니다(쓰기 권한은 RLS 정책으로 관리자 계정에만 허용).
 *    → 관리자 PIN(4자리)은 Supabase Auth 비밀번호로 변환되어 검증됩니다:
 *         실제 비밀번호 = PIN_PREFIX + PIN   (기본 PIN 0000 → 'uta-admin-pin-0000')
 *       Supabase 대시보드에서 관리자 계정을 만들 때 이 비밀번호로 생성하세요.
 * ② 로컬 모드(값을 비워두면 자동): 브라우저 localStorage에 저장되는 테스트 모드.
 *    같은 브라우저에서만 반영됩니다. 실제 배포 전 반드시 ①로 전환하세요.
 */
export const CONFIG = {
  SUPABASE_URL: '',        // 예: 'https://abcdefgh.supabase.co'
  SUPABASE_ANON_KEY: '',   // 예: 'eyJhbGciOi...'
  ADMIN_EMAIL: '',         // Supabase Auth 관리자 계정 이메일 (로그인 화면에는 PIN만 입력)
  STORAGE_BUCKET: 'media', // 이미지 업로드 버킷

  PIN_LENGTH: 4,
  DEFAULT_PIN: '0000',             // 최초 PIN. 마이페이지에서 변경
  PIN_PREFIX: 'uta-admin-pin-',    // Supabase 비밀번호 최소 길이(6자)를 맞추기 위한 접두어
};
