export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const clone = (o) => JSON.parse(JSON.stringify(o));
export const uid = (p = 'id') => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** http(s) · mailto · 상대경로 · data:image 만 허용 */
export function safeUrl(u, fallback = '') {
  const s = String(u ?? '').trim();
  if (!s) return fallback;
  if (/^(https?:|mailto:)/i.test(s)) return s;
  if (/^data:image\//i.test(s)) return s;
  if (/^[a-z][a-z0-9+.-]*:/i.test(s)) return fallback; // javascript: 등 차단
  return s;
}

export const ICON = {
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m15 5-7 7 7 7"/></svg>',
  right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m9 5 7 7-7 7"/></svg>',
  chev: '<svg class="acc__chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m6 9 6 6 6-6"/></svg>',
  arrowUpRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 17 17 7M8 7h9v9"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14"/><path d="m3 6 9 7 9-7"/></svg>',
  chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 5h16v11H9l-5 4z"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="9" y="9" width="11" height="11"/><path d="M5 15V4h11"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="11" width="14" height="10"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m6 15 6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m6 9 6 6 6-6"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 5v14M5 12h14"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 16V4m-5 5 5-5 5 5M4 20h16"/></svg>',
};

/* ---------- Toast ---------- */
export function toast(message, type = 'success', ms = 2600, action = null) {
  let stack = $('.toast-stack');
  if (!stack) {
    stack = document.createElement('div');
    stack.className = 'toast-stack';
    stack.setAttribute('role', 'status');
    stack.setAttribute('aria-live', 'polite');
    document.body.appendChild(stack);
  }
  const t = document.createElement('div');
  t.className = `toast toast--${type}`;
  const msg = document.createElement('span'); msg.textContent = message; t.appendChild(msg);
  if (action?.href) {
    const a = document.createElement('a');
    a.className = 'toast__action'; a.href = action.href; a.textContent = action.label;
    if (action.newTab) { a.target = '_blank'; a.rel = 'noopener'; }
    t.appendChild(a); t.classList.add('has-action'); ms = Math.max(ms, 4500);
  }
  stack.appendChild(t);
  setTimeout(() => { t.classList.add('is-leaving'); setTimeout(() => t.remove(), 220); }, ms);
}

/* ---------- Scroll lock (중첩 대응) ---------- */
let lockCount = 0;
export function lockScroll() { lockCount++; document.body.classList.add('is-locked'); }
export function unlockScroll() { lockCount = Math.max(0, lockCount - 1); if (!lockCount) document.body.classList.remove('is-locked'); }

/* ---------- Modal ---------- */
/**
 * openModal({ html, className, onClose, labelledBy }) → { el, close }
 * 닫기: [data-close] 클릭 · 배경(scrim) 클릭 · ESC
 */
const modalStack = [];
export function openModal({ html, className = '', onClose, labelledBy } = {}) {
  const prevFocus = document.activeElement;
  const el = document.createElement('div');
  el.className = `modal ${className}`;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  if (labelledBy) el.setAttribute('aria-labelledby', labelledBy);
  el.innerHTML = `<div class="modal__scrim" data-close></div>${html}`;
  document.body.appendChild(el);
  lockScroll();
  let closed = false;
  const api = {
    el,
    close(reason) {
      if (closed) return;
      closed = true;
      el.classList.add('is-closing');
      const i = modalStack.indexOf(api); if (i > -1) modalStack.splice(i, 1);
      setTimeout(() => { el.remove(); unlockScroll(); prevFocus?.focus?.({ preventScroll: true }); onClose?.(reason); }, 150);
    },
  };
  el.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) { e.preventDefault(); api.close('dismiss'); } });
  modalStack.push(api);
  requestAnimationFrame(() => (el.querySelector('[autofocus]') || el.querySelector('.modal__panel button, .modal__panel a, .modal__panel input'))?.focus({ preventScroll: true }));
  return api;
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && modalStack.length) { e.preventDefault(); modalStack[modalStack.length - 1].close('esc'); }
  if (e.key === 'Tab' && modalStack.length) { // focus trap
    const root = modalStack[modalStack.length - 1].el;
    const f = $$('button:not(:disabled), a[href], input:not(:disabled), select, textarea, [tabindex="0"]', root).filter((n) => n.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});
export const hasOpenModal = () => modalStack.length > 0;

/** confirm 대체 — Promise<boolean> */
export function confirmDialog({ title, message, okText = '확인', danger = false }) {
  return new Promise((resolve) => {
    let result = false;
    const m = openModal({
      labelledBy: 'cfm-title',
      onClose: () => resolve(result),
      html: `<div class="modal__panel" style="max-width:420px">
        <div class="modal__head"><h2 id="cfm-title" class="t-h2">${esc(title)}</h2></div>
        <div class="modal__body t-small">${esc(message)}</div>
        <div class="modal__foot">
          <button class="btn btn--line" data-close>취소</button>
          <button class="btn ${danger ? 'btn--danger' : 'btn--primary'}" data-ok autofocus>${esc(okText)}</button>
        </div></div>`,
    });
    m.el.querySelector('[data-ok]').addEventListener('click', () => { result = true; m.close('ok'); });
  });
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch {}
    ta.remove(); return ok;
  }
}

/** 이미지 리사이즈 → Blob (JPEG/PNG 유지) */
export function resizeImage(file, maxSize = 2000, quality = 0.88) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      const type = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      c.toBlob((b) => (b ? resolve(b) : reject(new Error('이미지 변환 실패'))), type, quality);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('이미지를 읽을 수 없습니다')); };
    img.src = url;
  });
}

export const blobToDataURL = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });

/**
 * 안내문 서식 → 안전한 HTML
 * **굵게**  *기울임*  __밑줄__  [텍스트](https://링크)  줄 앞 "• " 또는 "- " 목록, "1. " 번호, "## " 소제목
 */
export function richText(src = '') {
  const inline = (t) => esc(t)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (m, a, u) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${a}</a>`)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/__(.+?)__/g, '<u>$1</u>')
    .replace(/(^|[^*])\*([^*\s][^*]*?)\*/g, '$1<em>$2</em>');
  const out = []; let list = null;
  const flush = () => { if (list) { out.push(`<${list.tag}>${list.items.map((i) => `<li>${i}</li>`).join('')}</${list.tag}>`); list = null; } };
  for (const line of String(src).split('\n')) {
    let m;
    if ((m = line.match(/^\s*(?:•|-)\s+(.*)$/))) { if (list?.tag !== 'ul') { flush(); list = { tag: 'ul', items: [] }; } list.items.push(inline(m[1])); continue; }
    if ((m = line.match(/^\s*\d+[.)]\s+(.*)$/))) { if (list?.tag !== 'ol') { flush(); list = { tag: 'ol', items: [] }; } list.items.push(inline(m[1])); continue; }
    flush();
    if ((m = line.match(/^##\s+(.*)$/))) out.push(`<strong class="rt-h">${inline(m[1])}</strong>`);
    else if (line.trim()) out.push(`<span class="rt-p">${inline(line)}</span>`);
  }
  flush();
  return out.join('');
}
