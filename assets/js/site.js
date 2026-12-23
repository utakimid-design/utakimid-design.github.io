/**
 * 배포용 사이트 (사용자 뷰) — Figma "01_Deploy_Web_&_Mobile" 기준
 * 라우트: #/  ·  #/works/:categoryId  ·  #/info  ·  #/price  ·  #/price-table(표 가격표)  ·  #/work/:id(딥링크)  ·  #/contact(딥링크)
 * 모든 클릭 요소는 data-action 위임 또는 실제 href 로 연결됩니다.
 * 다국어: i18n.js — t()=UI 문구, tc()=콘텐츠 문구. GNB 지구본 버튼으로 KO/JA/EN/ZH 즉시 전환.
 */
import { loadContent } from './store.js';
import { DEFAULT_CONTENT } from './default-data.js';
import { $, $$, esc, clone, safeUrl, ICON, toast, openModal, hasOpenModal, lockScroll, unlockScroll, richText } from './util.js';
import { LANGS, getLang, langInfo, setLang, applyLang, t, tc } from './i18n.js';

const PAGE_SIZE = 9;
const S = { C: null, tab: 'all', hero: null, route: null, spy: null, pendingScroll: null, keep: false };
const app = $('#app');
const isMobile = () => window.matchMedia('(max-width: 767px)').matches;
const GLOBE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg>';
const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m5 12 5 5 9-10"/></svg>';

/* ================= helpers ================= */
const cats = () => S.C.categories.filter((c) => c.visible !== false);
const catById = (id) => S.C.categories.find((c) => c.id === id);
const catName = (id) => tc(catById(id)?.name) || '—';
/** WORK 탭 라벨: '로고 - 상업' → '로고 - 상업' (‘-’ 앞뒤 간격을 CSS로 일정하게) */
const tabLabel = (c) => tc(c.name).split(/\s+-\s+/).map(esc).join('<span class="tab__dash">-</span>');
const groupName = (c) => (c.name.includes(' - ') ? c.name.split(' - ')[0] : c.name);
const works = (catId) => S.C.works.filter((w) => w.published !== false && (!catId || w.categoryId === catId));
const workById = (id) => S.C.works.find((w) => w.id === id && w.published !== false);
const img = (src, alt, extra = '') => `<img src="${esc(safeUrl(src))}" alt="${esc(alt)}" loading="lazy" decoding="async" ${extra} onerror="this.style.visibility='hidden'">`;
const metaOf = (w) => `${catName(w.categoryId)}${w.year ? ' · ' + w.year : ''}`;
const mailto = (subject = '', body = '') => {
  const q = [subject && `subject=${encodeURIComponent(subject)}`, body && `body=${encodeURIComponent(body)}`].filter(Boolean).join('&');
  return `mailto:${S.C.profile.email}${q ? '?' + q : ''}`;
};
/** 카테고리 → 네비 그룹 ('로고 - 상업' → 그룹 '로고') */
function navGroups() {
  const out = [];
  for (const c of cats()) {
    const g = groupName(c);
    let grp = out.find((x) => x.name === g);
    if (!grp) out.push((grp = { name: g, cats: [] }));
    grp.cats.push(c);
  }
  return out;
}
const infoSections = () => [
  { id: 'sec-spec', title: t('info.spec') },
  { id: 'sec-process', title: t('info.process') },
  { id: 'sec-notice', title: t('info.notice') },
];
const priceSections = () => S.C.pricing.map((g) => ({ id: `sec-${g.id}`, title: tc(g.title) }));
const sheetOn = () => S.C.priceTable?.visible !== false && S.C.priceTable?.groups?.length > 0;
const sheetLink = () => (sheetOn() ? [{ label: t('sheet.short'), href: '#/price-table', active: S.route?.name === 'sheet' }] : []);
const ICON32 = (svg) => svg.replace('<svg ', '<svg width="32" height="32" ');

/* ================= 언어 선택 (지구본 팝오버) ================= */
const langWidget = (mod) => `<div class="lang lang--${mod}">
  <button type="button" class="lang__btn" data-action="lang-toggle" aria-haspopup="menu" aria-expanded="false" aria-label="${esc(t('lang.label'))}: ${esc(langInfo().name)}">${GLOBE}<span class="lang__cur">${langInfo().label}</span></button>
  <div class="lang__menu" role="menu" aria-label="${esc(t('lang.label'))}" hidden>
    ${LANGS.map((l) => `<button type="button" class="lang__opt" role="menuitemradio" lang="${l.code}" aria-checked="${l.code === getLang()}" data-action="lang-set" data-lang="${l.code}"><span>${esc(l.name)}</span><span class="lang__code">${l.label}</span>${CHECK}</button>`).join('')}
  </div>
</div>`;
function setLangMenu(btn, open) {
  $$('.lang__btn').forEach((b) => {
    const on = open && b === btn;
    b.setAttribute('aria-expanded', String(on));
    b.nextElementSibling.hidden = !on;
  });
  if (open) btn.nextElementSibling.querySelector('[aria-checked="true"]')?.focus();
}
const closeLangMenus = (refocus = false) => {
  const openBtn = $$('.lang__btn').find((b) => b.getAttribute('aria-expanded') === 'true');
  if (!openBtn) return false;
  setLangMenu(null, false);
  if (refocus) openBtn.focus();
  return true;
};
/** 언어 변경 → 현재 화면을 같은 스크롤 위치로 다시 그림 */
function switchLang(code) {
  if (code === getLang()) return;
  setLang(code);
  const y = window.scrollY;
  S.keep = true; route(); S.keep = false;
  renderFooter();
  window.scrollTo({ top: y, behavior: 'instant' });
  requestAnimationFrame(() => $$('.lang__btn').find((b) => b.offsetParent)?.focus());
}

