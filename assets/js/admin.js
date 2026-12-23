/**
 * 관리자 CMS — Figma "02_Admin_CMS_Web_&_Mobile" 기준
 *  - 진입 시 항상 빈 PIN 입력 화면(A-01 / A-06) → PIN 검증 후 대시보드
 *  - 편집은 draft에 반영 → 헤더 [전체 변경사항 저장 및 즉시 반영]으로 DB 기록
 *    (작업물 편집 팝업 A-09의 [수정 완료] · [삭제]는 즉시 기록)
 *  - 저장 후 배포 사이트를 새로고침하면 즉시 반영
 */
import { CONFIG } from './config.js';
import { DEFAULT_CONTENT, THUMB_MAX } from './default-data.js';
import { MODE, loadContent, saveContent, uploadImage, signIn, signOut, isSignedIn, changePin, isDefaultPin, isValidPin, lockRemaining } from './store.js';
import { $, $$, esc, clone, uid, safeUrl, ICON, toast, openModal, confirmDialog } from './util.js';

const TABS = [
  { id: 'mypage', label: '마이페이지', short: '마이페이지', icon: 'user', desc: '프로필·연락처와 관리자 PIN을 수정합니다.' },
  { id: 'hero', label: '히어로 배너 관리', short: '히어로 배너', icon: 'layout', desc: '메인 배너에 노출할 최근 작업물 3~5개를 선택하고 순서를 정합니다.' },
  { id: 'works', label: '포트폴리오 관리', short: '포트폴리오', icon: 'grid', desc: '카테고리를 선택해 작업물을 등록·정렬·수정합니다. 메인에는 최대 9개까지 노출됩니다.' },
  { id: 'pricing', label: '가격 설정', short: '가격 설정', icon: 'tag', desc: '카테고리별 기본가, 가격표 페이지 항목, 표 가격표(공개 여부 · 행/열)를 수정합니다.' },
  { id: 'notice', label: '안내문 · 주의사항', short: '안내문', icon: 'doc', desc: '안내 페이지의 주의사항을 수정합니다. 각 ▸ 제목은 배포 사이트에서 아코디언 항목이 됩니다.' },
  { id: 'spec', label: '기본 작업 사양 · 진행 순서', short: '작업 사양·순서', icon: 'list', desc: '안내 페이지의 기본 작업 사양 표와 진행 순서를 수정합니다.' },
];
const HERO_MAX = 5, HERO_MIN = 3;
const A = { saved: null, draft: null, dirty: false, updatedAt: null, tab: 'mypage', worksCat: null, priceTab: null, openAcc: null, saving: false };
const root = $('#admin');

const IC = {
  layout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16"/><path d="M3 10h18"/></svg>',
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="4" width="7" height="7"/><rect x="13" y="4" width="7" height="7"/><rect x="4" y="13" width="7" height="7"/><rect x="13" y="13" width="7" height="7"/></svg>',
  tag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.2"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>',
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h7"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h1M4 12h1M4 18h1"/></svg>',
  external: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/></svg>',
  grip: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="6" r="1.5"/><circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="9" cy="18" r="1.5"/><circle cx="15" cy="18" r="1.5"/></svg>',
  image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16"/><circle cx="9" cy="10" r="2"/><path d="m21 17-5-5-9 8"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m5 12 5 5 9-10"/></svg>',
};

/* ---------------- path utils ---------------- */
const getPath = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
function setPath(o, p, v) {
  const ks = p.split('.'); const last = ks.pop();
  const t = ks.reduce((a, k) => (a[k] ??= {}), o); t[last] = v;
}
const cats = () => A.draft.categories;
const catName = (id) => cats().find((c) => c.id === id)?.name || '미분류';
const tabLabel = (name) => String(name).replace(/\s*-\s*/g, '-');
const thumb = (src, alt = '') => src ? `<img src="${esc(safeUrl(src))}" alt="${esc(alt)}" loading="lazy" onerror="this.style.visibility='hidden'">` : '';
const ensureSlides = (c) => { c.hero.slides ||= {}; c.hero.workIds.forEach((id) => { c.hero.slides[id] ||= { interval: 0, hidden: false }; }); };
const badge = (text, muted = false) => `<span class="tag ${muted ? 'tag--muted' : ''}">${esc(text)}</span>`;

/* =================================================================
   LOGIN (A-01 / A-06)
   ================================================================= */
function renderLogin(message = '') {
  document.title = '관리자 로그인 — UTA';
  const n = CONFIG.PIN_LENGTH;
  root.innerHTML = `<main class="login">
    <form class="login__card" id="login-form" novalidate autocomplete="off">
      <span class="login__lock">${ICON.lock}</span>
      <p class="login__brand">UTA ${badge('Admin CMS')}</p>
      <p class="login__desc">관리자 PIN ${n}자리를 입력하세요</p>
      <div class="pin" role="group" aria-label="PIN ${n}자리">
        ${Array.from({ length: n }, (_, k) => `<input class="pin__box" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="${n}" aria-label="PIN ${k + 1}번째 자리">`).join('')}
      </div>
      <p class="login__error" role="alert">${esc(message)}</p>
      <button class="btn btn--primary btn--block login__submit" type="submit" disabled>로그인</button>
      <a class="btn btn--ghost-dark login__back" href="index.html">← 배포 사이트로 돌아가기</a>
      ${MODE === 'local' ? `<p class="login__mode">로컬 테스트 모드 · 저장 내용은 이 브라우저에만 보관됩니다.</p>` : ''}
    </form>
  </main>`;

  const form = $('#login-form'), boxes = $$('.pin__box', form), submit = $('button[type="submit"]', form), err = $('.login__error', form), pinWrap = $('.pin', form);
  const value = () => boxes.map((b) => b.value).join('');
  const sync = () => {
    boxes.forEach((b) => b.classList.toggle('is-filled', !!b.value));
    submit.disabled = value().length !== n || !!lockRemaining();
  };
  const fill = (digits, from = 0) => {
    digits.split('').slice(0, n - from).forEach((d, k) => { boxes[from + k].value = d; });
    (boxes.find((b) => !b.value) || boxes[n - 1]).focus();
    sync();
  };
  boxes.forEach((b, k) => {
    b.addEventListener('input', () => {
      const digits = b.value.replace(/\D/g, '');
      b.value = '';
      if (digits) fill(digits, k); else sync();
      err.textContent = ''; pinWrap.classList.remove('is-error');
      if (value().length === n) submit.focus();
    });
    b.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !b.value && k > 0) { boxes[k - 1].value = ''; boxes[k - 1].focus(); sync(); e.preventDefault(); }
      else if (e.key === 'ArrowLeft' && k > 0) boxes[k - 1].focus();
      else if (e.key === 'ArrowRight' && k < n - 1) boxes[k + 1].focus();
      else if (e.key === 'Enter' && value().length === n) form.requestSubmit();
      else if (/^\d$/.test(e.key) && b.value && b.selectionStart === b.selectionEnd) {
        // 이미 채워진 칸에서 숫자를 더 누르면 다음 빈 칸으로 이어서 입력
        e.preventDefault();
        const nx = boxes.find((x, j) => j > k && !x.value);
        if (nx) { nx.value = e.key; (boxes.find((x) => !x.value) || boxes[n - 1]).focus(); sync(); if (value().length === n) submit.focus(); }
      }
    });
    b.addEventListener('paste', (e) => { e.preventDefault(); fill((e.clipboardData.getData('text') || '').replace(/\D/g, ''), k); });
    b.addEventListener('focus', () => b.select());
  });
  let lockTimer;
  const showLock = () => {
    clearInterval(lockTimer);
    if (!lockRemaining()) return;
    const tick = () => { const s = lockRemaining(); err.textContent = s ? `PIN 입력이 잠겼습니다. ${s}초 후 다시 시도해주세요.` : ''; sync(); if (!s) clearInterval(lockTimer); };
    tick(); lockTimer = setInterval(tick, 1000);
  };
  showLock();
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submit.disabled) return;
    submit.classList.add('is-loading'); submit.disabled = true;
    try {
      await signIn(value());
      clearInterval(lockTimer);
      await enterDashboard();
    } catch (ex) {
      submit.classList.remove('is-loading');
      boxes.forEach((b) => (b.value = ''));
      pinWrap.classList.remove('is-error'); void pinWrap.offsetWidth; pinWrap.classList.add('is-error');
      err.textContent = ex.message || '로그인에 실패했습니다.';
      sync(); boxes[0].focus(); showLock();
    }
  });
  requestAnimationFrame(() => boxes[0].focus());
}

/* =================================================================
   DASHBOARD SHELL (A-02 사이드바 + 헤더 / A-07 모바일)
   ================================================================= */
async function enterDashboard() {
  root.innerHTML = `<div class="login"><p class="t-small t-muted">콘텐츠를 불러오는 중…</p></div>`;
  try {
    const { content, updatedAt } = await loadContent();
    ensureSlides(content);
    A.saved = clone(content); A.draft = clone(content); A.updatedAt = updatedAt; A.dirty = false;
  } catch (ex) {
    console.error(ex);
    root.innerHTML = `<div class="login"><div class="login__card"><p class="t-h2" style="margin-bottom:8px">불러오기 실패</p>
      <p class="t-small t-muted" style="margin-bottom:20px">${esc(ex.message || '데이터를 불러오지 못했습니다.')}</p>
      <button class="btn btn--primary btn--block" id="retry">다시 시도</button></div></div>`;
    $('#retry').addEventListener('click', enterDashboard);
    return;
  }
  const h = location.hash.replace('#', '');
  if (TABS.some((t) => t.id === h)) A.tab = h;
  A.worksCat = cats()[0]?.id; A.priceTab = cats()[0]?.id || 'page';
  renderShell();
}

