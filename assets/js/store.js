/**
 * 데이터 계층 — 배포 사이트와 관리자가 같은 문서(site_content.id = 'main')를 읽고 씁니다.
 *  - supabase 모드: Postgres(jsonb) + Storage. 저장 즉시 DB 반영 → 배포 사이트 새로고침 시 반영.
 *  - local 모드: localStorage. (같은 브라우저에서 사이트/관리자 연동 테스트용)
 */
import { CONFIG } from './config.js';
import { DEFAULT_CONTENT, withTypeDefaults } from './default-data.js';
import { clone, resizeImage, blobToDataURL } from './util.js';

const LS_CONTENT = 'uta-cms:content:v1';
const LS_PIN = 'uta-cms:pin-sha256';
const SS_FAIL = 'uta-cms:fail';

export const MODE = CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY ? 'supabase' : 'local';

let _sb;
let _localAuthed = false; // 로컬 모드 인증 상태(메모리 전용)
async function sb() {
  if (_sb) return _sb;
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
  // 세션을 저장하지 않음(메모리) — 관리자 페이지에 진입할 때마다 항상 빈 PIN 화면부터 시작
  _sb = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: true, detectSessionInUrl: false },
  });
  return _sb;
}

/** 누락된 키를 기본값으로 채워 구조를 보장 */
function normalize(data) {
  const d = clone(DEFAULT_CONTENT);
  if (!data || typeof data !== 'object') return d;
  const out = { ...d, ...data };
  out.profile = { ...d.profile, ...(data.profile || {}) };
  out.hero = { ...d.hero, ...(data.hero || {}), settings: { ...d.hero.settings, ...(data.hero?.settings || {}) } };
  out.info = { ...d.info, ...(data.info || {}) };
  for (const k of ['categories', 'works', 'pricing']) if (!Array.isArray(out[k])) out[k] = d[k];
  // '상업의뢰' → '상업' 등: 예전에 저장된 카테고리 이름에서도 '의뢰' 제거
  out.categories = out.categories.map((c) => withTypeDefaults({ ...c, name: String(c.name ?? '').replace(/(상업|개인|간단)\s*의뢰/g, '$1') }));
  out.priceTable = normalizePriceTable(data.priceTable, d.priceTable);
  out.works = out.works.map((w) => ({ client: '', images: [], ...w }));
  if (!out.hero.slides || typeof out.hero.slides !== 'object') out.hero.slides = {};
  if (typeof out.hero.enabled !== 'boolean') out.hero.enabled = true;
  if (out.profile.others == null) out.profile.others = [out.profile.discord && `Discord  ${out.profile.discord}`, out.profile.otherLinks].filter(Boolean).join('\n') || d.profile.others;
  return out;
}

/** 표 가격표(병합형): 열은 최소 2개(분류 + 1), 각 행의 cells 길이를 열 수 - 1 에 맞춤 */
function normalizePriceTable(t, def) {
  if (!t || typeof t !== 'object' || !Array.isArray(t.groups)) return def;
  const str = (v) => String(v ?? '');
  let columns = (Array.isArray(t.columns) ? t.columns : def.columns).map(str);
  if (columns.length < 2) columns = [...columns, ...def.columns].slice(0, Math.max(2, columns.length));
  const n = columns.length - 1;
  return {
    visible: t.visible !== false,
    noteTop: str(t.noteTop), noteBottom: str(t.noteBottom),
    columns,
    groups: t.groups.map((g, k) => ({
      id: g.id || `tg-${k}`, name: str(g.name),
      rows: (Array.isArray(g.rows) ? g.rows : []).map((r, j) => ({
        id: r.id || `tr-${k}-${j}`,
        cells: Array.from({ length: n }, (_, i) => str(r.cells?.[i])),
        sale: { on: !!r.sale?.on, original: str(r.sale?.original), badge: r.sale?.badge == null ? 'Sale' : str(r.sale.badge) },
      })),
    })),
    contacts: (Array.isArray(t.contacts) ? t.contacts : def.contacts).map((c) => [str(c?.[0]), str(c?.[1])]),
  };
}

/* ---------------- Content ---------------- */
export async function loadContent() {
  if (MODE === 'supabase') {
    const client = await sb();
    const { data, error } = await client.from('site_content').select('data, updated_at').eq('id', 'main').maybeSingle();
    if (error) throw error;
    return { content: normalize(data?.data), updatedAt: data?.updated_at || null, seeded: !data };
  }
  const raw = localStorage.getItem(LS_CONTENT);
  let parsed = null;
  try { parsed = raw ? JSON.parse(raw) : null; } catch { parsed = null; }
  return { content: normalize(parsed?.data), updatedAt: parsed?.updatedAt || null, seeded: !parsed };
}