/* ================= GNB (D-01 / D-05 하단 상세 메뉴) ================= */
function renderGnb() {
  const r = S.route || {};
  const groups = navGroups();
  // 상단 메뉴 = 카테고리 그룹들 + 안내 + 가격표. 각 메뉴 아래 동일 폭의 하위 열.
  const menus = [
    ...groups.map((g) => ({
      label: tc(g.name),
      href: `#/works/${g.cats[0].id}`,
      active: r.name === 'works' && g.cats.some((c) => c.id === r.id),
      subs: g.cats.length > 1
        ? g.cats.map((c) => ({ label: tc(c.name), href: `#/works/${c.id}`, active: r.id === c.id }))
        : [{ label: t('nav.all', { name: tc(g.name) }), href: `#/works/${g.cats[0].id}`, active: r.id === g.cats[0].id }],
    })),
    { label: t('nav.info'), href: '#/info', active: r.name === 'info', subs: infoSections().map((s) => ({ label: s.title, href: '#/info', target: s.id })) },
    { label: t('nav.price'), href: '#/price', active: r.name === 'price', subs: priceSections().map((s) => ({ label: s.title, href: '#/price', target: s.id })) },
    ...(sheetOn() ? [{ label: t('sheet.nav'), href: '#/price-table', active: r.name === 'sheet', subs: [] }] : []),
  ];
  const subLink = (s) => s.target
    ? `<a class="subnav__link" href="${s.href}" data-action="goto" data-target="${esc(s.target)}">${esc(s.label)}</a>`
    : `<a class="subnav__link ${s.active ? 'is-active' : ''}" href="${esc(s.href)}">${esc(s.label)}</a>`;

  $('#gnb').innerHTML = `<div class="container gnb__inner">
    <a class="gnb__logo" href="#/" data-action="logo" aria-label="${esc(S.C.profile.name)} ${esc(t('nav.home'))}">${esc(S.C.profile.name)}</a>
    <nav class="gnb__nav" aria-label="${esc(t('nav.main'))}">
      ${menus.map((m) => `<a class="gnb__link ${m.active ? 'is-active' : ''}" href="${esc(m.href)}">${esc(m.label)}</a>`).join('')}
      ${langWidget('d')}
      <button class="btn btn--primary gnb__cta" data-action="open-contact">${esc(t('nav.contact'))}</button>
    </nav>
    <div class="gnb__mobile">
      ${langWidget('m')}
      <button class="btn btn--primary gnb__cta-m" data-action="open-contact">${esc(t('nav.contactShort'))}</button>
      <button class="icon-btn gnb__menu" data-action="open-drawer" aria-label="${esc(t('nav.openMenu'))}" aria-expanded="false">${ICON.menu}</button>
    </div>
  </div>
  <div class="subnav" aria-label="${esc(t('nav.sub'))}"><div class="container subnav__inner">
    ${menus.map((m) => `<div class="subnav__col">${m.subs.map(subLink).join('')}</div>`).join('')}
    <div class="subnav__spacer" aria-hidden="true"></div>
  </div></div>`;

  // 데스크톱: 메뉴에 마우스를 올리면 하단 상세 메뉴(전체 폭) 열림, GNB 영역을 벗어나면 닫힘
  const gnb = $('#gnb');
  $$('.gnb__link', gnb).forEach((l) => l.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { setSubnav(true); closeLangMenus(); } }));
  $$('.gnb__cta, .gnb__logo, .lang--d', gnb).forEach((el) => el.addEventListener('pointerenter', () => setSubnav(false)));
  gnb.onpointerleave = () => setSubnav(false);
  gnb.onfocusin = (e) => { if (e.target.closest('.gnb__link, .subnav')) setSubnav(true); };
  gnb.onfocusout = (e) => { if (!gnb.contains(e.relatedTarget)) { setSubnav(false); closeLangMenus(); } };
  // 언어 메뉴 키보드: ↑↓ 이동, Tab으로 벗어나면 닫힘
  $$('.lang__menu', gnb).forEach((m) => m.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const opts = $$('.lang__opt', m), i = opts.indexOf(document.activeElement);
    opts[(i + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length].focus();
  }));
}
const setSubnav = (open) => $('#gnb').classList.toggle('is-expanded', open);

/* ================= Drawer (M-04 모바일 메뉴) ================= */
let drawerEl = null;
function openDrawer() {
  if (drawerEl) return;
  closeLangMenus();
  const groups = navGroups();
  const menus = [
    ...groups.map((g) => ({ label: tc(g.name), href: `#/works/${g.cats[0].id}`, subs: g.cats.length > 1 ? g.cats.map((c) => ({ label: tc(c.name), href: `#/works/${c.id}` })) : [] })),
    { label: t('nav.info'), href: '#/info', subs: infoSections().map((s) => ({ label: s.title, href: '#/info', target: s.id })) },
    { label: t('nav.price'), href: '#/price', subs: priceSections().map((s) => ({ label: s.title, href: '#/price', target: s.id })) },
    ...(sheetOn() ? [{ label: t('sheet.nav'), href: '#/price-table', subs: [] }] : []),
  ];
  drawerEl = document.createElement('div');
  drawerEl.className = 'drawer';
  drawerEl.setAttribute('role', 'dialog');
  drawerEl.setAttribute('aria-modal', 'true');
  drawerEl.setAttribute('aria-label', t('nav.allMenu'));
  drawerEl.innerHTML = `<div class="drawer__panel">
      <div class="drawer__head"><a class="drawer__logo" href="#/" data-drawer-close>${esc(S.C.profile.name)}</a>
        <button class="drawer__close" data-drawer-close aria-label="${esc(t('nav.closeMenu'))}">${ICON.close}</button></div>
      <div class="drawer__body">
        ${menus.map((m) => `<div class="drawer__group ${m.subs.length ? 'has-subs' : ''}">
          <a class="drawer__title" href="${esc(m.href)}" data-drawer-close>${esc(m.label)}</a>
          ${m.subs.map((s) => `<a class="drawer__link" href="${esc(s.href)}" ${s.target ? `data-action="goto" data-target="${esc(s.target)}"` : ''} data-drawer-close>${esc(s.label)}</a>`).join('')}
        </div>`).join('')}
      </div>
      <div class="drawer__foot"><button class="btn btn--primary btn--block" data-action="open-contact" data-drawer-close>${esc(t('nav.contact'))}</button></div>
    </div>`;
  document.body.appendChild(drawerEl);
  lockScroll();
  $('[data-action="open-drawer"]')?.setAttribute('aria-expanded', 'true');
  drawerEl.addEventListener('click', (e) => { if (e.target.closest('[data-drawer-close]')) closeDrawer(); });
  drawerEl.querySelector('.drawer__close').focus();
}
function closeDrawer() {
  if (!drawerEl) return;
  const el = drawerEl; drawerEl = null;
  el.classList.add('is-closing');
  $('[data-action="open-drawer"]')?.setAttribute('aria-expanded', 'false');
  setTimeout(() => { el.remove(); unlockScroll(); }, 170);
}