function renderShell() {
  document.title = '관리자 — UTA';
  root.innerHTML = `<div class="adm">
    <aside class="adm__side" aria-label="관리 메뉴">
      <p class="adm__logo">UTA ${badge('Admin CMS')}</p>
      <p class="adm__group">콘텐츠 관리</p>
      <nav class="adm__tabs" role="tablist">
        ${TABS.map((t) => `<button class="adm__tab" role="tab" data-act="tab" data-tab="${t.id}" aria-selected="${A.tab === t.id}">${IC[t.icon]}<span class="only-d">${t.label}</span><span class="only-m">${t.short}</span></button>`).join('')}
      </nav>
      <div class="adm__side-foot">
        <a class="adm__tab" href="index.html" target="_blank" rel="noopener" data-act="view-site">${IC.external}배포 사이트 미리보기</a>
        <button class="adm__tab" data-act="logout">${ICON.lock}로그아웃</button>
        <p class="adm__mode">${MODE === 'supabase' ? 'LIVE DB 연결됨' : 'LOCAL 테스트 모드'}</p>
      </div>
    </aside>
    <div class="adm__main">
      <header class="adm__head">
        <p class="adm__logo adm__logo--m">UTA ${badge('Admin CMS')}</p>
        <div class="adm__title"><h1 id="adm-title"></h1><p id="adm-desc"></p></div>
        <span class="sync" id="sync"><span class="sync__dot"></span><span class="sync__text"></span></span>
        <button class="btn btn--ghost-dark btn--h46 adm__revert" data-act="revert" hidden>변경 취소</button>
        <a class="btn btn--outline btn--h46 adm__preview" href="index.html" target="_blank" rel="noopener" data-act="view-site">배포 사이트 미리보기</a>
        <button class="btn btn--primary btn--h46 adm__save" data-act="save"><span class="only-d">전체 변경사항 저장 및 즉시 반영</span><span class="only-m">저장 및 즉시 반영</span></button>
        <button class="icon-btn adm__menu" data-act="menu" aria-label="메뉴" aria-expanded="false">${ICON.menu}</button>
        <div class="adm__menu-pop" id="adm-menu" hidden>
          <a href="index.html" target="_blank" rel="noopener" data-act="view-site">${IC.external}배포 사이트 미리보기</a>
          <button data-act="revert-m">변경 취소</button>
          <button data-act="logout">${ICON.lock}로그아웃</button>
          <p>${MODE === 'supabase' ? 'LIVE DB 연결됨' : 'LOCAL 테스트 모드'}</p>
        </div>
      </header>
      <section class="adm__canvas" id="panel" role="tabpanel"></section>
    </div>
  </div>`;
  renderPanel();
  updateSync();
}

function renderPanel(keepScroll = false) {
  const y = window.scrollY;
  const T = TABS.find((t) => t.id === A.tab);
  $$('.adm__tab[data-tab]').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === A.tab)));
  $('#adm-title').textContent = T.label;
  $('#adm-desc').textContent = T.desc;
  const P = { hero: panelHero, works: panelWorks, pricing: panelPricing, mypage: panelMypage, notice: panelNotice, spec: panelSpec }[A.tab];
  $('#panel').innerHTML = P();
  if (A.tab === 'mypage') afterPin();
  if (A.tab === 'notice') afterNotice();
  $$('#panel textarea.cell--grow').forEach(growCell);
  if (keepScroll) window.scrollTo({ top: y, behavior: 'instant' });
}

function markDirty() {
  A.dirty = JSON.stringify(A.draft) !== JSON.stringify(A.saved);
  updateSync();
}
function updateSync() {
  const s = $('#sync'); if (!s) return;
  s.classList.toggle('is-dirty', A.dirty);
  s.querySelector('.sync__text').textContent = A.dirty ? '저장되지 않은 변경사항' : '배포 사이트 반영됨';
  s.title = A.updatedAt ? `마지막 저장 ${new Date(A.updatedAt).toLocaleString('ko-KR')}` : '아직 저장 기록 없음 (기본 콘텐츠)';
  $('.adm__revert').hidden = !A.dirty;
  $('[data-act="revert-m"]').hidden = !A.dirty;
  $('.adm__save').disabled = A.saving;
}