export async function saveContent(content) {
  const updatedAt = new Date().toISOString();
  if (MODE === 'supabase') {
    const client = await sb();
    const { error } = await client.from('site_content').upsert({ id: 'main', data: content, updated_at: updatedAt });
    if (error) {
      if (/JWT|auth|permission|policy/i.test(error.message)) throw new Error('권한이 없습니다. 다시 로그인해주세요.');
      throw error;
    }
    return updatedAt;
  }
  try { localStorage.setItem(LS_CONTENT, JSON.stringify({ data: content, updatedAt })); }
  catch { throw new Error('브라우저 저장 공간이 부족합니다. 이미지 용량을 줄이거나 Supabase 모드를 사용하세요.'); }
  return updatedAt;
}

/* ---------------- Image ---------------- */
export async function uploadImage(file) {
  if (!/^image\//.test(file.type)) throw new Error('이미지 파일만 업로드할 수 있습니다.');
  if (MODE === 'supabase') {
    const blob = await resizeImage(file, 2400, 0.9);
    const ext = blob.type === 'image/png' ? 'png' : 'jpg';
    const path = `works/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const client = await sb();
    const { error } = await client.storage.from(CONFIG.STORAGE_BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: '31536000' });
    if (error) throw error;
    return client.storage.from(CONFIG.STORAGE_BUCKET).getPublicUrl(path).data.publicUrl;
  }
  // 로컬 모드: localStorage 용량(약 5MB)을 고려해 작게 변환
  const blob = await resizeImage(file, 1400, 0.78);
  return blobToDataURL(blob);
}

/* ---------------- Auth (PIN) ---------------- */
async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const pinToPassword = (pin) => CONFIG.PIN_PREFIX + pin;
export const isValidPin = (pin) => new RegExp(`^\\d{${CONFIG.PIN_LENGTH}}$`).test(String(pin));

/** 연속 실패 잠금: 5회 실패 시 30초 */
export function lockRemaining() {
  const f = JSON.parse(sessionStorage.getItem(SS_FAIL) || '{"n":0,"until":0}');
  return Math.max(0, Math.ceil((f.until - Date.now()) / 1000));
}
function recordFail() {
  const f = JSON.parse(sessionStorage.getItem(SS_FAIL) || '{"n":0,"until":0}');
  f.n += 1;
  if (f.n >= 5) { f.until = Date.now() + 30_000; f.n = 0; }
  sessionStorage.setItem(SS_FAIL, JSON.stringify(f));
}

export async function signIn(pin) {
  if (lockRemaining()) throw new Error(`잠시 후 다시 시도해주세요. (${lockRemaining()}초)`);
  if (!isValidPin(pin)) throw new Error(`PIN ${CONFIG.PIN_LENGTH}자리를 입력해주세요.`);
  if (MODE === 'supabase') {
    if (!CONFIG.ADMIN_EMAIL) throw new Error('config.js의 ADMIN_EMAIL이 비어 있습니다.');
    const client = await sb();
    const { error } = await client.auth.signInWithPassword({ email: CONFIG.ADMIN_EMAIL, password: pinToPassword(pin) });
    if (error) { recordFail(); throw new Error('PIN이 올바르지 않습니다.'); }
  } else {
    const saved = localStorage.getItem(LS_PIN) || (await sha256(CONFIG.DEFAULT_PIN));
    if ((await sha256(pin)) !== saved) { recordFail(); throw new Error('PIN이 올바르지 않습니다.'); }
    _localAuthed = true;
  }
  sessionStorage.removeItem(SS_FAIL);
}

export async function isSignedIn() {
  if (MODE === 'supabase') {
    const client = await sb();
    const { data } = await client.auth.getSession();
    return !!data.session;
  }
  return _localAuthed;
}

export async function signOut() {
  if (MODE === 'supabase') { const client = await sb(); await client.auth.signOut(); }
  _localAuthed = false;
}

/** 관리자 PIN 변경 — 현재 PIN 재확인 후 변경 */
export async function changePin(currentPin, newPin) {
  if (!isValidPin(newPin)) throw new Error(`새 PIN은 숫자 ${CONFIG.PIN_LENGTH}자리여야 합니다.`);
  if (currentPin === newPin) throw new Error('현재 PIN과 다른 번호를 입력해주세요.');
  if (MODE === 'supabase') {
    const client = await sb();
    const { error: e1 } = await client.auth.signInWithPassword({ email: CONFIG.ADMIN_EMAIL, password: pinToPassword(currentPin) });
    if (e1) throw new Error('현재 PIN이 올바르지 않습니다.');
    const { error } = await client.auth.updateUser({ password: pinToPassword(newPin) });
    if (error) throw new Error('PIN 변경에 실패했습니다: ' + error.message);
    return;
  }
  const saved = localStorage.getItem(LS_PIN) || (await sha256(CONFIG.DEFAULT_PIN));
  if ((await sha256(currentPin)) !== saved) throw new Error('현재 PIN이 올바르지 않습니다.');
  localStorage.setItem(LS_PIN, await sha256(newPin));
}

/** 기본 PIN(0000) 사용 중인지 — 마이페이지 경고 표시용 (로컬 모드만 판별 가능) */
export async function isDefaultPin() {
  if (MODE === 'supabase') return null;
  const saved = localStorage.getItem(LS_PIN);
  return !saved || saved === (await sha256(CONFIG.DEFAULT_PIN));
}