/* ================= Footer ================= */
function renderFooter() {
  const p = S.C.profile;
  const kakaoShort = (p.kakaoUrl || '').replace(/^https?:\/\//, '');
  $('#footer').innerHTML = `<div class="container footer__wrap">
    <div class="footer__top">
      <div class="footer__id">
        <p class="footer__brand">${esc(p.name)}</p>
        <p class="footer__desc"><a href="${esc(safeUrl(p.xUrl, '#/'))}" target="_blank" rel="noopener noreferrer" aria-label="${esc(t('foot.xAria', { handle: p.handle }))}">${esc(p.handle)}</a> · ${esc(tc(p.tagline))}</p>
      </div>
      <div class="footer__contact">
        <div class="footer__actions">
          <button class="btn btn--primary" data-action="open-contact">${esc(t('foot.mail'))}</button>
          <a class="btn btn--outline" href="${esc(safeUrl(p.kakaoUrl, '#/'))}" target="_blank" rel="noopener noreferrer">${esc(t('foot.kakao'))}</a>
        </div>
        <p class="footer__line"><a href="${esc(mailto())}">${esc(p.email)}</a> · <a href="${esc(safeUrl(p.kakaoUrl, '#/'))}" target="_blank" rel="noopener noreferrer">${esc(kakaoShort)}</a></p>
      </div>
    </div>
    <div class="footer__bottom">
      <span>${esc(p.copyright)}</span>
      <a class="footer__admin" href="admin.html">${ICON.lock}Admin</a>
    </div>
  </div>`;
}

/* ================= Router ================= */
function parseRoute() {
  const h = decodeURIComponent(location.hash.replace(/^#/, '')) || '/';
  const parts = h.split('/').filter(Boolean);
  if (!parts.length) return { name: 'home' };
  if (parts[0] === 'works' && parts[1]) return { name: 'works', id: parts[1] };
  if (parts[0] === 'work' && parts[1]) return { name: 'home', openWork: parts[1] };
  if (parts[0] === 'contact') return { name: 'home', openContact: true };
  if (parts[0] === 'info') return { name: 'info' };
  if (parts[0] === 'price') return { name: 'price' };
  if (parts[0] === 'price-table') return { name: 'sheet' };
  return { name: 'notfound' };
}

function route() {
  closeDrawer();
  S.hero?.destroy(); S.hero = null;
  stopTiles();
  S.spy?.disconnect(); S.spy = null;
  let r = (S.route = parseRoute());
  // 표 가격표가 비공개면 페이지도 숨김 → 기존 가격표로 이동
  if (r.name === 'sheet' && !sheetOn()) { history.replaceState(null, '', '#/price'); r = S.route = { name: 'price' }; }
  const p = S.C.profile;
  if (r.name === 'home') { renderHome(); document.title = `${p.name} — Logo & Graphic Design`; }
  else if (r.name === 'works') {
    const c = catById(r.id);
    if (c) { renderCategory(c); document.title = `${tc(c.name)} — ${p.name}`; }
    else renderNotFound();
  }
  else if (r.name === 'info') { renderInfo(); document.title = `${t('info.title')} — ${p.name}`; }
  else if (r.name === 'price') { renderPrice(); document.title = `${t('price.title')} — ${p.name}`; }
  else if (r.name === 'sheet') { renderSheet(); document.title = `${t('sheet.title')} — ${p.name}`; }
  else renderNotFound();
  renderGnb();
  setSubnav(false);
  if (S.keep) return; // 언어 전환: 스크롤 위치 유지, 딥링크 모달 재실행 안 함

  if (S.pendingScroll) { const id = S.pendingScroll; S.pendingScroll = null; requestAnimationFrame(() => scrollToId(id)); }
  else window.scrollTo({ top: 0, behavior: 'instant' });

  if (r.openWork) {
    const w = workById(r.openWork);
    if (w) openWork(w.id, works(w.categoryId).map((x) => x.id));
    else { history.replaceState(null, '', '#/'); toast(t('work.notFound'), 'error'); }
  }
  if (r.openContact) openContact(null);
}
function scrollToId(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const y = el.getBoundingClientRect().top + window.scrollY - parseInt(getComputedStyle(document.documentElement).getPropertyValue('--gnb-h')) - 24;
  window.scrollTo({ top: y, behavior: 'smooth' });
}

function renderNotFound() {
  document.title = `${t('nf.title')} — ${S.C.profile.name}`;
  app.innerHTML = `<div class="container state">
    <p class="t-h1">${esc(t('nf.title'))}</p>
    <p class="t-small t-muted">${esc(t('nf.desc'))}</p>
    <a class="btn btn--primary" href="#/">${esc(t('nf.back'))}</a></div>`;
}

/* ================= Home (D-01 / M-01) ================= */
function renderHome() {
  const I = S.C.info;
  app.innerHTML = `${S.C.hero.enabled !== false ? `<section class="hero" id="hero" aria-roledescription="carousel" aria-label="${esc(t('home.heroAria'))}"></section>` : ''}
  <section class="section works" id="works">
    <div class="container">
      <h1 class="sec-title">Works</h1>
      <div class="tabs" role="tablist" aria-label="${esc(t('home.catAria'))}">
        ${[{ id: 'all', name: t('home.all') }, ...cats()].map((c) => `<button class="tab" role="tab" data-action="tab" data-tab="${esc(c.id)}" aria-selected="${S.tab === c.id}" aria-controls="works-body">${tabLabel(c)}</button>`).join('')}
      </div>
      <div id="works-body" class="works__body" role="tabpanel"></div>
    </div>
  </section>
  ${I.notices?.length ? `<section class="section notice-home" id="notice" aria-labelledby="notice-title">
    <div class="container">
      <div class="notice-home__head">
        <h2 class="sec-title" id="notice-title">${esc(t('home.notice'))}</h2>
        <a class="notice-home__more" href="#/info">${esc(t('home.noticeMore'))} ${ICON.right}</a>
      </div>
      <div class="acc acc--notice">${I.notices.map((n, k) => noticeItem(`home-notice-${k}`, n)).join('')}</div>
    </div>
  </section>` : ''}`;
  if (S.tab !== 'all' && !cats().some((c) => c.id === S.tab)) S.tab = 'all';
  renderWorksBody();
  if (S.C.hero.enabled !== false) {
    const hidden = S.C.hero.slides || {};
    const heroWorks = S.C.hero.workIds.map(workById).filter((w) => w && !hidden[w.id]?.hidden);
    S.hero = mountHero($('#hero'), heroWorks, S.C.hero.settings, hidden);
  }
}

/* 전체 탭 타일: 썸네일 여러 장이면 일정 간격으로 교차 전환 (타일마다 시작 시점을 엇갈림) */
const TILE_INTERVAL = 3200, TILE_STAGGER = 800;
function stopTiles() { (S.tiles || []).forEach(clearTimeout); S.tiles = []; }
function startTiles(root) {
  stopTiles();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  $$('.thumb--multi', root).forEach((box, k) => {
    const imgs = $$('img', box);
    let i = 0;
    const tick = () => {
      if (!box.isConnected) return;
      if (!document.hidden) {
        imgs[i].classList.remove('is-on');
        i = (i + 1) % imgs.length;
        imgs[i].classList.add('is-on');
      }
      S.tiles.push(setTimeout(tick, TILE_INTERVAL));
    };
    S.tiles.push(setTimeout(tick, TILE_INTERVAL + k * TILE_STAGGER));
  });
}
const tileThumb = (c) => {
  const list = (c.thumbnails?.length ? c.thumbnails : [c.thumbnail]).filter(Boolean);
  if (list.length < 2) return `<div class="thumb">${img(list[0], tc(c.name))}</div>`;
  return `<div class="thumb thumb--multi">${list.map((src, k) => img(src, k ? '' : tc(c.name), k ? 'class="" aria-hidden="true"' : 'class="is-on"')).join('')}</div>`;
};

function renderWorksBody() {
  const body = $('#works-body');
  if (!body) return;
  stopTiles();
  $$('.tab', app).forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === S.tab)));
  if (S.tab === 'all') {
    // 전체 탭: 카테고리(타입) 타일 — 썸네일(1~10장 자동 전환) + 제목 · 개수 · 화살표
    body.innerHTML = `<div class="grid grid--tiles">${cats().map((c) => `
      <a class="tile" href="#/works/${esc(c.id)}">
        ${tileThumb(c)}
        <div class="tile__row"><span class="tile__title">${esc(tc(c.name))}</span><span class="tile__count">${works(c.id).length}</span><span class="tile__arrow">${ICON.right}</span></div>
      </a>`).join('')}</div>`;
    startTiles(body);
    return;
  }
  const c = catById(S.tab);
  const list = works(S.tab);
  body.innerHTML = `${list.length
    ? `<div class="grid">${list.slice(0, PAGE_SIZE).map((w) => imageCard(w, list)).join('')}</div>`
    : `<p class="empty">${esc(t('home.empty'))}</p>`}
    <div class="more"><a class="btn btn--outline more__btn" href="#/works/${esc(c.id)}">${esc(t('home.more'))} ${ICON.right}</a></div>`;
}