/* ---------------- validation & save ---------------- */
function validate(d) {
  const errs = [];
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.profile.email || '')) errs.push('문의 수신 이메일 형식이 올바르지 않습니다. (마이페이지)');
  if (d.profile.kakaoUrl && !/^https:\/\//.test(d.profile.kakaoUrl)) errs.push('카카오톡 오픈채팅 URL은 https:// 로 시작해야 합니다. (마이페이지)');
  if (d.profile.xUrl && !/^https:\/\//.test(d.profile.xUrl)) errs.push('X(트위터) 계정 링크는 https:// 로 시작해야 합니다. (마이페이지)');
  if (d.hero.workIds.length > HERO_MAX) errs.push(`히어로 배너는 최대 ${HERO_MAX}개입니다.`);
  if (d.works.some((w) => !w.title?.trim())) errs.push('제목이 비어 있는 작업물이 있습니다. (포트폴리오)');
  if (d.categories.some((c) => !c.name?.trim())) errs.push('이름이 비어 있는 카테고리가 있습니다. (가격 설정)');
  if (d.pricing.some((g) => g.items.some((it) => !it.name?.trim()))) errs.push('항목명이 비어 있는 가격표 항목이 있습니다. (가격 설정 → 가격표 페이지)');
  if (d.info.notices.some((n) => !n.title?.trim())) errs.push('제목이 비어 있는 안내문 항목이 있습니다. (안내문 · 주의사항)');
  const PTd = d.priceTable;
  if (PTd.groups.some((g) => !g.name?.trim())) errs.push('이름이 비어 있는 표 가격표 분류가 있습니다. (가격 설정 → 표 가격표)');
  if (PTd.columns.some((c) => !c.trim())) errs.push('이름이 비어 있는 열 머리글이 있습니다. (가격 설정 → 표 가격표)');
  if (PTd.groups.some((g) => g.rows.some((r) => r.sale.on && !r.sale.original.trim()))) errs.push('할인 표시를 켠 항목에 원가를 입력해주세요. (가격 설정 → 표 가격표)');
  return errs;
}
const savedToast = () => toast('배포 사이트에 즉시 반영되었습니다', 'success', 4500, { label: '배포 사이트 확인하기', href: 'index.html', newTab: true });

async function save({ silent = false } = {}) {
  if (A.saving) return false;
  const errs = validate(A.draft);
  if (errs.length) { toast(errs[0], 'error', 4200); return false; }
  A.saving = true; updateSync();
  const btn = $('.adm__save'); btn?.classList.add('is-loading');
  try {
    A.updatedAt = await saveContent(A.draft);
    A.saved = clone(A.draft);
    A.dirty = false;
    if (!silent) savedToast();
    return true;
  } catch (ex) {
    console.error(ex);
    toast(ex.message || '저장에 실패했습니다.', 'error', 4500);
    if (/권한|로그인/.test(ex.message || '')) toast('로그인 세션이 만료되었을 수 있습니다. 변경 내용을 메모해 두고 다시 로그인해주세요.', 'info', 5000);
    return false;
  } finally {
    A.saving = false; btn?.classList.remove('is-loading'); updateSync();
  }
}

/* =================================================================
   UI building blocks
   ================================================================= */
const fld = (label, path, { type = 'text', ph = '', max = 200, cls = '' } = {}) => `
  <label class="fld ${cls}"><span class="fld__label">${esc(label)}</span>
  <input class="fld__input" type="${type}" data-bind="${esc(path)}" value="${esc(getPath(A.draft, path) ?? '')}" placeholder="${esc(ph)}" maxlength="${max}"></label>`;
const fldArea = (label, path, { ph = '', rows = 4, max = 3000, cls = '' } = {}) => `
  <label class="fld ${cls}"><span class="fld__label">${esc(label)}</span>
  <textarea class="fld__input fld__area" rows="${rows}" data-bind="${esc(path)}" placeholder="${esc(ph)}" maxlength="${max}">${esc(getPath(A.draft, path) ?? '')}</textarea></label>`;
const toggle = (path, label, { invert = false } = {}) => {
  const v = !!getPath(A.draft, path);
  return `<button type="button" class="toggle" role="switch" data-bind="${esc(path)}" data-type="bool" ${invert ? 'data-invert' : ''} aria-checked="${invert ? !v : v}" aria-label="${esc(label)}"></button>`;
};
const card = (title, { desc = '', right = '', body = '', cls = '' } = {}) => `<div class="acard ${cls}">
  ${title ? `<div class="acard__head"><div class="acard__t"><h2>${title}</h2>${desc ? `<p>${esc(desc)}</p>` : ''}</div>${right}</div>` : ''}
  ${body}</div>`;
const catTabs = (active, act, { extra = '' } = {}) => `<div class="ctabs" role="tablist">
  ${cats().map((c) => `<button class="ctab" role="tab" data-act="${act}" data-id="${esc(c.id)}" aria-selected="${active === c.id}">${esc(tabLabel(c.name))}&nbsp;&nbsp;${A.draft.works.filter((w) => w.categoryId === c.id).length}</button>`).join('')}
  ${extra}</div>`;

/* ---- 슬라이드 상세 설정 컨트롤 (Figma 58:1548) ---- */
const S_PATH = 'hero.settings.';
const sval = (k) => A.draft.hero.settings[k];
const sToggle = (k, label, hint = '') => `<div class="set set--row"><span class="set__label">${esc(label)}${hint ? `<small>${esc(hint)}</small>` : ''}</span>${toggle(S_PATH + k, label)}</div>`;
const sSeg = (k, label, opts) => `<div class="set"><span class="set__label">${esc(label)}</span>
  <div class="seg" role="radiogroup" aria-label="${esc(label)}">${opts.map(([v, t]) => `<button type="button" class="seg__opt" role="radio" data-act="set" data-path="${S_PATH + k}" data-value="${esc(v)}" aria-checked="${String(sval(k)) === String(v)}">${esc(t)}</button>`).join('')}</div></div>`;
const sSelect = (k, label, opts) => `<div class="set"><span class="set__label">${esc(label)}</span>
  <select class="fld__input fld__select dd" data-bind="${S_PATH + k}" ${typeof opts[0][0] === 'number' ? 'data-type="num"' : ''} aria-label="${esc(label)}">${opts.map(([v, t]) => `<option value="${esc(v)}" ${String(sval(k)) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>`;
const sSlider = (k, label, { min, max, step, unit, scale = 1, hint = '', minL, maxL, presets = null }) => {
  const v = sval(k) / scale;
  const pct = ((v - min) / (max - min)) * 100;
  return `<div class="set"><span class="set__label">${esc(label)}</span>${hint ? `<span class="set__hint">${esc(hint)}</span>` : ''}
    <div class="slider">
      <div class="slider__top">
        <input class="slider__range" type="range" min="${min}" max="${max}" step="${step}" value="${v}" data-bind="${S_PATH + k}" data-type="num" data-scale="${scale}" style="--p:${pct}%" aria-label="${esc(label)}">
        <label class="slider__val"><input type="number" min="${min}" max="${max}" step="${step}" value="${v}" data-bind="${S_PATH + k}" data-type="num" data-scale="${scale}" aria-label="${esc(label)} 직접 입력"><span>${esc(unit)}</span></label>
      </div>
      <div class="slider__range-l"><span>${esc(minL)}</span><span>${esc(maxL)}</span></div>
    </div>
    ${presets ? `<div class="presets">${presets.map((p) => `<button type="button" class="preset" data-act="set" data-path="${S_PATH + k}" data-value="${p * scale}" data-num aria-pressed="${sval(k) === p * scale}">${p}${esc(unit)}</button>`).join('')}</div>` : ''}
  </div>`;
};

/* =================================================================
   PANELS
   ================================================================= */
/* ---------- A-02 히어로 배너 관리 ---------- */
const settingsSummary = (s) => [
  s.autoplay ? `자동 전환 ${s.interval}초` : '수동 전환',
  `${{ slide: '슬라이드', fade: '페이드', none: '효과 없음' }[s.effect]} ${(s.speed / 1000).toFixed(1).replace(/\.0$/, '')}초`,
  s.loop ? '무한 루프' : null,
  s.dots ? `${{ left: '좌하단', center: '중앙', right: '우하단' }[s.dotPosition]} ${{ dot: '원형', bar: '막대', number: '숫자' }[s.dotStyle]} 인디케이터` : '인디케이터 숨김',
].filter(Boolean).join(' · ');

function heroPreview(device) {
  const H = A.draft.hero, s = H.settings;
  const w = H.workIds.map((id) => A.draft.works.find((x) => x.id === id)).find((x) => x && !H.slides[x.id]?.hidden);
  const n = H.workIds.filter((id) => !H.slides[id]?.hidden).length;
  const ratio = device === 'd' ? `1440 / ${s.heightDesktop}` : ({ '16:9': '16 / 9', '4:3': '4 / 3' }[s.mobileRatio] || '16 / 9');
  const cap = !w ? '' : s.captionFormat === 'title' ? w.title : s.captionFormat === 'title-type-year' ? `${w.title} — ${catName(w.categoryId)} · ${w.year}` : `${catName(w.categoryId)} · ${w.year}`;
  const dots = !s.dots || n < 2 ? '' : s.dotStyle === 'number' ? `<span class="pv__num">1 / ${n}</span>`
    : `<span class="pv__dots">${Array.from({ length: n }, (_, k) => `<i class="${k === 0 ? 'on' : ''}"></i>`).join('')}</span>`;
  return `<div class="pv pv--${device} pv--dots-${s.dotPosition} pv--${s.dotStyle} pv--cap-${s.captionPosition === 'top-left' ? 'top' : 'bottom'}" style="aspect-ratio:${ratio};--shade:${Math.min(0.9, s.overlay / 100 * 2.5)}">
    ${w ? `<img src="${esc(safeUrl(w.image))}" alt="" style="object-fit:${device === 'm' ? 'contain' : s.fit};object-position:center ${s.focus}">` : '<span class="pv__empty">노출 중인 작업물이 없습니다</span>'}
    ${!H.enabled ? '<span class="pv__off">배너 비활성화됨</span>' : ''}
    ${w && s.caption ? `<span class="pv__cap">${esc(cap)}</span>` : ''}${w ? dots : ''}
    ${s.arrows && device === 'd' && n > 1 ? `<span class="pv__arrow pv__arrow--l">${ICON.left}</span><span class="pv__arrow pv__arrow--r">${ICON.right}</span>` : ''}
    ${s.timerBar && s.autoplay ? '<span class="pv__timer"></span>' : ''}
  </div>`;
}

function panelHero() {
  const H = A.draft.hero, s = H.settings;
  ensureSlides(A.draft);
  const selected = H.workIds.map((id) => A.draft.works.find((w) => w.id === id)).filter(Boolean);
  const acc = (id, title, count, body) => `<div class="sacc__item ${A.openAcc === id ? 'is-open' : ''}">
    <button class="sacc__head" data-act="acc" data-acc="${id}" aria-expanded="${A.openAcc === id}"><span class="sacc__title">${title}</span><span class="sacc__count">${count}개 항목</span>${ICON.chev}</button>
    ${A.openAcc === id ? `<div class="sacc__body">${body}</div>` : ''}</div>`;
  const ivOpts = [[0, `기본 (${s.interval}초)`], ...[2, 3, 4, 5, 6, 7, 10, 15].map((v) => [v, `${v}초 · 개별`])];
  return `
  ${card('미리보기', { right: `<span class="acard__meta" id="hero-sum">${esc(settingsSummary(s))}</span>`, body: `<div class="pvs" id="hero-pv">
    <div class="pvs__d"><span class="pvs__l">Desktop</span>${heroPreview('d')}</div>
    <div class="pvs__m"><span class="pvs__l">Mobile</span>${heroPreview('m')}</div></div>` })}
  <div class="cols">
    ${card(`노출 작업물 (${selected.length} / ${HERO_MAX})`, {
      desc: '드래그하여 순서 변경 · 슬라이드별 노출 시간을 따로 지정할 수 있습니다.',
      right: `<label class="inline-toggle"><span>배너 활성화</span>${toggle('hero.enabled', '배너 활성화')}</label>`,
      cls: 'acard--hero-list',
      body: `${selected.length < HERO_MIN ? `<p class="warn">최근 작업물 ${HERO_MIN}~${HERO_MAX}개를 권장합니다. (현재 ${selected.length}개)</p>` : ''}
      <div class="blist" data-sort="hero.workIds">${selected.map((w, k) => {
        const o = H.slides[w.id];
        return `<div class="bitem" data-sort-item data-idx="${k}">
          <button class="grip" data-sort-handle aria-label="${esc(w.title)} 순서 변경 (화살표 키로 이동)">${IC.grip}</button>
          <span class="bitem__no">${k + 1}</span>
          <span class="bitem__thumb">${thumb(w.image, w.title)}</span>
          <span class="bitem__info"><span class="bitem__title">${esc(w.title)}</span>${badge(tabLabel(catName(w.categoryId)), !!o.hidden)}</span>
          <select class="fld__input fld__select dd bitem__iv" data-bind="hero.slides.${esc(w.id)}.interval" data-type="num" aria-label="${esc(w.title)} 개별 노출 시간">${ivOpts.map(([v, t]) => `<option value="${v}" ${+o.interval === v ? 'selected' : ''}>${t}</option>`).join('')}</select>
          <span class="bitem__state ${o.hidden ? '' : 'is-on'}">${o.hidden ? '숨김' : '노출 중'}</span>
          ${toggle(`hero.slides.${w.id}.hidden`, `${w.title} 노출`, { invert: true })}
          <button class="icon-btn icon-btn--sm" data-act="hero-remove" data-id="${esc(w.id)}" aria-label="${esc(w.title)} 배너에서 제외">${ICON.trash}</button>
        </div>`;
      }).join('')}</div>
      <button class="addrow" data-act="hero-pick" ${selected.length >= HERO_MAX ? 'disabled' : ''}>${ICON.plus}포트폴리오에서 작업물 추가 (최대 ${HERO_MAX}개)</button>`,
    })}
    ${card('슬라이드 상세 설정', {
      right: `<button class="btn-mini" data-act="hero-reset">초기화</button>`,
      cls: 'acard--settings',
      body: `<div class="sacc">
        ${acc('play', '재생 · 전환', 10, `
          ${sToggle('autoplay', '자동 전환')}
          ${sSlider('interval', '전환 간격', { min: 1, max: 30, step: 0.5, unit: '초', hint: '0.5초 단위', minL: '1초', maxL: '30초', presets: [2, 3, 4, 5, 7, 10, 15, 30] })}
          ${sSeg('effect', '전환 효과', [['slide', '슬라이드'], ['fade', '페이드'], ['none', '없음']])}
          ${sSlider('speed', '전환 속도', { min: 0.1, max: 3, step: 0.1, unit: '초', scale: 1000, minL: '0.1초', maxL: '3초' })}
          ${sSelect('easing', '가속 곡선', [['ease-in-out', 'Ease in-out (기본)'], ['ease', 'Ease'], ['ease-out', 'Ease out'], ['linear', 'Linear']])}
          ${sToggle('loop', '무한 루프', '마지막 → 첫 슬라이드로 이어서 전환')}
          ${sSeg('direction', '재생 방향', [['forward', '정방향 →'], ['backward', '← 역방향']])}
          ${sSelect('startIndex', '시작 슬라이드', Array.from({ length: Math.max(1, selected.length) }, (_, k) => [k, `${k + 1}번 슬라이드`]))}
          ${sToggle('pauseOnHover', '마우스 오버 시 일시정지')}
          ${sSelect('resumeAfter', '조작 후 자동 재개', [[0, '즉시 재개'], [3, '3초 후 재개'], [5, '5초 후 재개'], [10, '10초 후 재개']])}`)}
        ${acc('ctrl', '조작', 4, `
          ${sToggle('drag', '드래그 / 스와이프')}
          ${sSeg('sensitivity', '스와이프 감도', [['low', '낮음'], ['mid', '보통'], ['high', '높음']])}
          ${sToggle('keyboard', '키보드 ← → 조작')}
          ${sToggle('arrows', '좌우 화살표 버튼')}`)}
        ${acc('ind', '인디케이터', 5, `
          ${sToggle('dots', '인디케이터 표시')}
          ${sSeg('dotStyle', '스타일', [['dot', '원형'], ['bar', '막대'], ['number', '숫자']])}
          ${sSeg('dotPosition', '위치', [['left', '좌하단'], ['center', '중앙'], ['right', '우하단']])}
          ${sSlider('dotSize', '크기', { min: 4, max: 16, step: 1, unit: 'px', minL: '4px', maxL: '16px' })}
          ${sToggle('timerBar', '진행 타이머 바')}`)}
        ${acc('layout', '레이아웃 · 이미지', 5, `
          ${sSlider('heightDesktop', '배너 높이 (Desktop)', { min: 320, max: 800, step: 10, unit: 'px', minL: '320px', maxL: '800px' })}
          ${sSeg('mobileRatio', '모바일 비율', [['original', '원본'], ['16:9', '16:9'], ['4:3', '4:3']])}
          ${sSeg('fit', '이미지 맞춤', [['cover', '채우기'], ['contain', '맞춤']])}
          ${sSeg('focus', '초점 위치', [['top', '상단'], ['center', '중앙'], ['bottom', '하단']])}
          ${sSlider('overlay', '어둡게 (오버레이)', { min: 0, max: 80, step: 5, unit: '%', minL: '0%', maxL: '80%' })}`)}
        ${acc('cap', '캡션', 3, `
          ${sToggle('caption', '캡션 표시')}
          ${sSelect('captionFormat', '표시 형식', [['type-year', '타입 · 작업 년도'], ['title', '작업물 제목'], ['title-type-year', '제목 — 타입 · 작업 년도']])}
          ${sSeg('captionPosition', '위치', [['bottom-left', '좌하단'], ['top-left', '좌상단']])}`)}
      </div>
      <p class="acard__note">변경 사항은 상단 [전체 변경사항 저장 및 즉시 반영] 후 적용됩니다.</p>`,
    })}
  </div>`;
}
/** 히어로 탭: 다시 그리지 않고 미리보기 · 요약만 갱신 (슬라이더 드래그 중 포커스 유지) */
function refreshHeroLive() {
  if (A.tab !== 'hero') return;
  const pv = $('#hero-pv'); if (!pv) return;
  pv.querySelector('.pvs__d .pv').outerHTML = heroPreview('d');
  pv.querySelector('.pvs__m .pv').outerHTML = heroPreview('m');
  $('#hero-sum').textContent = settingsSummary(A.draft.hero.settings);
}

function openHeroPicker() {
  const H = A.draft.hero;
  const list = A.draft.works.filter((w) => w.published !== false && !H.workIds.includes(w.id));
  const m = openModal({
    className: 'modal--pick', labelledBy: 'pick-title',
    html: `<div class="modal__panel apop">
      <div class="apop__head"><h2 id="pick-title">포트폴리오에서 작업물 추가</h2><button class="apop__close" data-close aria-label="닫기">${ICON.close}</button></div>
      <p class="apop__desc">배너에 노출할 작업물을 선택하세요. (${H.workIds.length} / ${HERO_MAX})</p>
      ${list.length ? `<div class="pick">${list.map((w) => `<button class="pick__item" data-pick="${esc(w.id)}"><span class="pick__thumb">${thumb(w.image, w.title)}</span><span class="pick__t">${esc(w.title)}</span><span class="pick__m">${esc(catName(w.categoryId))} · ${esc(w.year)}</span></button>`).join('')}</div>`
        : '<p class="apop__desc">추가할 수 있는 작업물이 없습니다.</p>'}
    </div>`,
  });
  m.el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pick]'); if (!b) return;
    if (H.workIds.length >= HERO_MAX) return toast(`히어로 배너는 최대 ${HERO_MAX}개입니다.`, 'error');
    H.workIds.push(b.dataset.pick); ensureSlides(A.draft); markDirty(); m.close(); renderPanel(true);
  });
}

/* ---------- A-03 포트폴리오 관리 ---------- */
function panelWorks() {
  if (!cats().some((c) => c.id === A.worksCat)) A.worksCat = cats()[0]?.id;
  const ci = cats().findIndex((c) => c.id === A.worksCat);
  const c = cats()[ci];
  const rows = A.draft.works.map((w, k) => ({ w, k })).filter(({ w }) => w.categoryId === A.worksCat);
  return `${catTabs(A.worksCat, 'works-cat')}
  ${c ? card('', { cls: 'acard--bar', body: `<label class="inline-toggle inline-toggle--l">${toggle(`categories.${ci}.visible`, '이 카테고리를 갤러리 탭에 노출')}<span>이 카테고리를 갤러리 탭에 노출</span></label>` }) : ''}
  ${c ? card(`메인 ‘전체’ 탭 썸네일 (${c.thumbnails.length} / ${THUMB_MAX})`, {
    desc: `메인 전체 탭의 이 카테고리 타일에 보입니다. 2장 이상이면 자동으로 전환됩니다 · 첫 번째가 대표 · 이미지를 눌러 대표로 지정`,
    body: `<div class="imgs" data-cthumbs="${ci}">
      ${c.thumbnails.map((s, j) => `<span class="imgs__item ${j === 0 ? 'is-main' : ''}">
        <button type="button" class="imgs__pick" data-act="cthumb-main" data-i="${j}" aria-label="${j === 0 ? '현재 대표 썸네일' : `${j + 1}번째 썸네일을 대표로 지정`}">${thumb(s)}</button>
        ${j === 0 ? '<span class="imgs__badge">대표</span>' : ''}
        <button type="button" class="imgs__x" data-act="cthumb-del" data-i="${j}" aria-label="${j + 1}번째 썸네일 삭제">${ICON.close}</button></span>`).join('')}
      ${c.thumbnails.length < THUMB_MAX ? `<label class="btn btn--outline btn--h48 imgs__add">+ 썸네일 추가<input type="file" accept="image/*" multiple data-cthumb-files="${ci}" aria-label="썸네일 추가"></label>` : ''}
    </div>`,
  }) : ''}
  ${card(`작업물 (${rows.length})`, {
    desc: '카드를 드래그해 순서를 변경하세요 · 썸네일 16:9 권장',
    right: `<button class="btn btn--primary btn--h46" data-act="work-new">+ 새 작업물 등록</button>`,
    body: `<div class="wgrid" data-sort="works" data-idxs="${rows.map((r) => r.k).join(',')}">
      ${rows.map(({ w, k }, vi) => `<article class="wcard" data-sort-item data-idx="${vi}">
        <div class="wcard__thumb">${thumb(w.image, w.title)}
          <div class="wcard__tools">
            <button class="wtool" data-sort-handle aria-label="${esc(w.title)} 순서 변경 (화살표 키로 이동)">${IC.grip}</button>
            <span class="wcard__acts"><button class="wtool" data-act="work-edit" data-id="${esc(w.id)}" aria-label="${esc(w.title)} 수정">${ICON.pen}</button><button class="wtool" data-act="work-delete" data-id="${esc(w.id)}" aria-label="${esc(w.title)} 삭제">${ICON.trash}</button></span>
          </div>
        </div>
        <div class="wcard__meta"><p class="wcard__row"><span class="wcard__title">${esc(w.title || '(제목 없음)')}</span><span class="wcard__year">${esc(w.year)}</span></p>
          <p class="wcard__cat">${esc(c.name)}${(w.images || []).length ? ` · 상세 ${w.images.length}장` : ''}${A.draft.hero.workIds.includes(w.id) ? ' · 배너 노출' : ''}</p></div>
        <div class="wcard__actions">
          <label class="mini-btn">${IC.image}썸네일 교체<input type="file" accept="image/*" data-upload="works.${k}.image" aria-label="${esc(w.title)} 썸네일 교체"></label>
          <label class="mini-btn">${ICON.upload}상세 이미지 업로드<input type="file" accept="image/*" multiple data-upload-many="works.${k}.images" aria-label="${esc(w.title)} 상세 이미지 업로드"></label>
        </div>
      </article>`).join('')}
      <label class="dropzone" data-dropzone>
        <input type="file" accept="image/*" multiple data-new-files aria-label="새 작업물 이미지 업로드">
        ${ICON.upload}<span class="dropzone__t">썸네일 + 상세 이미지 다중 업로드</span><span class="dropzone__d">드래그 앤 드롭 또는 클릭 · JPG/PNG/WebP</span>
      </label>
    </div>`,
  })}`;
}

/** 새 작업물: 파일들 업로드 → 첫 장 = 썸네일, 나머지 = 상세 이미지 → 편집 팝업 */
async function createWorkFromFiles(files) {
  files = [...files].filter((f) => /^image\//.test(f.type));
  if (!files.length) return toast('이미지 파일(JPG/PNG/WebP)을 선택해주세요.', 'error');
  const zone = $('[data-dropzone]'); zone?.classList.add('is-busy');
  try {
    const urls = [];
    for (const f of files) urls.push(await uploadImage(f));
    const title = files[0].name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 60);
    openWorkEditor(null, { image: urls[0], images: urls.slice(1), title });
  } catch (ex) { toast(ex.message || '업로드 실패', 'error'); }
  finally { zone?.classList.remove('is-busy'); }
}

/* ---------- A-09 작업물 편집 팝업 ---------- */
function openWorkEditor(id = null, preset = null) {
  const isNew = !id;
  const src = isNew
    ? { id: uid('w'), categoryId: A.worksCat || cats()[0]?.id, title: '', year: String(new Date().getFullYear()), client: '', image: '', images: [], description: '', published: true, ...preset }
    : A.draft.works.find((w) => w.id === id);
  if (!src) return toast('작업물을 찾을 수 없습니다.', 'error');
  const W = clone(src); W.images ||= [];
  const m = openModal({
    className: 'modal--edit', labelledBy: 'we-title',
    html: `<form class="modal__panel apop apop--edit" data-we novalidate>
      <div class="apop__head apop__head--line"><h2 id="we-title">${isNew ? '새 작업물 등록' : `작업물 편집 — ${esc(W.title)}`}</h2><button type="button" class="apop__close" data-close aria-label="닫기">${ICON.close}</button></div>
      <div class="apop__row3">
        <label class="fld"><span class="fld__label">제목</span><input class="fld__input" name="title" value="${esc(W.title)}" maxlength="80" required></label>
        <label class="fld"><span class="fld__label">작업 연도</span><input class="fld__input" name="year" value="${esc(W.year)}" maxlength="10" inputmode="numeric"></label>
        <label class="fld"><span class="fld__label">클라이언트</span><input class="fld__input" name="client" value="${esc(W.client || '')}" maxlength="60" placeholder="예: 방송인 (상업)"></label>
      </div>
      <label class="fld"><span class="fld__label">작업 설명</span><textarea class="fld__input fld__area" name="description" maxlength="2000">${esc(W.description)}</textarea></label>
      <div class="fld"><span class="fld__label">썸네일 · 상세 이미지 <small>첫 번째 = 썸네일 · 이미지를 눌러 썸네일로 지정</small></span>
        <div class="imgs" data-we-imgs></div></div>
      <p class="we-error" role="alert"></p>
      <div class="apop__actions">
        ${isNew ? '<span></span>' : `<button type="button" class="btn btn--ghost-dark btn--h46 apop__del" data-we-delete>삭제</button>`}
        <span class="apop__right"><button type="button" class="btn btn--outline btn--h46" data-close>변경 취소</button><button type="submit" class="btn btn--primary btn--h46">${isNew ? '등록 완료' : '수정 완료'}</button></span>
      </div></form>`,
  });
  const form = $('[data-we]', m.el), err = $('.we-error', form), box = $('[data-we-imgs]', form);
  const paintImgs = () => {
    const all = [W.image, ...W.images].filter(Boolean);
    box.innerHTML = `${all.map((s, k) => `<span class="imgs__item ${k === 0 ? 'is-main' : ''}">
        <button type="button" class="imgs__pick" data-img-main="${k}" aria-label="${k === 0 ? '현재 썸네일' : `${k + 1}번째 이미지를 썸네일로 지정`}">${thumb(s)}</button>
        ${k === 0 ? '<span class="imgs__badge">썸네일</span>' : ''}
        <button type="button" class="imgs__x" data-img-del="${k}" aria-label="${k + 1}번째 이미지 삭제">${ICON.close}</button></span>`).join('')}
      <label class="btn btn--outline btn--h48 imgs__add">+ 상세 이미지 추가<input type="file" accept="image/*" multiple data-we-file aria-label="상세 이미지 추가"></label>`;
  };
  const setAll = (all) => { W.image = all[0] || ''; W.images = all.slice(1); paintImgs(); };
  paintImgs();
  box.addEventListener('click', (e) => {
    const all = [W.image, ...W.images].filter(Boolean);
    const del = e.target.closest('[data-img-del]');
    if (del) { all.splice(+del.dataset.imgDel, 1); setAll(all); return; }
    const pick = e.target.closest('[data-img-main]');
    if (pick && +pick.dataset.imgMain > 0) { const [x] = all.splice(+pick.dataset.imgMain, 1); all.unshift(x); setAll(all); }
  });
  box.addEventListener('change', async (e) => {
    if (!e.target.matches('[data-we-file]')) return;
    const files = [...e.target.files]; if (!files.length) return;
    box.classList.add('is-busy');
    try { const all = [W.image, ...W.images].filter(Boolean); for (const f of files) all.push(await uploadImage(f)); setAll(all); err.textContent = ''; }
    catch (ex) { toast(ex.message || '업로드 실패', 'error'); }
    finally { box.classList.remove('is-busy'); }
  });
  $('[data-we-delete]', form)?.addEventListener('click', async () => {
    if (!(await confirmDialog({ title: '작업물 삭제', message: `'${W.title}'을(를) 삭제하고 바로 저장합니다. 되돌릴 수 없습니다.`, okText: '삭제', danger: true }))) return;
    removeWork(W.id);
    if (await save({ silent: true })) { toast('삭제되어 배포 사이트에 반영되었습니다.'); m.close(); renderPanel(true); }
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    W.title = form.title.value.trim(); W.year = form.year.value.trim(); W.client = form.client.value.trim(); W.description = form.description.value.trim();
    if (!W.title) { err.textContent = '제목을 입력해주세요.'; form.title.classList.add('is-invalid'); form.title.focus(); return; }
    if (!W.image) { err.textContent = '썸네일 이미지를 1장 이상 추가해주세요.'; return; }
    if (isNew) A.draft.works.unshift(W);
    else Object.assign(A.draft.works.find((w) => w.id === W.id), W);
    const btn = $('button[type="submit"]', form); btn.classList.add('is-loading');
    const ok = await save({ silent: true });
    btn.classList.remove('is-loading');
    if (ok) { savedToast(); m.close(); renderPanel(true); }
  });
  requestAnimationFrame(() => form.title.focus());
}
function removeWork(id) {
  A.draft.works = A.draft.works.filter((w) => w.id !== id);
  A.draft.hero.workIds = A.draft.hero.workIds.filter((x) => x !== id);
  delete A.draft.hero.slides?.[id];
}

/* ---------- A-03b / A-03c 가격 설정 ---------- */
function panelPricing() {
  if (A.priceTab !== 'page' && A.priceTab !== 'sheet' && !cats().some((c) => c.id === A.priceTab)) A.priceTab = cats()[0]?.id || 'page';
  const tabs = catTabs(A.priceTab, 'price-tab', { extra: `<span class="ctabs__div" aria-hidden="true"></span><button class="ctab" role="tab" data-act="price-tab" data-id="page" aria-selected="${A.priceTab === 'page'}">가격표 페이지</button><button class="ctab" role="tab" data-act="price-tab" data-id="sheet" aria-selected="${A.priceTab === 'sheet'}">표 가격표</button>` });
  if (A.priceTab === 'sheet') return tabs + panelSheet();
  if (A.priceTab !== 'page') {
    const k = cats().findIndex((c) => c.id === A.priceTab), c = cats()[k];
    return `${tabs}${card(`${esc(c.name)} · 기본 정보`, {
      right: badge('배포: 안내 및 가격표 · 상세 모달 단가'),
      body: `<div class="g3">
          ${fld('기본 가격 (단가)', `categories.${k}.price`, { ph: '150,000원 ~', max: 40 })}
          ${fld('작업 기간', `categories.${k}.period`, { ph: '기본 14일', max: 40 })}
          ${fld('가격표 표시명', `categories.${k}.priceLabel`, { ph: '상업적 용도', max: 60 })}
        </div>
        <div class="g3">
          ${fld('수정', `categories.${k}.revision`, { ph: '무제한', max: 40 })}
          ${fld('재작업', `categories.${k}.rework`, { ph: '1회 무료', max: 40 })}
          ${fld('카테고리 이름', `categories.${k}.name`, { ph: '로고 - 상업', max: 40 })}
        </div>
        ${fldArea('포함 사항', `categories.${k}.summary`, { ph: '수정 무제한 · 재작업 1회 무료 · PNG/JPG 300dpi · 미리보기 파일 제공', rows: 4, max: 400 })}`,
    })}`;
  }
  // 가격표 페이지 항목 (테이블) — 그룹 순서대로 평탄화
  const G = A.draft.pricing;
  const flat = G.flatMap((g, gi) => g.items.map((it, j) => ({ g, gi, it, j })));
  return `${tabs}${card('가격표 페이지 항목', {
    desc: '가격표 페이지에 노출되는 항목입니다. 드래그로 순서 변경.',
    right: `<button class="btn btn--outline btn--h46" data-act="price-add">+ 항목 추가</button>`,
    cls: 'acard--table',
    body: `<div class="ptable" role="table" aria-label="가격표 항목">
      <div class="ptable__head" role="row"><span></span><span>분류</span><span>항목명</span><span>가격</span><span>상세 / 안내 문구</span><span></span></div>
      <div data-sort="pricing-flat">${flat.map(({ g, gi, it, j }, vi) => `<div class="ptable__row" role="row" data-sort-item data-idx="${vi}">
        <button class="grip" data-sort-handle aria-label="${esc(it.name)} 순서 변경 (화살표 키로 이동)">${IC.grip}</button>
        <select class="cell" data-act-change="price-group" data-g="${gi}" data-j="${j}" aria-label="분류">${G.map((x, xi) => `<option value="${xi}" ${xi === gi ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select>
        <input class="cell" data-bind="pricing.${gi}.items.${j}.name" value="${esc(it.name)}" maxlength="60" placeholder="항목명" aria-label="항목명">
        <input class="cell" data-bind="pricing.${gi}.items.${j}.price" value="${esc(it.price)}" maxlength="30" placeholder="25,000원 ~" aria-label="가격">
        <textarea class="cell cell--grow" rows="1" data-bind="pricing.${gi}.items.${j}.description" maxlength="1000" placeholder="첫 줄 = 굵게 표시되는 요약" aria-label="상세 / 안내 문구">${esc(it.description)}</textarea>
        <button class="icon-btn icon-btn--sm" data-act="price-del" data-g="${gi}" data-j="${j}" aria-label="${esc(it.name)} 삭제">${ICON.trash}</button>
      </div>`).join('')}</div>
    </div>
    <div class="groups">
      <p class="groups__t">분류(그룹) 제목 · 설명</p>
      ${G.map((g, gi) => `<div class="groups__row">
        <input class="cell" data-bind="pricing.${gi}.title" value="${esc(g.title)}" maxlength="40" aria-label="분류 제목">
        <input class="cell" data-bind="pricing.${gi}.note" value="${esc(g.note)}" maxlength="200" placeholder="분류 아래 설명 문구" aria-label="분류 설명">
        <button class="icon-btn icon-btn--sm" data-act="group-del" data-g="${gi}" aria-label="${esc(g.title)} 분류 삭제">${ICON.trash}</button>
      </div>`).join('')}
      <button class="btn-mini" data-act="group-add">+ 분류 추가</button>
    </div>`,
  })}`;
}

/* ---------- 표 가격표 (#/price-table) — 공개 토글 + 병합형 표 에디터 ----------
 * columns[0] = 분류(세로 병합), columns[1..] = 행 cells, 마지막 열 = 금액(할인 표시 대상) */
const growCell = (el) => { el.style.height = 'auto'; el.style.height = `${el.scrollHeight + 2}px`; };
const PT = 'priceTable';
const moveBtns = (act, i, n, attrs, label) => `
  <button class="icon-btn icon-btn--sm icon-btn--move" data-act="${act}" ${attrs} data-d="-1" ${i === 0 ? 'disabled' : ''} aria-label="${label} 위로">${ICON.up}</button>
  <button class="icon-btn icon-btn--sm icon-btn--move" data-act="${act}" ${attrs} data-d="1" ${i === n - 1 ? 'disabled' : ''} aria-label="${label} 아래로">${ICON.down}</button>`;
function panelSheet() {
  const T = A.draft.priceTable, on = T.visible !== false, cols = T.columns, nc = cols.length - 1;
  const head = card('표 가격표 공개', {
    desc: on ? '방문자에게 공개 중입니다. 가격표 페이지의 Option 아래에 표로 표시되고, 가격표 메뉴에 “Price Table” 바로가기가 생깁니다.' : '비공개 상태입니다. 가격표 페이지의 표 섹션과 메뉴 바로가기가 모두 숨겨집니다.',
    right: `<div class="sheet-ed__vis">${badge(on ? '공개' : '비공개', !on)}${toggle(`${PT}.visible`, '표 가격표 공개')}</div>`,
    cls: 'acard--bar',
  });
  const notes = card('안내 문구', {
    desc: '표 위 · 아래에 표시되는 공통 안내입니다. 비워 두면 표시하지 않습니다.',
    body: `<div class="cols cols--half">
      ${fld('표 위 안내', `${PT}.noteTop`, { ph: '수정 무제한 · 기본 14일 마감 · 재작업 1회 무료', max: 160 })}
      ${fld('표 아래 안내', `${PT}.noteBottom`, { ph: 'Other than type: 예산에 맞춰 상의 후 작업해드립니다.', max: 300 })}
    </div>`,
  });
  const colHead = (c, ci) => `<th scope="col"><div class="sheet-ed__h">
      <input class="cell cell--head" data-bind="${PT}.columns.${ci}" value="${esc(c)}" maxlength="30" placeholder="열 이름" aria-label="${ci + 1}번째 열 이름">
      ${ci === 0 ? '' : `<button class="icon-btn icon-btn--sm" data-act="sheet-col-del" data-c="${ci}" ${cols.length <= 2 ? 'disabled' : ''} aria-label="${ci + 1}번째 열(${esc(c)}) 삭제">${ICON.close}</button>`}
    </div>${ci === cols.length - 1 ? '<small class="sheet-ed__hint">금액 열 · 할인 표시 대상</small>' : ci === 0 ? '<small class="sheet-ed__hint">같은 분류는 세로 병합</small>' : ''}</th>`;
  const saleCell = (r, gi, ri) => {
    const p = `${PT}.groups.${gi}.rows.${ri}.sale`;
    return `<td class="sheet-ed__sale"><div class="sheet-ed__sw">${toggle(`${p}.on`, `${ri + 1}행 할인 표시`)}<span>${r.sale.on ? '할인 ON' : 'OFF'}</span></div>
      ${r.sale.on ? `<input class="cell" data-bind="${p}.original" value="${esc(r.sale.original)}" maxlength="30" placeholder="원가 (취소선)" aria-label="원가">
      <input class="cell" data-bind="${p}.badge" value="${esc(r.sale.badge)}" maxlength="12" placeholder="뱃지 (예: Sale)" aria-label="뱃지 문구">` : ''}</td>`;
  };
  const groupBody = (g, gi) => {
    const gCell = `<td class="sheet-ed__g" rowspan="${g.rows.length + 1}">
      <textarea class="cell cell--grow cell--head" rows="1" data-bind="${PT}.groups.${gi}.name" maxlength="40" placeholder="분류 이름" aria-label="분류 이름">${esc(g.name)}</textarea>
      <div class="sheet-ed__rt">${moveBtns('sheet-grp-move', gi, T.groups.length, `data-g="${gi}"`, '분류')}
        <button class="icon-btn icon-btn--sm" data-act="sheet-grp-del" data-g="${gi}" aria-label="${esc(g.name)} 분류 삭제">${ICON.trash}</button></div></td>`;
    const rows = g.rows.map((r, ri) => `<tr>${ri === 0 ? gCell : ''}
      ${r.cells.map((v, ci) => `<td><textarea class="cell cell--grow" rows="1" data-bind="${PT}.groups.${gi}.rows.${ri}.cells.${ci}" maxlength="200" aria-label="${esc(g.name)} ${ri + 1}행 · ${esc(cols[ci + 1] || '')}">${esc(v)}</textarea></td>`).join('')}
      ${saleCell(r, gi, ri)}
      <td class="sheet-ed__side"><div class="sheet-ed__rt">${moveBtns('sheet-row-move', ri, g.rows.length, `data-g="${gi}" data-r="${ri}"`, `${ri + 1}행`)}
        <button class="icon-btn icon-btn--sm" data-act="sheet-row-del" data-g="${gi}" data-r="${ri}" aria-label="${ri + 1}행 삭제">${ICON.trash}</button></div></td></tr>`);
    const add = `<tr class="sheet-ed__addrow">${g.rows.length ? '' : gCell}<td colspan="${nc + 2}"><button class="btn-mini" data-act="sheet-row-add" data-g="${gi}">+ ${esc(g.name || '분류')}에 행 추가</button></td></tr>`;
    return `<tbody>${rows.join('')}${add}</tbody>`;
  };
  const table = card('가격표 (병합형 표)', {
    desc: `${T.groups.length}개 분류 · ${T.groups.reduce((n, g) => n + g.rows.length, 0)}개 항목 · ${cols.length}열`,
    right: `<button class="btn btn--outline btn--h46" data-act="sheet-col-add">+ 열 추가</button>`,
    body: `<div class="sheet-ed" role="region" aria-label="가격표 편집" tabindex="0">
        <table class="sheet-ed__t">
          <thead><tr>${cols.map(colHead).join('')}<th scope="col">할인 표시</th><th class="sheet-ed__side"></th></tr></thead>
          ${T.groups.map(groupBody).join('')}
        </table>
      </div>
      <button class="addrow" data-act="sheet-grp-add">${ICON.plus}분류(병합 그룹) 추가</button>`,
  });
  const contacts = card('Other Contact', {
    desc: '표 아래 연락처 목록입니다. URL · 이메일 · @아이디는 자동으로 링크됩니다.',
    right: `<button class="btn btn--outline btn--h46" data-act="sheet-ct-add">+ 연락처 추가</button>`,
    body: `<div class="sheet-ct">${T.contacts.map((c, i) => `<div class="sheet-ct__row">
        <input class="cell" data-bind="${PT}.contacts.${i}.0" value="${esc(c[0])}" maxlength="20" placeholder="Mail" aria-label="${i + 1}번째 연락처 이름">
        <input class="cell" data-bind="${PT}.contacts.${i}.1" value="${esc(c[1])}" maxlength="200" placeholder="주소 / 아이디" aria-label="${i + 1}번째 연락처 값">
        <button class="icon-btn icon-btn--sm" data-act="sheet-ct-del" data-i="${i}" aria-label="${esc(c[0] || `${i + 1}번째`)} 연락처 삭제">${ICON.trash}</button>
      </div>`).join('')}</div>`,
  });
  return `${head}${notes}${table}${contacts}
    <p class="sheet-ed__note">다국어(JA/EN/ZH): 기본으로 들어 있는 문구와 금액은 자동 번역되고, 새로 입력하거나 고친 문구는 모든 언어에서 입력한 그대로 표시됩니다.</p>`;
}
const swap = (arr, i, d) => { const j = i + d; if (j < 0 || j >= arr.length) return false; [arr[i], arr[j]] = [arr[j], arr[i]]; return true; };
const newRow = (n) => ({ id: uid('tr'), cells: Array.from({ length: n }, () => ''), sale: { on: false, original: '', badge: 'Sale' } });
async function sheetAction(act, t) {
  const T = A.draft.priceTable, gi = +t.dataset.g, g = T.groups[gi], n = T.columns.length - 1;
  let focus = null;
  switch (act) {
    case 'sheet-grp-add': T.groups.push({ id: uid('tg'), name: '새 분류', rows: [newRow(n)] }); focus = `${PT}.groups.${T.groups.length - 1}.name`; break;
    case 'sheet-grp-del':
      if (!(await confirmDialog({ title: '분류 삭제', message: `'${g.name || '이름 없는 분류'}' 분류와 항목 ${g.rows.length}개를 삭제할까요?`, okText: '삭제', danger: true }))) return;
      T.groups.splice(gi, 1); break;
    case 'sheet-grp-move': if (!swap(T.groups, gi, +t.dataset.d)) return; break;
    case 'sheet-row-add': g.rows.push(newRow(n)); focus = `${PT}.groups.${gi}.rows.${g.rows.length - 1}.cells.0`; break;
    case 'sheet-row-del': {
      const r = g.rows[+t.dataset.r];
      if (r.cells.some((v) => v.trim()) && !(await confirmDialog({ title: '행 삭제', message: `'${r.cells[0] || `${+t.dataset.r + 1}행`}' 항목을 삭제할까요?`, okText: '삭제', danger: true }))) return;
      g.rows.splice(+t.dataset.r, 1); break;
    }
    case 'sheet-row-move': if (!swap(g.rows, +t.dataset.r, +t.dataset.d)) return; break;
    case 'sheet-col-add': // 금액 열(마지막)은 그대로 두고 그 앞에 새 열 삽입
      T.columns.splice(n, 0, '새 열'); T.groups.forEach((x) => x.rows.forEach((r) => r.cells.splice(n - 1, 0, '')));
      focus = `${PT}.columns.${n}`; break;
    case 'sheet-col-del': {
      const ci = +t.dataset.c;
      if (T.columns.length <= 2) return toast('분류 열 외에 최소 1개의 열이 필요합니다.', 'error');
      const filled = T.groups.some((x) => x.rows.some((r) => r.cells[ci - 1]?.trim()));
      if (filled && !(await confirmDialog({ title: '열 삭제', message: `'${T.columns[ci]}' 열과 그 안의 내용을 모두 삭제할까요?`, okText: '삭제', danger: true }))) return;
      T.columns.splice(ci, 1); T.groups.forEach((x) => x.rows.forEach((r) => r.cells.splice(ci - 1, 1))); break;
    }
    case 'sheet-ct-add': T.contacts.push(['', '']); focus = `${PT}.contacts.${T.contacts.length - 1}.0`; break;
    case 'sheet-ct-del': T.contacts.splice(+t.dataset.i, 1); break;
  }
  markDirty(); renderPanel(true);
  if (focus) requestAnimationFrame(() => { const el = $(`[data-bind="${focus}"]`); el?.focus(); el?.select?.(); });
}

/* ---------- A-04 마이페이지 · 안내문 · 연락처 ---------- */
const noticesToText = (list) => list.map((n) => `▸ ${n.title}\n${n.body}`).join('\n\n');
function textToNotices(text, prev = []) {
  const out = [];
  for (const line of String(text).split('\n')) {
    const m = line.match(/^\s*▸\s*(.*)$/);
    if (m) { out.push({ id: prev[out.length]?.id || uid('n'), title: m[1].trim(), body: [] }); continue; }
    if (!out.length) { if (!line.trim()) continue; out.push({ id: prev[0]?.id || uid('n'), title: '안내', body: [] }); }
    out[out.length - 1].body.push(line);
  }
  return out.map((n) => ({ ...n, body: n.body.join('\n').replace(/^\n+|\n+$/g, '') }));
}
function panelMypage() {
  const n = CONFIG.PIN_LENGTH;
  const pinInput = (name, label) => `<label class="fld"><span class="fld__label">${label}</span><input class="fld__input pin-in" type="password" name="${name}" inputmode="numeric" pattern="[0-9]*" maxlength="${n}" autocomplete="off" placeholder="${'•'.repeat(n)}"></label>`;
  return `<div class="cols cols--half">
    ${card('기본 프로필', { body: `
      ${fld('활동명', 'profile.name', { max: 30 })}
      ${fld('X(트위터) 계정 링크', 'profile.xUrl', { type: 'url', ph: 'https://x.com/utakimid', max: 200 })}
      ${fld('한 줄 소개', 'profile.tagline', { max: 60 })}` })}
    ${card('연락처 설정', { body: `
      ${fld('문의 수신 이메일 (폼 발송 대상)', 'profile.email', { type: 'email', max: 120 })}
      ${fld('카카오톡 오픈채팅 URL', 'profile.kakaoUrl', { type: 'url', ph: 'https://open.kakao.com/o/…', max: 200 })}
      ${fldArea('기타 링크 (Crepe · Artmug · Meenit · Discord)', 'profile.others', { rows: 2, max: 600, ph: 'Discord  .m.1569\ncrepe.cm/ko/@utakimid' })}` })}
  </div>
  ${card('관리자 PIN', {
    right: badge(`${n}자리 숫자`),
    body: `<form data-pin-form novalidate autocomplete="off" class="pinf">
      <p class="warn" data-pin-default hidden>기본 PIN(${esc(CONFIG.DEFAULT_PIN)})을 사용 중입니다. 지금 변경해주세요.</p>
      <div class="g3">${pinInput('current', '현재 PIN')}${pinInput('next', '새 PIN')}${pinInput('confirm', '새 PIN 확인')}</div>
      <p class="we-error" data-pin-error role="alert"></p>
      <div class="pinf__foot"><span class="fld__label">PIN 변경은 저장 버튼과 별개로 즉시 적용됩니다.</span>
        <button class="btn btn--primary btn--h46" type="submit" disabled>PIN 변경</button></div>
    </form>`,
  })}`;
}
function panelNotice() {
  const tools = [['b', 'B'], ['i', 'I'], ['u', 'U'], ['ul', '•  목록'], ['ol', '1. 번호'], ['link', '링크'], ['h2', 'H2'], ['item', '아코디언 항목 추가']];
  return card('안내문 · 주의사항', {
    right: badge('안내 페이지 연동'),
    cls: 'acard--editor',
    body: `<div class="rte__bar" role="toolbar" aria-label="서식">${tools.map(([k, t]) => `<button type="button" class="rte__tool" data-act="rte" data-tool="${k}">${esc(t)}</button>`).join('')}</div>
      <textarea class="rte__area" id="notice-editor" spellcheck="false" aria-label="안내문 · 주의사항 편집">${esc(noticesToText(A.draft.info.notices))}</textarea>
      <p class="hint">${IC.check}각 ▸ 제목은 배포 사이트에서 아코디언 항목으로 자동 변환됩니다. 저장 즉시 반영됩니다.</p>`,
  });
}
function panelSpec() {
  const I = A.draft.info;
  return `<div class="cols cols--half">
    ${card('기본 작업 사양', { body: `<div class="rep">${I.specs.map((r, j) => `<div class="rep__row">
        <input class="cell" data-bind="info.specs.${j}.label" value="${esc(r.label)}" placeholder="항목" maxlength="30" aria-label="사양 항목">
        <input class="cell" data-bind="info.specs.${j}.value" value="${esc(r.value)}" placeholder="내용" maxlength="100" aria-label="사양 내용">
        <button class="icon-btn icon-btn--sm" data-act="list-del" data-list="info.specs" data-i="${j}" aria-label="삭제">${ICON.trash}</button></div>`).join('')}
      <button class="btn-mini" data-act="list-add" data-list="info.specs" data-tpl="spec">+ 사양 추가</button></div>` })}
    ${card('진행 순서', { body: `<div class="rep">${I.process.map((p, j) => `<div class="rep__row rep__row--step">
        <span class="rep__no">${String(j + 1).padStart(2, '0')}</span>
        <input class="cell" data-bind="info.process.${j}" value="${esc(p)}" maxlength="80" aria-label="${j + 1}단계">
        <button class="icon-btn icon-btn--sm" data-act="list-del" data-list="info.process" data-i="${j}" aria-label="삭제">${ICON.trash}</button></div>`).join('')}
      <button class="btn-mini" data-act="list-add" data-list="info.process" data-tpl="text">+ 단계 추가</button></div>` })}
  </div>`;
}
function afterNotice() {
  const ed = $('#notice-editor'); if (!ed) return;
  const grow = () => { ed.style.height = 'auto'; ed.style.height = `${Math.max(266, ed.scrollHeight + 2)}px`; };
  grow();
  ed.addEventListener('input', () => { A.draft.info.notices = textToNotices(ed.value, A.draft.info.notices); grow(); markDirty(); });
}
async function afterPin() {
  const form = $('[data-pin-form]'); if (!form) return;
  if (await isDefaultPin()) $('[data-pin-default]', form).hidden = false;
  const submit = $('button[type="submit"]', form), err = $('[data-pin-error]', form);
  const check = () => {
    ['current', 'next', 'confirm'].forEach((k) => (form[k].value = form[k].value.replace(/\D/g, '')));
    submit.disabled = !['current', 'next', 'confirm'].every((k) => isValidPin(form[k].value));
    err.textContent = form.confirm.value.length === CONFIG.PIN_LENGTH && form.next.value !== form.confirm.value ? '새 PIN과 확인 PIN이 일치하지 않습니다.' : '';
  };
  form.addEventListener('input', check);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (form.next.value !== form.confirm.value) { err.textContent = '새 PIN과 확인 PIN이 일치하지 않습니다.'; return; }
    submit.classList.add('is-loading'); submit.disabled = true;
    try {
      await changePin(form.current.value, form.next.value);
      form.reset(); err.textContent = ''; $('[data-pin-default]', form).hidden = true;
      toast('관리자 PIN이 변경되었습니다. 다음 로그인부터 새 PIN을 사용하세요.');
    } catch (ex) { err.textContent = ex.message; }
    finally { submit.classList.remove('is-loading'); check(); }
  });
}
/** 서식 툴바: 선택 영역을 마크업으로 감싸거나 줄 머리에 기호 추가 */
function applyTool(tool) {
  const ed = $('#notice-editor'); if (!ed) return;
  const { selectionStart: a, selectionEnd: b, value: v } = ed;
  const sel = v.slice(a, b);
  const wrap = (l, r, ph) => { const t = sel || ph; ed.setRangeText(l + t + r, a, b, 'end'); if (!sel) ed.setSelectionRange(a + l.length, a + l.length + t.length); };
  const prefix = (p) => {
    const ls = v.lastIndexOf('\n', a - 1) + 1;
    const block = v.slice(ls, b);
    const out = block.split('\n').map((line, k) => (typeof p === 'function' ? p(k) : p) + line.replace(/^(•\s+|\d+\.\s+|##\s+)/, '')).join('\n');
    ed.setRangeText(out, ls, b, 'end');
  };
  if (tool === 'b') wrap('**', '**', '굵게');
  else if (tool === 'i') wrap('*', '*', '기울임');
  else if (tool === 'u') wrap('__', '__', '밑줄');
  else if (tool === 'link') { const url = prompt('링크 주소 (https://…)', 'https://'); if (!url || !/^https?:\/\/\S+$/.test(url)) return url && toast('https:// 로 시작하는 주소를 입력해주세요.', 'error'); wrap('[', `](${url})`, '링크 텍스트'); }
  else if (tool === 'ul') prefix('• ');
  else if (tool === 'ol') prefix((k) => `${k + 1}. `);
  else if (tool === 'h2') prefix('## ');
  else if (tool === 'item') { const add = `${v.trim() ? '\n\n' : ''}▸ 새 항목\n내용을 입력하세요`; ed.value = v.replace(/\s+$/, '') + add; ed.setSelectionRange(ed.value.length - 9, ed.value.length); }
  ed.focus();
  ed.dispatchEvent(new Event('input', { bubbles: true }));
}

/* =================================================================
   정렬 (드래그 핸들 · 터치 지원 · 키보드 ← → ↑ ↓)
   ================================================================= */
function applySort(container, from, to) {
  const key = container.dataset.sort;
  if (key === 'pricing-flat') {
    const G = A.draft.pricing;
    const flat = G.flatMap((g, gi) => g.items.map((it) => ({ gi, it })));
    const [m] = flat.splice(from, 1); flat.splice(to, 0, m);
    const prev = flat[to - 1], next = flat[to + 1];
    m.gi = from > to ? (next ? next.gi : prev?.gi ?? m.gi) : (prev ? prev.gi : next?.gi ?? m.gi);
    G.forEach((g, gi) => { g.items = flat.filter((x) => x.gi === gi).map((x) => x.it); });
  } else if (key === 'works') {
    const idxs = container.dataset.idxs.split(',').map(Number), list = A.draft.works;
    const [item] = list.splice(idxs[from], 1); list.splice(idxs[to], 0, item);
  } else {
    const list = getPath(A.draft, key);
    const [item] = list.splice(from, 1); list.splice(to, 0, item);
  }
  markDirty(); renderPanel(true);
}
root.addEventListener('pointerdown', (e) => {
  const h = e.target.closest('[data-sort-handle]'); if (!h || e.button !== 0) return;
  const container = h.closest('[data-sort]'), el = h.closest('[data-sort-item]');
  const items = () => $$(':scope > [data-sort-item]', container);
  const from = items().indexOf(el);
  e.preventDefault();
  h.setPointerCapture(e.pointerId);
  el.classList.add('is-dragging'); el.style.pointerEvents = 'none';
  const grid = getComputedStyle(container).display === 'grid';
  const move = (ev) => {
    const over = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-sort-item]');
    if (!over || over === el || over.parentElement !== container) return;
    const r = over.getBoundingClientRect();
    const after = grid ? (ev.clientY > r.bottom - 4 || (ev.clientY >= r.top && ev.clientX > r.left + r.width / 2)) : ev.clientY > r.top + r.height / 2;
    over[after ? 'after' : 'before'](el);
  };
  const up = () => {
    h.removeEventListener('pointermove', move); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up);
    el.classList.remove('is-dragging'); el.style.pointerEvents = '';
    const to = items().indexOf(el);
    if (to !== from) applySort(container, from, to);
  };
  h.addEventListener('pointermove', move); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
});
root.addEventListener('keydown', (e) => {
  const h = e.target.closest('[data-sort-handle]'); if (!h) return;
  const d = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key]; if (!d) return;
  e.preventDefault();
  const container = h.closest('[data-sort]'), items = $$(':scope > [data-sort-item]', container);
  const from = items.indexOf(h.closest('[data-sort-item]')), to = from + d;
  if (to < 0 || to >= items.length) return;
  const key = container.dataset.sort;
  applySort(container, from, to);
  requestAnimationFrame(() => $$(`[data-sort="${key}"] > [data-sort-item]`)[to]?.querySelector('[data-sort-handle]')?.focus());
});

/* =================================================================
   EVENTS (위임)
   ================================================================= */
const TPL = { text: () => '', spec: () => ({ label: '', value: '' }) };

root.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-act], .toggle[data-bind]');
  if (!t || !root.contains(t)) return;
  if (!t.closest('#adm-menu') && t.dataset.act !== 'menu') setMenu(false);

  if (t.matches('.toggle[data-bind]')) {
    const on = t.getAttribute('aria-checked') !== 'true';
    t.setAttribute('aria-checked', String(on));
    setPath(A.draft, t.dataset.bind, t.hasAttribute('data-invert') ? !on : on);
    if (/^hero\.slides\.|^priceTable\./.test(t.dataset.bind)) { renderPanel(true); markDirty(); return; }
    refreshHeroLive(); markDirty();
    return;
  }

  const act = t.dataset.act;
  switch (act) {
    case 'tab':
      A.tab = t.dataset.tab; history.replaceState(null, '', '#' + A.tab); renderPanel(); window.scrollTo({ top: 0, behavior: 'instant' });
      t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      break;
    case 'menu': setMenu($('#adm-menu').hidden); break;
    case 'logout':
      if (A.dirty && !(await confirmDialog({ title: '로그아웃', message: '저장되지 않은 변경사항이 사라집니다. 로그아웃할까요?', okText: '로그아웃', danger: true }))) return;
      await signOut(); A.dirty = false; location.hash = ''; renderLogin(); toast('로그아웃되었습니다.', 'info');
      break;
    case 'view-site':
      if (A.dirty) toast('저장하지 않은 변경사항은 배포 사이트에 보이지 않습니다.', 'info', 3200);
      break;
    case 'save':
      if (!A.dirty) { toast('변경사항이 없습니다. 배포 사이트가 최신 상태입니다.', 'info'); return; }
      await save(); break;
    case 'revert': case 'revert-m':
      if (!(await confirmDialog({ title: '변경 취소', message: '마지막 저장 상태로 되돌립니다. 저장하지 않은 변경사항은 사라집니다.', okText: '되돌리기', danger: true }))) return;
      A.draft = clone(A.saved); markDirty(); renderPanel(true); toast('마지막 저장 상태로 되돌렸습니다.', 'info');
      break;
    case 'acc':
      A.openAcc = A.openAcc === t.dataset.acc ? null : t.dataset.acc; renderPanel(true);
      break;
    case 'set': {
      const raw = t.dataset.value;
      const v = t.hasAttribute('data-num') || /^-?\d+(\.\d+)?$/.test(raw) && typeof getPath(A.draft, t.dataset.path) === 'number' ? Number(raw) : raw;
      setPath(A.draft, t.dataset.path, v);
      $$(`[data-act="set"][data-path="${t.dataset.path}"]`).forEach((b) => b.setAttribute(b.classList.contains('preset') ? 'aria-pressed' : 'aria-checked', String(b.dataset.value === String(v))));
      syncBound(t.dataset.path, v);
      refreshHeroLive(); markDirty();
      break;
    }
    case 'hero-reset':
      if (!(await confirmDialog({ title: '기본값으로 초기화', message: '슬라이드 상세 설정을 기본값으로 되돌립니다. (노출 작업물 목록은 유지)', okText: '초기화' }))) return;
      A.draft.hero.settings = clone(DEFAULT_CONTENT.hero.settings); markDirty(); renderPanel(true);
      break;
    case 'hero-pick': openHeroPicker(); break;
    case 'hero-remove':
      A.draft.hero.workIds = A.draft.hero.workIds.filter((x) => x !== t.dataset.id); delete A.draft.hero.slides[t.dataset.id];
      if (A.draft.hero.settings.startIndex >= A.draft.hero.workIds.length) A.draft.hero.settings.startIndex = 0;
      markDirty(); renderPanel(true);
      break;
    case 'works-cat': A.worksCat = t.dataset.id; renderPanel(true); break;
    case 'work-new': $('[data-new-files]')?.click(); break;
    case 'work-edit': openWorkEditor(t.dataset.id); break;
    case 'work-delete': {
      const w = A.draft.works.find((x) => x.id === t.dataset.id);
      if (!(await confirmDialog({ title: '작업물 삭제', message: `'${w.title}'을(를) 삭제합니다. [전체 변경사항 저장 및 즉시 반영]을 눌러야 사이트에 반영됩니다.`, okText: '삭제', danger: true }))) return;
      removeWork(w.id); markDirty(); renderPanel(true); toast('삭제했습니다. 저장을 눌러 반영하세요.', 'info');
      break;
    }
    case 'price-tab': A.priceTab = t.dataset.id; renderPanel(true); break;
    case 'price-add': {
      const G = A.draft.pricing;
      if (!G.length) G.push({ id: uid('g'), title: 'LOGO', note: '', items: [] });
      G[G.length - 1].items.push({ id: uid('p'), name: '', price: '', description: '' });
      markDirty(); renderPanel(true);
      requestAnimationFrame(() => { const rows = $$('.ptable__row'); rows[rows.length - 1]?.querySelector('input')?.focus(); });
      break;
    }
    case 'price-del': {
      const g = A.draft.pricing[+t.dataset.g], it = g.items[+t.dataset.j];
      if (!(await confirmDialog({ title: '항목 삭제', message: `'${it.name || '이름 없는 항목'}'을(를) 삭제할까요?`, okText: '삭제', danger: true }))) return;
      g.items.splice(+t.dataset.j, 1); markDirty(); renderPanel(true);
      break;
    }
    case 'group-add': A.draft.pricing.push({ id: uid('g'), title: '새 분류', note: '', items: [] }); markDirty(); renderPanel(true); break;
    case 'group-del': {
      const g = A.draft.pricing[+t.dataset.g];
      if (g.items.length) return toast(`'${g.title}' 분류에 항목 ${g.items.length}개가 있습니다. 먼저 다른 분류로 옮기거나 삭제해주세요.`, 'error', 4000);
      A.draft.pricing.splice(+t.dataset.g, 1); markDirty(); renderPanel(true);
      break;
    }
    case 'sheet-grp-add': case 'sheet-grp-del': case 'sheet-grp-move': case 'sheet-ct-add': case 'sheet-ct-del':
    case 'sheet-col-add': case 'sheet-col-del': case 'sheet-row-add': case 'sheet-row-del': case 'sheet-row-move':
      await sheetAction(act, t); break;
    case 'list-add': getPath(A.draft, t.dataset.list).push(TPL[t.dataset.tpl]()); markDirty(); renderPanel(true); break;
    case 'list-del': getPath(A.draft, t.dataset.list).splice(+t.dataset.i, 1); markDirty(); renderPanel(true); break;
    case 'rte': applyTool(t.dataset.tool); break;
    case 'cthumb-main': case 'cthumb-del': {
      const ci = +t.closest('[data-cthumbs]').dataset.cthumbs, list = [...cats()[ci].thumbnails], j = +t.dataset.i;
      if (act === 'cthumb-del') {
        if (list.length <= 1) return toast('썸네일은 최소 1장이 필요합니다. 새 이미지를 먼저 추가해주세요.', 'error');
        list.splice(j, 1);
      } else if (j > 0) list.unshift(...list.splice(j, 1));
      else return;
      setCatThumbs(ci, list); break;
    }
  }
});
/** 카테고리 썸네일 목록 갱신 (thumbnail = 첫 장, 구버전 호환) */
function setCatThumbs(ci, list) {
  const c = cats()[ci];
  c.thumbnails = list.slice(0, THUMB_MAX); c.thumbnail = c.thumbnails[0] || '';
  markDirty(); renderPanel(true);
}
function setMenu(open) {
  const m = $('#adm-menu'); if (!m) return;
  m.hidden = !open; $('.adm__menu')?.setAttribute('aria-expanded', String(open));
}
document.addEventListener('click', (e) => { if (!e.target.closest('#adm-menu, .adm__menu')) setMenu(false); });