const imageCard = (w, list) => `<button class="thumb thumb--btn" data-action="open-work" data-id="${esc(w.id)}" data-list="${esc(list.map((x) => x.id).join(','))}" aria-label="${esc(t('work.zoom', { title: tc(w.title) }))}">${img(w.image, tc(w.title))}</button>`;

/* ================= Hero carousel ================= */
const EASING = { 'ease-in-out': 'cubic-bezier(.45,0,.55,1)', ease: 'ease', 'ease-out': 'cubic-bezier(.2,.7,.2,1)', linear: 'linear' };
function mountHero(root, list, s, slideOpts = {}) {
  const n = list.length;
  if (!n) { root.innerHTML = `<div class="container hero__empty t-small">${esc(t('hero.empty'))}</div>`; return { destroy() {} }; }
  const effect = s.effect || 'slide';
  const fade = effect === 'fade';
  const speed = effect === 'none' ? 0 : Math.max(0, +s.speed || 0);
  const loop = s.loop !== false && n > 1;
  const cloneMode = effect !== 'fade' && loop;
  const seq = cloneMode ? [list[n - 1], ...list, list[0]] : list;
  const dir = s.direction === 'backward' ? -1 : 1;
  const ratio = { '16:9': '16 / 9', '4:3': '4 / 3' }[s.mobileRatio];
  root.className = `hero hero--${fade ? 'fade' : 'slide'} hero--cap-${s.captionPosition === 'top-left' ? 'top' : 'bottom'} hero--dots-${s.dotPosition || 'right'} hero--dots-${s.dotStyle || 'dot'}`;
  root.style.setProperty('--hero-speed', `${speed}ms`);
  root.style.setProperty('--hero-ease', EASING[s.easing] || EASING['ease-in-out']);
  root.style.setProperty('--hero-h', `${Math.max(320, Math.min(800, +s.heightDesktop || 480))}px`);
  root.style.setProperty('--hero-fit', s.fit === 'contain' ? 'contain' : 'cover');
  root.style.setProperty('--hero-focus', `center ${s.focus || 'center'}`);
  root.style.setProperty('--hero-shade', String(Math.min(0.9, (+s.overlay || 0) / 100 * 2.5)));
  root.style.setProperty('--dot', `${Math.max(4, Math.min(16, +s.dotSize || 8))}px`);
  if (ratio) root.style.setProperty('--hero-ratio', ratio);
  root.innerHTML = `
    <div class="hero__viewport" tabindex="0" aria-live="off">
      <div class="hero__track">${seq.map((w, i) => `<div class="hero__slide" role="group" aria-roledescription="slide" aria-label="${esc(tc(w.title))}" data-id="${esc(w.id)}" ${cloneMode && (i === 0 || i === seq.length - 1) ? 'aria-hidden="true"' : ''}>${img(w.image, w.title, i < 3 ? 'loading="eager"' : '')}</div>`).join('')}</div>
      <div class="hero__shade" aria-hidden="true"></div>
    </div>
    ${s.caption ? `<p class="hero__caption"></p>` : ''}
    ${s.arrows && n > 1 ? `<button class="hero__arrow hero__arrow--prev" data-hero="prev" aria-label="${esc(t('hero.prev'))}">${ICON.left}</button><button class="hero__arrow hero__arrow--next" data-hero="next" aria-label="${esc(t('hero.next'))}">${ICON.right}</button>` : ''}
    ${s.dots && n > 1 ? (s.dotStyle === 'number'
      ? `<p class="hero__num" aria-live="polite"></p>`
      : `<div class="hero__dots" role="tablist" aria-label="${esc(t('hero.dots'))}">${list.map((w, i) => `<button class="hero__dot" role="tab" data-hero="dot" data-i="${i}" aria-label="${esc(t('hero.dot', { n: i + 1, title: tc(w.title) }))}"></button>`).join('')}</div>`) : ''}
    ${s.timerBar && s.autoplay && n > 1 ? `<div class="hero__timer" aria-hidden="true"><span></span></div>` : ''}`;

  const vp = $('.hero__viewport', root), track = $('.hero__track', root), slides = $$('.hero__slide', root);
  const start = Math.max(0, Math.min(n - 1, +s.startIndex || 0));
  let i = start, pos = cloneMode ? start + 1 : start, timer = null, resumeTimer = null, hovering = false, dragging = false, busy = false, held = false;

  const ratioOf = (el) => { const im = el?.querySelector('img'); return im && im.naturalWidth ? `${im.naturalWidth} / ${im.naturalHeight}` : null; };
  const updateRatio = () => { if (ratio) return; const r = ratioOf(slides[cloneMode ? i + 1 : i]); if (r) root.style.setProperty('--hero-ratio', r); };
  slides.forEach((sl) => sl.querySelector('img')?.addEventListener('load', updateRatio, { once: true }));
  const capText = (w) => s.captionFormat === 'title' ? tc(w.title) : s.captionFormat === 'title-type-year' ? `${tc(w.title)} — ${metaOf(w)}` : metaOf(w);

  function paint(animate) {
    if (fade) slides.forEach((sl, k) => sl.classList.toggle('is-current', k === i));
    else { track.style.transition = animate && speed ? `transform ${speed}ms var(--hero-ease)` : 'none'; track.style.transform = `translate3d(${-pos * 100}%,0,0)`; }
    const w = list[i];
    const cap = $('.hero__caption', root); if (cap) cap.textContent = capText(w);
    const num = $('.hero__num', root); if (num) num.textContent = `${i + 1} / ${n}`;
    $$('.hero__dot', root).forEach((d, k) => d.setAttribute('aria-current', String(k === i)));
    if (!loop) { const p = $('[data-hero="prev"]', root), nx = $('[data-hero="next"]', root); if (p) p.disabled = i === 0; if (nx) nx.disabled = i === n - 1; }
    updateRatio();
  }
  function go(to, animate = true) {
    if (busy && !fade) return;
    if (!loop) to = Math.max(0, Math.min(n - 1, to));
    if (cloneMode) {
      const np = to + 1;
      busy = animate && speed > 0 && np !== pos;
      pos = np; i = (to + n) % n;
      if (busy) setTimeout(() => { busy = false; }, speed + 80); // transitionend 누락 대비
    } else { i = (to + n) % n; pos = i; }
    paint(animate);
    if (cloneMode && !busy) normalizePos();
    restart();
  }
  function normalizePos() {
    if (pos === 0) { pos = n; paint(false); }
    else if (pos === n + 1) { pos = 1; paint(false); }
  }
  track.addEventListener('transitionend', () => { busy = false; if (cloneMode) normalizePos(); });
  const next = () => go(i + 1);
  const prev = () => go(i - 1);

  const intervalOf = (k) => { const v = +slideOpts[list[k].id]?.interval; return Math.max(1, Math.min(30, v > 0 ? v : +s.interval || 4)); };
  function restart() {
    clearTimeout(timer);
    const bar = $('.hero__timer span', root);
    if (bar) { bar.style.transition = 'none'; bar.style.width = '0'; }
    if (!s.autoplay || n < 2 || (hovering && s.pauseOnHover) || dragging || held || document.hidden) return;
    const ms = intervalOf(i) * 1000;
    if (bar) { void bar.offsetWidth; bar.style.transition = `width ${ms}ms linear`; bar.style.width = '100%'; }
    timer = setTimeout(() => {
      if (!loop && (dir > 0 ? i === n - 1 : i === 0)) go(dir > 0 ? 0 : n - 1, false);
      else go(i + dir);
    }, ms);
  }
  /** 사용자가 직접 조작하면 '조작 후 자동 재개' 시간만큼 자동 전환을 멈춤 */
  function userAct() {
    const wait = Math.max(0, +s.resumeAfter || 0) * 1000;
    if (!wait) return;
    held = true; clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => { held = false; restart(); }, wait);
  }

  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-hero]');
    if (!b) return;
    userAct();
    if (b.dataset.hero === 'prev') prev();
    else if (b.dataset.hero === 'next') next();
    else if (b.dataset.hero === 'dot') go(+b.dataset.i);
  });
  vp.addEventListener('keydown', (e) => {
    if (s.keyboard !== false && e.key === 'ArrowLeft') { e.preventDefault(); userAct(); prev(); }
    else if (s.keyboard !== false && e.key === 'ArrowRight') { e.preventDefault(); userAct(); next(); }
    else if (e.key === 'Enter') openWork(list[i].id, list.map((w) => w.id));
  });
  root.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hovering = true; restart(); } });
  root.addEventListener('pointerleave', () => { hovering = false; restart(); });
  const onVis = () => restart();
  document.addEventListener('visibilitychange', onVis);

  // 드래그 / 스와이프 (좌우 절반 = 이전/다음 드래그 영역) + 단순 클릭 → 라이트박스
  const TH = { low: 120, mid: 60, high: 30 }[s.sensitivity] || 60;
  let x0 = 0, y0 = 0, dx = 0, pid = null, axis = null;
  vp.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    pid = e.pointerId; x0 = e.clientX; y0 = e.clientY; dx = 0; axis = null;
  });
  vp.addEventListener('pointermove', (e) => {
    if (pid !== e.pointerId) return;
    const mx = e.clientX - x0, my = e.clientY - y0;
    if (!axis && (Math.abs(mx) > 6 || Math.abs(my) > 6)) {
      axis = Math.abs(mx) > Math.abs(my) ? 'x' : 'y';
      if (axis === 'x' && s.drag !== false && n > 1 && !busy) { dragging = true; root.classList.add('is-dragging'); vp.setPointerCapture(pid); restart(); }
    }
    if (dragging) {
      dx = mx;
      if (!loop && ((i === 0 && dx > 0) || (i === n - 1 && dx < 0))) dx /= 3;
      if (!fade) { track.style.transition = 'none'; track.style.transform = `translate3d(calc(${-pos * 100}% + ${dx}px),0,0)`; }
    }
  });
  const end = (e) => {
    if (pid !== e.pointerId) return;
    pid = null;
    if (dragging) {
      dragging = false; root.classList.remove('is-dragging'); userAct();
      const th = Math.min(TH, vp.clientWidth * 0.25);
      if (dx < -th) next(); else if (dx > th) prev(); else go(i);
    } else if (!axis && e.type === 'pointerup') {
      openWork(list[i].id, list.map((w) => w.id));
    }
  };
  vp.addEventListener('pointerup', end);
  vp.addEventListener('pointercancel', end);
  vp.addEventListener('dragstart', (e) => e.preventDefault());

  paint(false);
  restart();
  return { destroy() { clearTimeout(timer); clearTimeout(resumeTimer); document.removeEventListener('visibilitychange', onVis); } };
}