/** 같은 경로의 다른 컨트롤(range ↔ number ↔ preset) 동기화 */
function syncBound(path, v, except = null) {
  $$(`[data-bind="${path}"]`).forEach((o) => {
    if (o === except || o.matches('.toggle')) return;
    const sc = +o.dataset.scale || 1;
    o.value = typeof v === 'number' ? +(v / sc).toFixed(3) : v;
    if (o.type === 'range') o.style.setProperty('--p', `${((o.value - o.min) / (o.max - o.min)) * 100}%`);
  });
  $$(`.preset[data-path="${path}"]`).forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.value === v)));
}

root.addEventListener('input', (e) => {
  const el = e.target;
  if (el.tagName === 'TEXTAREA' && el.classList.contains('cell--grow')) growCell(el);
  if (!el.dataset?.bind || el.matches('.toggle, select')) return;
  if (el.closest('[data-pin-form]')) return;
  let v = el.value;
  if (el.dataset.type === 'num') {
    const min = +el.min, max = +el.max;
    v = Number(v);
    if (Number.isNaN(v)) return;
    if (el.type === 'number' && (v < min || v > max)) return; // 입력 중 범위 밖 값 무시 (change 때 보정)
    v = +(v * (+el.dataset.scale || 1)).toFixed(3);
  }
  setPath(A.draft, el.dataset.bind, v);
  syncBound(el.dataset.bind, v, el);
  if (el.type === 'range') el.style.setProperty('--p', `${((el.value - el.min) / (el.max - el.min)) * 100}%`);
  if (el.dataset.bind === 'profile.xUrl') { const h = String(v).match(/x\.com\/([^/?#]+)|twitter\.com\/([^/?#]+)/); if (h) A.draft.profile.handle = '@' + (h[1] || h[2]); }
  if (el.dataset.bind === 'profile.name') A.draft.profile.copyright = `© ${new Date().getFullYear()} ${v}. All rights reserved.`;
  refreshHeroLive();
  markDirty();
});
root.addEventListener('change', async (e) => {
  const el = e.target;
  if (el.matches('select[data-bind]')) {
    const v = el.dataset.type === 'num' ? Number(el.value) : el.value;
    setPath(A.draft, el.dataset.bind, v);
    if (el.dataset.bind === 'hero.settings.interval') renderPanel(true);
    refreshHeroLive(); markDirty(); return;
  }
  if (el.matches('select[data-act-change="price-group"]')) {
    const G = A.draft.pricing, [it] = G[+el.dataset.g].items.splice(+el.dataset.j, 1);
    G[+el.value].items.push(it); markDirty(); renderPanel(true); return;
  }
  if (el.matches('input[type="number"][data-bind]')) {
    const sc = +el.dataset.scale || 1;
    const shown = Math.min(+el.max, Math.max(+el.min, Number(el.value) || +el.min));
    const v = +(shown * sc).toFixed(3);
    setPath(A.draft, el.dataset.bind, v); syncBound(el.dataset.bind, v); refreshHeroLive(); markDirty(); return;
  }
  if (el.matches('input[type="file"][data-new-files]')) { await createWorkFromFiles(el.files); el.value = ''; return; }
  if (el.matches('input[type="file"][data-cthumb-files]')) {
    const ci = +el.dataset.cthumbFiles, list = [...cats()[ci].thumbnails];
    let files = [...el.files].filter((f) => /^image\//.test(f.type)); el.value = '';
    if (!files.length) return;
    const room = THUMB_MAX - list.length;
    if (files.length > room) { toast(`썸네일은 최대 ${THUMB_MAX}장입니다. 앞의 ${room}장만 추가합니다.`, 'info', 3500); files = files.slice(0, room); }
    const box = el.closest('[data-cthumbs]'); box?.classList.add('is-busy');
    try { for (const f of files) list.push(await uploadImage(f)); setCatThumbs(ci, list); toast('썸네일을 추가했습니다. 저장을 눌러 반영하세요.', 'info'); }
    catch (ex) { toast(ex.message || '업로드 실패', 'error'); box?.classList.remove('is-busy'); }
    return;
  }
  if (el.matches('input[type="file"][data-upload], input[type="file"][data-upload-many]')) {
    const files = [...el.files]; if (!files.length) return;
    const holder = el.closest('.wcard, .thumbf'); holder?.classList.add('is-busy');
    try {
      if (el.dataset.upload) {
        const url = await uploadImage(files[0]);
        setPath(A.draft, el.dataset.upload, url);
      } else {
        const list = getPath(A.draft, el.dataset.uploadMany) || [];
        for (const f of files) list.push(await uploadImage(f));
        setPath(A.draft, el.dataset.uploadMany, list);
      }
      markDirty(); renderPanel(true); toast('이미지를 올렸습니다. 저장을 눌러 반영하세요.', 'info');
    } catch (ex) { toast(ex.message || '업로드 실패', 'error'); holder?.classList.remove('is-busy'); }
    finally { el.value = ''; }
  }
});
// 드롭존: 파일 끌어다 놓기
root.addEventListener('dragover', (e) => { const z = e.target.closest('[data-dropzone]'); if (z) { e.preventDefault(); z.classList.add('is-over'); } });
root.addEventListener('dragleave', (e) => { e.target.closest('[data-dropzone]')?.classList.remove('is-over'); });
root.addEventListener('drop', (e) => {
  const z = e.target.closest('[data-dropzone]'); if (!z) return;
  e.preventDefault(); z.classList.remove('is-over');
  createWorkFromFiles(e.dataTransfer.files);
});

document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && A.draft) { e.preventDefault(); if (A.dirty) save(); }
  if (e.key === 'Escape') setMenu(false);
});
window.addEventListener('beforeunload', (e) => { if (A.dirty) { e.preventDefault(); e.returnValue = ''; } });
window.addEventListener('hashchange', () => {
  const h = location.hash.replace('#', '');
  if (A.draft && TABS.some((t) => t.id === h) && h !== A.tab) { A.tab = h; renderPanel(); }
});

/* ---------------- Boot: 항상 미인증 PIN 화면부터 ---------------- */
(async function boot() {
  try {
    if (await isSignedIn()) await enterDashboard();
    else renderLogin();
  } catch (ex) {
    console.error(ex);
    renderLogin('인증 서버에 연결하지 못했습니다. 설정을 확인해주세요.');
  }
})();