/* ================= 서브페이지 · 안내 · 가격표 공통 (2단: 410 | 845) ================= */
function navGroup({ title, href, target, active, subs }) {
  return `<div class="snav__group">
    <a class="snav__title" href="${esc(href)}" ${target ? `data-action="goto" data-target="${esc(target)}"` : ''}>${esc(title)}</a>
    ${subs.map((s) => `<a class="snav__link ${s.active ? 'is-active' : ''}" href="${esc(s.href)}" ${s.target ? `data-action="goto" data-target="${esc(s.target)}" data-spy="${esc(s.target)}"` : ''}>${esc(s.label)}</a>`).join('')}
  </div>`;
}
const infoGroup = (here) => navGroup({ title: t('nav.info'), href: '#/info', target: here ? infoSections()[0].id : null, subs: infoSections().map((s) => ({ label: s.title, href: '#/info', target: s.id })) });
const priceGroup = (here) => navGroup({ title: t('nav.price'), href: '#/price', target: here ? priceSections()[0]?.id : null, subs: [...priceSections().map((s) => ({ label: s.title, href: '#/price', target: s.id })), ...sheetLink()] });
function contactBlock() {
  const p = S.C.profile;
  return `<div class="side-contact">
    <p class="side-contact__title">Other Contact</p>
    <p><span>Mail</span><a href="${esc(mailto())}">${esc(p.email)}</a></p>
    <p><span>X</span><a href="${esc(safeUrl(p.xUrl, '#/'))}" target="_blank" rel="noopener noreferrer">${esc(p.handle)}</a></p>
    ${String(p.others || '').split('\n').map((l) => l.trim()).filter(Boolean).map(otherLine).join('')}
  </div>`;
}
/** 기타 연락처 한 줄: "Discord  .m.1569" → 라벨 + 값, URL은 새 탭 링크 */
function otherLine(l) {
  const m = l.match(/^(\S+)\s{2,}(.+)$/);
  const [label, val] = m ? [m[1], m[2]] : ['', l];
  const url = /^https?:\/\//.test(val) ? val : /^[\w-]+\.[a-z]{2,}\//i.test(val) ? 'https://' + val : '';
  const v = url ? `<a href="${esc(safeUrl(url, '#/'))}" target="_blank" rel="noopener noreferrer">${esc(val)}</a>` : esc(val);
  return `<p>${label ? `<span>${esc(label)}</span>` : ''}${v}</p>`;
}
/** 모바일 섹션 점프 (가로 스크롤) */
const jumpBar = (sections) => `<div class="jump" role="navigation" aria-label="${esc(t('jump.aria'))}">${sections.map((s, k) => `<button class="jump__btn ${k === 0 ? 'is-active' : ''}" data-action="goto" data-target="${esc(s.id)}" data-spy="${esc(s.id)}">${esc(s.title)}</button>`).join('')}</div>`;

function docLayout({ eyebrow, title, side, mobileHead = '', main }) {
  app.innerHTML = `<section class="doc"><div class="container doc__grid">
    <aside class="doc__side">
      <span class="eyebrow">${eyebrow}</span>
      <h1 class="doc__title">${esc(title)}</h1>
      ${mobileHead}
      <div class="doc__side-d">${side}</div>
    </aside>
    <div class="doc__main">${main}</div>
  </div></section>`;
}
function startSpy(sections) {
  const targets = sections.map((s) => document.getElementById(s.id)).filter(Boolean);
  S.spy = new IntersectionObserver((entries) => {
    const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
    if (vis) markSpy(vis.target.id);
  }, { rootMargin: '-20% 0px -65% 0px' });
  targets.forEach((t) => S.spy.observe(t));
}
const markSpy = (id) => $$('[data-spy]', app).forEach((b) => b.classList.toggle('is-active', b.dataset.spy === id));

/* ---------- D-10 ~ D-13 / M-10 ~ M-13 카테고리 서브페이지 ---------- */
function renderCategory(c) {
  const list = works(c.id);
  const groups = navGroups();
  const rows = [['cat.base', c.price], ['cat.period', c.period], ['cat.revision', c.revision], ['cat.rework', c.rework]].filter((r) => r[1]).map(([k, v]) => [k, t(k), tc(v)]);
  docLayout({
    eyebrow: `Works<span class="only-m-inline">&nbsp;&nbsp;/&nbsp;&nbsp;${esc(tc(c.name))}</span>`,
    title: tc(c.name),
    mobileHead: `<div class="doc__m">
      <p class="type-line">${rows.map(([k, label, v]) => esc(k === 'cat.period' ? v : `${label} ${v}`)).join(' · ')}</p>
      <button class="btn btn--outline btn--block type-cta" data-action="open-contact" data-cat="${esc(c.id)}">${esc(t('cat.cta'))}</button>
      <div class="tabs tabs--sub" role="navigation" aria-label="${esc(t('home.catAria'))}">${cats().map((x) => `<a class="tab" href="#/works/${esc(x.id)}" aria-selected="${x.id === c.id}">${tabLabel(x)}</a>`).join('')}</div>
    </div>`,
    side: `<nav class="snav" aria-label="${esc(t('home.catAria'))}">${groups.map((g) => navGroup({
        title: tc(g.name), href: `#/works/${g.cats[0].id}`,
        subs: g.cats.map((x) => ({ label: tc(x.name), href: `#/works/${x.id}`, active: x.id === c.id })),
      })).join('')}</nav>
      <dl class="type-info">${rows.map(([, label, v]) => `<div class="type-info__row"><dt>${esc(label)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      <button class="btn btn--outline btn--block type-cta" data-action="open-contact" data-cat="${esc(c.id)}">${esc(t('cat.cta'))}</button>`,
    main: list.length
      ? `<div class="grid grid--2">${list.map((w) => imageCard(w, list)).join('')}</div>`
      : `<p class="empty">${esc(t('home.empty'))}</p>`,
  });
}

/* ---------- D-02a / M-02a 안내 ---------- */
const noticeItem = (id, n) => `<div class="acc__item">
  <button class="acc__head" data-action="acc" aria-expanded="false" aria-controls="${id}"><span class="acc__title">${esc(tc(n.title))}</span>${ICON.chev}</button>
  <div class="acc__panel" id="${id}" role="region"><div class="acc__inner"><div class="acc__text rt">${richText(tc(n.body))}</div></div></div>
</div>`;

function renderInfo() {
  const I = S.C.info, secs = infoSections();
  docLayout({
    eyebrow: 'Info', title: t('info.title'),
    mobileHead: `<div class="doc__m">${jumpBar(secs)}</div>`,
    side: `<nav class="snav" aria-label="${esc(t('info.navAria'))}">${infoGroup(true)}${priceGroup(false)}</nav>${contactBlock()}`,
    main: `
      <section class="doc-sec" id="sec-spec"><h2 class="doc-sec__title">${esc(secs[0].title)}</h2>
        <dl class="rows">${I.specs.map((r) => `<div class="rows__row"><dt>${esc(tc(r.label))}</dt><dd>${esc(tc(r.value))}</dd></div>`).join('')}</dl></section>
      <section class="doc-sec" id="sec-process"><h2 class="doc-sec__title">${esc(secs[1].title)}</h2>
        <ol class="rows rows--steps">${I.process.map((p, k) => `<li class="rows__row"><span class="rows__no">${String(k + 1).padStart(2, '0')}</span><span>${esc(tc(p))}</span></li>`).join('')}</ol></section>
      <section class="doc-sec" id="sec-notice"><h2 class="doc-sec__title">${esc(secs[2].title)}</h2>
        <div class="acc acc--notice">${I.notices.map((n, k) => noticeItem(`notice-${k}`, n)).join('')}</div></section>`,
  });
  startSpy(secs);
}

/* ---------- D-02b / M-02b 가격표 ---------- */
const priceItem = (it) => {
  const [lead, ...rest] = String(tc(it.description) || '').split('\n');
  return `<div class="acc__item price">
  <button class="acc__head price__head" data-action="acc" aria-expanded="false" aria-controls="price-${esc(it.id)}">
    <span class="price__mark">P.</span><span class="price__name">${esc(tc(it.name))}</span><span class="price__val">${esc(tc(it.price))}</span>${ICON.chev}
  </button>
  <div class="acc__panel" id="price-${esc(it.id)}" role="region"><div class="acc__inner"><div class="price__ans">
    <span class="price__a">A.</span>
    <div class="price__text">${lead ? `<p class="price__lead">${esc(lead)}</p>` : `<p class="price__lead">${esc(t('price.noDesc'))}</p>`}${rest.filter(Boolean).map((l) => `<p>${esc(l)}</p>`).join('')}</div>
  </div></div></div>
</div>`;
};
const docCta = () => `
  <div class="doc-cta">
    <button class="btn btn--primary doc-cta__btn" data-action="open-contact">${esc(t('nav.contact'))} ${ICON.right}</button>
    <p class="doc-cta__note">${esc(t('price.note'))}</p>
  </div>`;
function renderPrice() {
  const secs = priceSections();
  docLayout({
    eyebrow: 'Price', title: t('price.title'),
    mobileHead: `<div class="doc__m">${jumpBar(secs.map((s) => ({ ...s, title: s.title.replace(/ than type$/, '') })))}</div>`,
    side: `<nav class="snav" aria-label="${esc(t('price.navAria'))}">${priceGroup(true)}${infoGroup(false)}</nav>${contactBlock()}`,
    main: S.C.pricing.map((g) => `
      <section class="doc-sec" id="sec-${esc(g.id)}"><h2 class="doc-sec__title">${esc(tc(g.title))}</h2>
        ${g.note ? `<p class="doc-sec__desc">${esc(tc(g.note))}</p>` : ''}
        <div class="acc acc--price">${g.items.map(priceItem).join('')}</div>
      </section>`).join('') + (sheetOn() ? `<a class="sheet-link" href="#/price-table">${esc(t('sheet.title'))} ${ICON.right}</a>` : '') + docCta(),
  });
  startSpy(secs);
}

/* ---------- 표(Table) 가격표 — #/price-table ----------
 * 3열(분류 | 항목 | 금액) 병합형 표: 같은 분류의 행은 첫 열을 rowspan으로 세로 병합.
 * 마지막 열 = 금액 → 할인 표시(취소선 원가 + 강조 금액 + Sale 뱃지). 관리자에서 공개/비공개 · 분류/행/열 편집. */
/** 셀 값: URL · 이메일 · @핸들은 링크로 */
function sheetCell(raw) {
  const v = String(raw ?? '').trim();
  if (!v) return '';
  if (/^https?:\/\/\S+$/i.test(v)) return `<a href="${esc(safeUrl(v, '#/'))}" target="_blank" rel="noopener noreferrer">${esc(v.replace(/^https?:\/\//, ''))}</a>`;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return `<a href="mailto:${esc(v)}">${esc(v)}</a>`;
  if (/^@[\w.]{2,}$/.test(v)) return `<a href="https://x.com/${esc(v.slice(1))}" target="_blank" rel="noopener noreferrer">${esc(v)}</a>`;
  return esc(tc(v));
}
const priceCell = (v, sale) => sale?.on && sale.original
  ? `<span class="ptbl__sale"><s class="ptbl__orig"><span class="sr-only">${esc(t('sheet.orig'))} </span>${esc(tc(sale.original))}</s><strong>${esc(tc(v))}</strong>${sale.badge ? `<span class="ptbl__badge">${esc(tc(sale.badge))}</span>` : ''}</span>`
  : esc(tc(v));
function renderSheet() {
  const T = S.C.priceTable, cols = T.columns, last = cols.length - 2; // cells 기준 마지막 = 금액
  app.innerHTML = `<section class="ptbl"><div class="container ptbl__wrap">
    <header class="ptbl__head">
      <span class="eyebrow">Commission Price Table</span>
      <h1 class="ptbl__title">${esc(t('price.title'))}</h1>
      ${T.noteTop ? `<p class="ptbl__note">${esc(tc(T.noteTop))}</p>` : ''}
    </header>
    <div class="ptbl__scroll" role="region" aria-label="${esc(t('sheet.title'))}" tabindex="0">
      <table class="ptbl__t">
        <thead><tr>${cols.map((c, i) => `<th scope="col" class="${i === 0 ? 'ptbl__g' : i === cols.length - 1 ? 'ptbl__num' : ''}">${esc(tc(c))}</th>`).join('')}</tr></thead>
        ${T.groups.filter((g) => g.rows.length).map((g) => `<tbody>${g.rows.map((r, ri) => `<tr>
          ${ri === 0 ? `<th scope="rowgroup" rowspan="${g.rows.length}" class="ptbl__g">${esc(tc(g.name))}</th>` : ''}
          ${r.cells.map((v, ci) => ci === last ? `<td class="ptbl__num">${priceCell(v, r.sale)}</td>` : `<td>${sheetCell(v)}</td>`).join('')}
        </tr>`).join('')}</tbody>`).join('')}
      </table>
    </div>
    <p class="ptbl__hint only-m">${esc(t('sheet.hint'))}</p>
    ${T.noteBottom ? `<p class="ptbl__note ptbl__note--b">${esc(tc(T.noteBottom))}</p>` : ''}
    ${T.contacts.some(([k, v]) => k || v) ? `<div class="ptbl__contact">
      <h2 class="ptbl__ct">Other Contact</h2>
      <dl class="ptbl__cl">${T.contacts.filter(([k, v]) => k || v).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${sheetCell(v)}</dd></div>`).join('')}</dl>
    </div>` : ''}
    ${docCta()}
  </div></section>`;
  const w = $('.ptbl__scroll', app);
  const upd = () => { w.classList.toggle('is-scroll-l', w.scrollLeft > 2); w.classList.toggle('is-scroll-r', w.scrollLeft + w.clientWidth < w.scrollWidth - 2); };
  w.addEventListener('scroll', upd, { passive: true }); upd();
}

/* ================= Work lightbox (D-06 / M-06) ================= */
function openWork(id, listIds = []) {
  let ids = listIds.filter((x) => workById(x));
  if (!ids.includes(id)) ids = [id];
  // 프레임 = 각 작업물의 대표 이미지 + 상세 이미지
  const frames = ids.flatMap((wid) => { const w = workById(wid); return [w.image, ...(w.images || [])].filter(Boolean).map((src) => ({ w, src })); });
  let k = Math.max(0, frames.findIndex((f) => f.w.id === id));
  const m = openModal({
    className: 'modal--work',
    labelledBy: 'lb-caption',
    onClose: () => { document.removeEventListener('keydown', onKey); if (/^#\/work\//.test(location.hash)) history.replaceState(null, '', '#/'); },
    html: `<div class="modal__panel lb" data-lb-bg>
      <p class="lb__count" aria-live="polite"></p>
      <button class="lb__close" data-close aria-label="${esc(t('lb.close'))}">${ICON.close}</button>
      <div class="lb__stage" data-lb-bg><div class="lb__img"></div></div>
      <p class="lb__caption" id="lb-caption"></p>
      ${frames.length > 1 ? `<button class="lb__nav lb__nav--prev" data-lb-nav="-1" aria-label="${esc(t('lb.prev'))}">${ICON32(ICON.left)}</button>
      <button class="lb__nav lb__nav--next" data-lb-nav="1" aria-label="${esc(t('lb.next'))}">${ICON32(ICON.right)}</button>` : ''}
    </div>`,
  });
  const paint = () => {
    const { w, src } = frames[k];
    m.el.querySelector('.lb__img').innerHTML = img(src, tc(w.title), 'loading="eager"');
    m.el.querySelector('.lb__count').textContent = `${k + 1} / ${frames.length}`;
    m.el.querySelector('.lb__caption').textContent = metaOf(w);
    $$('[data-lb-nav]', m.el).forEach((b) => { const d = +b.dataset.lbNav; b.disabled = k + d < 0 || k + d >= frames.length; });
  };
  const step = (d) => { const nk = k + d; if (nk < 0 || nk >= frames.length) return; k = nk; paint(); };
  const onKey = (e) => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); };
  document.addEventListener('keydown', onKey);
  m.el.addEventListener('click', (e) => {
    const nav = e.target.closest('[data-lb-nav]');
    if (nav) { step(+nav.dataset.lbNav); return; }
    if (e.target.hasAttribute('data-lb-bg') || e.target.classList.contains('lb__img')) m.close(); // 빈 배경 클릭 → 닫기
  });
  let sx = null;
  m.el.addEventListener('touchstart', (e) => { if (e.target.closest('.lb__stage')) sx = e.touches[0].clientX; }, { passive: true });
  m.el.addEventListener('touchend', (e) => { if (sx == null) return; const d = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(d) > 50) step(d < 0 ? 1 : -1); });
  paint();
}

/* ================= 이메일 문의 (D-03 모달 / M-03 바텀시트) ================= */
function openContact(catId = null) {
  const p = S.C.profile;
  const c = catId && catById(catId);
  const m = openModal({
    className: 'modal--inquiry',
    labelledBy: 'ct-title',
    onClose: () => { if (location.hash === '#/contact') history.replaceState(null, '', '#/'); },
    html: `<form class="modal__panel inq" data-contact-form novalidate>
      <span class="inq__grip" aria-hidden="true"></span>
      <div class="inq__head"><h2 class="inq__title" id="ct-title">${esc(t('inq.title'))}</h2><button type="button" class="inq__close" data-close aria-label="${esc(t('lb.close'))}">${ICON.close}</button></div>
      <p class="inq__desc"><span class="only-d-inline">${esc(t('inq.descD', { email: p.email }))}</span><span class="only-m-inline">${esc(t('inq.descM', { email: p.email }))}</span></p>
      <label class="fld"><span class="fld__label">${esc(t('inq.nick'))}</span><input class="fld__input" name="nick" maxlength="40" required autocomplete="nickname" placeholder="${esc(t('inq.nickPh'))}"></label>
      <label class="fld"><span class="fld__label">${esc(t('inq.reply'))}</span><input class="fld__input" name="reply" type="email" maxlength="120" required autocomplete="email" placeholder="client@example.com"></label>
      <label class="fld"><span class="fld__label">${esc(t('inq.type'))}</span><select class="fld__input fld__select" name="type">${S.C.categories.map((x) => `<option value="${esc(tc(x.name))}" ${c && x.id === c.id ? 'selected' : ''}>${esc(tc(x.name))}</option>`).join('')}<option value="${esc(t('inq.other'))}">${esc(t('inq.other'))}</option></select></label>
      <label class="fld"><span class="fld__label">${esc(t('inq.msg'))}</span><textarea class="fld__input fld__area" name="msg" maxlength="2000" required placeholder="${esc(t('inq.msgPh'))}"></textarea></label>
      <div class="inq__actions">
        <a class="btn btn--ghost-dark inq__mailto" href="${esc(mailto(c ? `${t('inq.subject')} ${tc(c.name)}` : t('inq.subject')))}">${esc(t('inq.mailto'))}</a>
        <button class="btn btn--primary inq__send" type="submit">${esc(t('inq.send'))}</button>
      </div>
    </form>`,
  });
  const form = m.el.querySelector('[data-contact-form]');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(form);
    const bad = [['nick', !String(f.get('nick') || '').trim()], ['reply', !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(f.get('reply') || ''))], ['msg', !String(f.get('msg') || '').trim()]];
    bad.forEach(([n, b]) => form.elements[n].classList.toggle('is-invalid', b));
    const first = bad.find((x) => x[1]);
    if (first) { form.elements[first[0]].focus(); toast(first[0] === 'reply' ? t('inq.errReply') : t('inq.errRequired'), 'error'); return; }
    const body = `■ ${t('inq.nick')}: ${f.get('nick')}\n■ ${t('inq.reply')}: ${f.get('reply')}\n■ ${t('inq.type')}: ${f.get('type')}\n■ ${t('inq.msg')}:\n${f.get('msg')}\n\n${t('inq.sample')}`;
    location.href = mailto(`${t('inq.subject')} ${f.get('type')} — ${f.get('nick')}`, body);
    m.close();
    toast(t('inq.done'), 'success', 3600);
  });
}

/* ================= Global events ================= */
document.addEventListener('click', (e) => {
  if (!e.target.closest('.lang')) closeLangMenus(); // 바깥 클릭 → 언어 메뉴 닫기
  const a = e.target.closest('[data-action]');
  if (!a) return;
  const act = a.dataset.action;
  switch (act) {
    case 'lang-toggle': setSubnav(false); setLangMenu(a, a.getAttribute('aria-expanded') !== 'true'); break;
    case 'lang-set': closeLangMenus(); switchLang(a.dataset.lang); break;
    case 'logo':
      if (S.route?.name === 'home' && (location.hash === '#/' || !location.hash)) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
      break;
    case 'goto': {
      // 같은 페이지면 해당 섹션으로 스크롤, 다른 페이지면 이동 후 스크롤
      e.preventDefault();
      const target = a.dataset.target;
      const href = a.getAttribute('href');
      setSubnav(false); closeDrawer();
      const here = href ? location.hash.replace(/\?.*$/, '') === href : true;
      if (here || !href) { setTimeout(() => scrollToId(target), drawerEl ? 180 : 0); markSpy(target); }
      else { S.pendingScroll = target; location.hash = href; }
      break;
    }
    case 'open-drawer': openDrawer(); break;
    case 'open-contact': e.preventDefault(); setSubnav(false); openContact(a.dataset.cat || null); break;
    case 'open-work': openWork(a.dataset.id, (a.dataset.list || '').split(',').filter(Boolean)); break;
    case 'tab':
      S.tab = a.dataset.tab; renderWorksBody(); a.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
      break;
    case 'acc': {
      const item = a.closest('.acc__item');
      const open = !item.classList.contains('is-open');
      $$('.acc__item.is-open', item.parentElement).forEach((x) => { x.classList.remove('is-open'); x.querySelector('.acc__head').setAttribute('aria-expanded', 'false'); });
      item.classList.toggle('is-open', open);
      a.setAttribute('aria-expanded', String(open));
      break;
    }
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (closeLangMenus(true)) return;
  if (drawerEl) { closeDrawer(); return; }
  if (!hasOpenModal()) setSubnav(false);
});
window.addEventListener('hashchange', () => route());
window.matchMedia('(min-width: 1024px)').addEventListener('change', (mq) => { if (mq.matches) closeDrawer(); });

/* ================= Boot ================= */
(async function boot() {
  try {
    const { content } = await loadContent();
    S.C = content;
  } catch (err) {
    console.error('[content] load failed', err);
    S.C = clone(DEFAULT_CONTENT);
    setTimeout(() => toast(t('load.fail'), 'error', 4000), 300);
  }
  applyLang();
  renderFooter();
  route();
})();
