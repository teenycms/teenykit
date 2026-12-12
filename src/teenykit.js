/*!
 * TeenyKit v1.0.1 — Zero-Dependency Vanilla JS UI Kit for TeenyCMS & Static Sites
 * Declarative data-teeny-* components with built-in a11y & event delegation.
 * License: Apache-2.0
 */
(() => {
  'use strict';

  const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  let uidCounter = 0;
  const uid = (p = 'tk') => `${p}-${++uidCounter}`;

  const state = {
    activeOverlay: null,
    overlayType: null,
    lastFocus: null,
    scrollLockCount: 0,
    prevOverflow: '',
    prevPaddingRight: '',
    toastStack: null,
    lightbox: null,
    gallery: [],
    galleryIndex: 0
  };

  /* --------------------------------------------------------------------------
   * Helpers: Scroll Lock & Focus Trap
   * -------------------------------------------------------------------------- */
  const lockScroll = () => {
    if (state.scrollLockCount === 0) {
      const gap = window.innerWidth - document.documentElement.clientWidth;
      state.prevOverflow = document.body.style.overflow;
      state.prevPaddingRight = document.body.style.paddingRight;
      if (gap > 0) {
        const c = parseFloat(getComputedStyle(document.body).paddingRight) || 0;
        document.body.style.paddingRight = `${c + gap}px`;
      }
      document.body.style.overflow = 'hidden';
    }
    state.scrollLockCount++;
  };

  const unlockScroll = () => {
    state.scrollLockCount = Math.max(0, state.scrollLockCount - 1);
    if (state.scrollLockCount === 0) {
      document.body.style.overflow = state.prevOverflow;
      document.body.style.paddingRight = state.prevPaddingRight;
    }
  };

  const getFocusable = (c) =>
    Array.from(c.querySelectorAll(FOCUSABLE)).filter((el) => !el.hasAttribute('hidden') && el.offsetParent !== null);

  const trapFocus = (e, c) => {
    const items = getFocusable(c);
    if (!items.length) { e.preventDefault(); c.focus(); return; }
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && (document.activeElement === first || !c.contains(document.activeElement))) {
      e.preventDefault(); last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault(); first.focus();
    }
  };

  const setExpanded = (attr, id, exp) => {
    if (!id) return;
    document.querySelectorAll(`[${attr}="${CSS.escape(id)}"]`).forEach((b) => b.setAttribute('aria-expanded', String(exp)));
  };

  /* --------------------------------------------------------------------------
   * 1. Modal & 6. Drawer (Shared Overlay Engine)
   * -------------------------------------------------------------------------- */
  const openOverlay = (id, trigger, type) => {
    const attr = type === 'drawer' ? 'data-teeny-drawer' : 'data-teeny-modal';
    const contentSel = type === 'drawer' ? '[data-teeny-drawer-panel]' : '[data-teeny-modal-content]';
    const openAttr = type === 'drawer' ? 'data-teeny-drawer-open' : 'data-teeny-open';
    const el = document.getElementById(id);
    if (!el || !el.hasAttribute(attr)) return;
    if (state.activeOverlay && state.activeOverlay !== el) closeOverlay(false);

    state.lastFocus = trigger || document.activeElement;
    state.activeOverlay = el;
    state.overlayType = type;
    el.removeAttribute('hidden');
    requestAnimationFrame(() => el.setAttribute('data-teeny-open-state', 'true'));
    lockScroll();
    setExpanded(openAttr, id, true);

    const content = el.querySelector(contentSel) || el;
    if (!content.hasAttribute('tabindex')) content.setAttribute('tabindex', '-1');
    (getFocusable(content)[0] || content).focus();
  };

  const closeOverlay = (restore = true) => {
    const el = state.activeOverlay;
    if (!el) return;
    const openAttr = state.overlayType === 'drawer' ? 'data-teeny-drawer-open' : 'data-teeny-open';
    el.removeAttribute('data-teeny-open-state');
    el.setAttribute('hidden', '');
    setExpanded(openAttr, el.id, false);
    unlockScroll();
    state.activeOverlay = null;
    state.overlayType = null;
    if (restore && state.lastFocus && typeof state.lastFocus.focus === 'function') {
      state.lastFocus.focus();
      state.lastFocus = null;
    }
  };

  const openModal = (id, trigger) => openOverlay(id, trigger, 'modal');
  const closeModal = () => closeOverlay(true);
  const openDrawer = (id, trigger) => openOverlay(id, trigger, 'drawer');
  const closeDrawer = () => closeOverlay(true);

  /* --------------------------------------------------------------------------
   * 2. Tabs
   * -------------------------------------------------------------------------- */
  const activateTab = (tab, focusTab = false, updateHash = true) => {
    const container = tab.closest('[data-teeny-tabs]');
    if (!container) return;
    const name = tab.getAttribute('data-teeny-tab');
    container.querySelectorAll('[data-teeny-tab]').forEach((t) => {
      if (t.closest('[data-teeny-tabs]') !== container) return;
      const active = t === tab;
      t.setAttribute('aria-selected', String(active));
      t.setAttribute('tabindex', active ? '0' : '-1');
    });
    container.querySelectorAll('[data-teeny-panel]').forEach((p) => {
      if (p.closest('[data-teeny-tabs]') !== container) return;
      if (p.getAttribute('data-teeny-panel') === name) p.removeAttribute('hidden');
      else p.setAttribute('hidden', '');
    });
    if (focusTab) tab.focus();
    const sync = container.getAttribute('data-teeny-tabs') === 'hash' || container.hasAttribute('data-teeny-sync-hash');
    if (updateHash && sync && name && location.hash !== `#${name}`) {
      history.replaceState(null, '', `#${name}`);
    }
  };

  const syncTabsFromHash = () => {
    const hash = location.hash.slice(1);
    if (!hash) return;
    document.querySelectorAll('[data-teeny-tabs]').forEach((c) => {
      const sync = c.getAttribute('data-teeny-tabs') === 'hash' || c.hasAttribute('data-teeny-sync-hash');
      if (!sync) return;
      const match = c.querySelector(`[data-teeny-tab="${CSS.escape(hash)}"]`);
      if (match) activateTab(match, false, false);
    });
  };

  /* --------------------------------------------------------------------------
   * 3. Toast / Notification
   * -------------------------------------------------------------------------- */
  const getToastStack = () => {
    if (state.toastStack && document.body.contains(state.toastStack)) return state.toastStack;
    const s = document.createElement('div');
    s.className = 'teeny-toast-stack';
    document.body.appendChild(s);
    state.toastStack = s;
    return s;
  };

  const toast = (message, opts = {}) => {
    if (typeof opts === 'string') opts = { type: opts };
    const type = opts.type || 'info';
    const duration = Number.isFinite(Number(opts.duration)) ? Number(opts.duration) : 3500;
    const stack = getToastStack();
    const el = document.createElement('div');
    el.className = 'teeny-toast';
    el.setAttribute('data-teeny-type', type);
    el.setAttribute('role', type === 'error' ? 'alert' : 'status');
    el.setAttribute('aria-live', type === 'error' ? 'assertive' : 'polite');

    const span = document.createElement('span');
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'teeny-toast-close';
    closeBtn.setAttribute('aria-label', 'Close notification');
    closeBtn.textContent = '\u00d7';

    el.append(span, closeBtn);
    stack.appendChild(el);
    // Fill the message only after the live region is connected and empty, so screen readers announce it.
    requestAnimationFrame(() => { span.textContent = message; el.setAttribute('data-teeny-visible', 'true'); });

    let timer = null, remaining = duration, start = Date.now();
    const dismiss = () => { clearTimeout(timer); el.removeAttribute('data-teeny-visible'); setTimeout(() => el.remove(), 200); };
    const startTimer = () => { if (duration > 0) { start = Date.now(); timer = setTimeout(dismiss, remaining); } };
    const pauseTimer = () => { if (duration > 0) { clearTimeout(timer); remaining = Math.max(0, remaining - (Date.now() - start)); } };

    closeBtn.addEventListener('click', dismiss);
    el.addEventListener('mouseenter', pauseTimer);
    el.addEventListener('mouseleave', startTimer);
    el.addEventListener('focusin', pauseTimer);
    el.addEventListener('focusout', startTimer);
    startTimer();
    return { dismiss };
  };

  /* --------------------------------------------------------------------------
   * 4. Lightbox / Image Viewer
   * -------------------------------------------------------------------------- */
  const ensureLightbox = () => {
    if (state.lightbox && document.body.contains(state.lightbox)) return state.lightbox;
    const lb = document.createElement('div');
    lb.className = 'teeny-lightbox';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'Image viewer');
    lb.setAttribute('hidden', '');
    lb.setAttribute('tabindex', '-1');
    lb.innerHTML =
      '<button type="button" class="teeny-lightbox-btn teeny-lightbox-close" aria-label="Close image viewer">\u00d7</button>' +
      '<button type="button" class="teeny-lightbox-btn teeny-lightbox-prev" aria-label="Previous image">\u2039</button>' +
      '<div class="teeny-lightbox-stage"><img class="teeny-lightbox-img" alt=""></div>' +
      '<p class="teeny-lightbox-caption"></p>' +
      '<button type="button" class="teeny-lightbox-btn teeny-lightbox-next" aria-label="Next image">\u203a</button>';
    lb.addEventListener('click', (e) => {
      if (e.target === lb || e.target.closest('.teeny-lightbox-close')) closeLightbox();
      else if (e.target.closest('.teeny-lightbox-prev')) stepLightbox(-1);
      else if (e.target.closest('.teeny-lightbox-next')) stepLightbox(1);
    });
    document.body.appendChild(lb);
    state.lightbox = lb;
    return lb;
  };

  const getLightboxSource = (el) => {
    const img = el.tagName === 'IMG' ? el : el.querySelector('img');
    return {
      src: el.getAttribute('href') || el.getAttribute('data-src') || (img && img.src) || '',
      caption: el.getAttribute('data-caption') || (img && img.getAttribute('alt')) || el.getAttribute('alt') || ''
    };
  };

  const renderLightbox = () => {
    const lb = ensureLightbox();
    const item = state.gallery[state.galleryIndex];
    if (!item) return;
    const imgEl = lb.querySelector('.teeny-lightbox-img');
    imgEl.src = item.src;
    imgEl.alt = item.caption || 'Preview image';
    lb.querySelector('.teeny-lightbox-caption').textContent = item.caption;
    const multi = state.gallery.length > 1;
    lb.querySelector('.teeny-lightbox-prev').hidden = !multi;
    lb.querySelector('.teeny-lightbox-next').hidden = !multi;
    if (multi) {
      const next = state.gallery[(state.galleryIndex + 1) % state.gallery.length];
      if (next && next.src) new Image().src = next.src;
    }
  };

  const stepLightbox = (d) => {
    if (state.gallery.length <= 1) return;
    state.galleryIndex = (state.galleryIndex + d + state.gallery.length) % state.gallery.length;
    renderLightbox();
  };

  const openLightbox = (trigger) => {
    const group = trigger.getAttribute('data-teeny-lightbox');
    const items = group ? Array.from(document.querySelectorAll(`[data-teeny-lightbox="${CSS.escape(group)}"]`)) : [trigger];
    state.gallery = items.map(getLightboxSource).filter((x) => x.src);
    state.galleryIndex = Math.max(0, items.indexOf(trigger));
    state.lastFocus = trigger;
    const lb = ensureLightbox();
    renderLightbox();
    lb.removeAttribute('hidden');
    requestAnimationFrame(() => lb.setAttribute('data-teeny-open-state', 'true'));
    lockScroll();
    lb.querySelector('.teeny-lightbox-close').focus();
  };

  const closeLightbox = () => {
    const lb = state.lightbox;
    if (!lb || lb.hasAttribute('hidden')) return;
    lb.removeAttribute('data-teeny-open-state');
    lb.setAttribute('hidden', '');
    unlockScroll();
    if (state.lastFocus && typeof state.lastFocus.focus === 'function') {
      state.lastFocus.focus();
      state.lastFocus = null;
    }
  };

  /* --------------------------------------------------------------------------
   * 5. Accordion, 7. Dropdown, 8. Copy, 9. Alert, 10. Filter, 11. Scroll, 12. Count
   * -------------------------------------------------------------------------- */
  const toggleAccordion = (trigger) => {
    const panelId = trigger.getAttribute('aria-controls');
    const panel = panelId ? document.getElementById(panelId) : trigger.nextElementSibling;
    if (!panel) return;
    const willOpen = trigger.getAttribute('aria-expanded') !== 'true';
    const root = trigger.closest('[data-teeny-accordion]');
    if (willOpen && root && root.hasAttribute('data-teeny-single')) {
      root.querySelectorAll('[data-teeny-accordion-trigger]').forEach((t) => {
        if (t !== trigger) {
          t.setAttribute('aria-expanded', 'false');
          const p = document.getElementById(t.getAttribute('aria-controls') || '');
          if (p) p.setAttribute('hidden', '');
        }
      });
    }
    trigger.setAttribute('aria-expanded', String(willOpen));
    if (willOpen) panel.removeAttribute('hidden'); else panel.setAttribute('hidden', '');
  };

  const closeDropdowns = (except = null) => {
    document.querySelectorAll('[data-teeny-dropdown]').forEach((dd) => {
      if (dd === except) return;
      const trig = dd.querySelector('[data-teeny-dropdown-trigger]');
      const menu = dd.querySelector('[data-teeny-dropdown-menu]');
      if (trig) trig.setAttribute('aria-expanded', 'false');
      if (menu) menu.setAttribute('hidden', '');
    });
  };

  const toggleDropdown = (trigger) => {
    const dd = trigger.closest('[data-teeny-dropdown]');
    if (!dd) return;
    const menu = dd.querySelector('[data-teeny-dropdown-menu]');
    if (!menu) return;
    const willOpen = menu.hasAttribute('hidden');
    closeDropdowns(willOpen ? dd : null);
    trigger.setAttribute('aria-expanded', String(willOpen));
    if (willOpen) {
      menu.removeAttribute('hidden');
      const first = menu.querySelector('a,button');
      if (first) first.focus();
    } else {
      menu.setAttribute('hidden', '');
    }
  };

  const handleCopy = async (btn) => {
    const sel = btn.getAttribute('data-teeny-copy-target');
    const el = sel ? document.querySelector(sel) : null;
    const text = el ? el.textContent : btn.getAttribute('data-teeny-copy') || '';
    if (!text) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(text);
      else {
        const ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
      }
      const orig = btn.dataset.teenyOrigLabel || btn.textContent;
      btn.dataset.teenyOrigLabel = orig;
      btn.textContent = btn.getAttribute('data-teeny-copied') || 'Copied!';
      clearTimeout(btn._copyTimer);
      btn._copyTimer = setTimeout(() => { btn.textContent = orig; }, 1600);
    } catch {
      toast('Unable to copy to clipboard.', { type: 'error' });
    }
  };

  const dismissAlert = (btn) => {
    const alertEl = btn.closest('[data-teeny-alert]');
    if (!alertEl) return;
    alertEl.setAttribute('hidden', '');
    const key = alertEl.getAttribute('data-teeny-persist');
    if (key) {
      try { localStorage.setItem(`teeny-alert-${key}`, '1'); } catch {}
    }
  };

  const runFilter = (input) => {
    const sel = input.getAttribute('data-teeny-filter');
    const list = sel ? document.querySelector(sel) : null;
    if (!list) return;
    const q = input.value.trim().toLowerCase();
    const items = list.querySelectorAll('[data-teeny-filter-item]');
    let shown = 0;
    items.forEach((item) => {
      const hay = `${item.getAttribute('data-keywords') || ''} ${item.textContent}`.toLowerCase();
      const match = !q || hay.includes(q);
      if (match) { item.removeAttribute('hidden'); shown++; }
      else item.setAttribute('hidden', '');
    });
    const statusSel = input.getAttribute('data-teeny-filter-status');
    const statusEl = statusSel ? document.querySelector(statusSel) : null;
    if (statusEl) statusEl.textContent = `${shown} of ${items.length} shown`;
  };

  const updateCount = (field) => {
    const outSel = field.getAttribute('data-teeny-count');
    const out = outSel ? document.querySelector(outSel) : null;
    if (!out) return;
    const max = field.getAttribute('maxlength');
    const len = field.value.length;
    out.textContent = max ? `${len} / ${max}` : `${len} chars`;
  };

  const updateScrollWidgets = () => {
    const y = window.scrollY || document.documentElement.scrollTop;
    const h = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = h > 0 ? Math.min(1, Math.max(0, y / h)) : 0;
    document.querySelectorAll('[data-teeny-progress]').forEach((bar) => {
      bar.style.transform = `scaleX(${ratio})`;
    });
    document.querySelectorAll('[data-teeny-top]').forEach((btn) => {
      if (y > 240) btn.setAttribute('data-teeny-visible', 'true');
      else btn.removeAttribute('data-teeny-visible');
    });
  };

  /* --------------------------------------------------------------------------
   * ARIA Initialization Scan
   * -------------------------------------------------------------------------- */
  const init = (root = document) => {
    // Modals & Drawers
    root.querySelectorAll('[data-teeny-modal],[data-teeny-drawer]').forEach((el) => {
      if (!el.id) el.id = uid(el.hasAttribute('data-teeny-drawer') ? 'drawer' : 'modal');
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      if (!el.hasAttribute('aria-labelledby') && !el.hasAttribute('aria-label')) {
        const h = el.querySelector('h1,h2,h3,h4,h5,h6');
        if (h) { if (!h.id) h.id = uid('title'); el.setAttribute('aria-labelledby', h.id); }
      }
    });

    root.querySelectorAll('[data-teeny-open],[data-teeny-drawer-open]').forEach((b) => {
      const target = b.getAttribute('data-teeny-open') || b.getAttribute('data-teeny-drawer-open');
      if (target) {
        b.setAttribute('aria-controls', target);
        const m = document.getElementById(target);
        b.setAttribute('aria-expanded', String(Boolean(m && !m.hasAttribute('hidden'))));
      }
    });

    // Tabs
    root.querySelectorAll('[data-teeny-tabs]').forEach((c) => {
      const tl = c.querySelector('[data-teeny-tablist]');
      if (tl) tl.setAttribute('role', 'tablist');
      const tabs = Array.from(c.querySelectorAll('[data-teeny-tab]')).filter((t) => t.closest('[data-teeny-tabs]') === c);
      const panels = Array.from(c.querySelectorAll('[data-teeny-panel]')).filter((p) => p.closest('[data-teeny-tabs]') === c);
      const active = tabs.find((t) => t.getAttribute('aria-selected') === 'true') || tabs[0];
      tabs.forEach((t) => {
        if (!t.id) t.id = uid('tab');
        t.setAttribute('role', 'tab');
        const p = panels.find((x) => x.getAttribute('data-teeny-panel') === t.getAttribute('data-teeny-tab'));
        if (p) { if (!p.id) p.id = uid('panel'); p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', t.id); t.setAttribute('aria-controls', p.id); }
      });
      if (active) activateTab(active, false, false);
    });

    // Accordions
    root.querySelectorAll('[data-teeny-accordion-trigger]').forEach((t) => {
      if (!t.id) t.id = uid('acc-btn');
      const p = t.getAttribute('aria-controls') ? document.getElementById(t.getAttribute('aria-controls')) : t.nextElementSibling;
      if (p && p.hasAttribute('data-teeny-accordion-panel')) {
        if (!p.id) p.id = uid('acc-p');
        t.setAttribute('aria-controls', p.id);
        p.setAttribute('aria-labelledby', t.id);
        const open = t.getAttribute('aria-expanded') === 'true' || !p.hasAttribute('hidden');
        t.setAttribute('aria-expanded', String(open));
        if (!open) p.setAttribute('hidden', '');
      }
    });

    // Dropdowns
    root.querySelectorAll('[data-teeny-dropdown]').forEach((dd) => {
      const trig = dd.querySelector('[data-teeny-dropdown-trigger]');
      const menu = dd.querySelector('[data-teeny-dropdown-menu]');
      if (trig && menu) {
        if (!menu.id) menu.id = uid('menu');
        trig.setAttribute('aria-haspopup', 'menu');
        trig.setAttribute('aria-controls', menu.id);
        trig.setAttribute('aria-expanded', String(!menu.hasAttribute('hidden')));
        menu.setAttribute('role', 'menu');
        menu.querySelectorAll('a,button').forEach((item) => item.setAttribute('role', 'menuitem'));
      }
    });

    // Alerts
    root.querySelectorAll('[data-teeny-alert]').forEach((al) => {
      if (!al.hasAttribute('role')) al.setAttribute('role', 'region');
      const key = al.getAttribute('data-teeny-persist');
      if (key) {
        try { if (localStorage.getItem(`teeny-alert-${key}`) === '1') al.setAttribute('hidden', ''); } catch {}
      }
    });

    // Counters & Progress
    root.querySelectorAll('[data-teeny-count]').forEach(updateCount);
    root.querySelectorAll('[data-teeny-progress]').forEach((bar) => bar.setAttribute('aria-hidden', 'true'));
    syncTabsFromHash();
    updateScrollWidgets();
  };

  /* --------------------------------------------------------------------------
   * Document-Level Event Delegation
   * -------------------------------------------------------------------------- */
  document.addEventListener('click', (e) => {
    const openBtn = e.target.closest('[data-teeny-open]');
    if (openBtn) { e.preventDefault(); openModal(openBtn.getAttribute('data-teeny-open'), openBtn); return; }

    const drawerBtn = e.target.closest('[data-teeny-drawer-open]');
    if (drawerBtn) { e.preventDefault(); openDrawer(drawerBtn.getAttribute('data-teeny-drawer-open'), drawerBtn); return; }

    const closeBtn = e.target.closest('[data-teeny-close],[data-teeny-drawer-close]');
    if (closeBtn) { e.preventDefault(); closeOverlay(true); return; }

    if (state.activeOverlay && e.target === state.activeOverlay) { closeOverlay(true); return; }

    const tabBtn = e.target.closest('[data-teeny-tab]');
    if (tabBtn) { activateTab(tabBtn, false, true); return; }

    const toastBtn = e.target.closest('[data-teeny-toast]');
    if (toastBtn) {
      toast(toastBtn.getAttribute('data-teeny-toast'), {
        type: toastBtn.getAttribute('data-teeny-type') || 'info',
        duration: toastBtn.getAttribute('data-teeny-duration') || 3500
      });
    }

    const lbTrigger = e.target.closest('[data-teeny-lightbox]');
    if (lbTrigger) { e.preventDefault(); openLightbox(lbTrigger); return; }

    const accBtn = e.target.closest('[data-teeny-accordion-trigger]');
    if (accBtn) { toggleAccordion(accBtn); return; }

    const ddTrig = e.target.closest('[data-teeny-dropdown-trigger]');
    if (ddTrig) { e.preventDefault(); toggleDropdown(ddTrig); return; }
    if (!e.target.closest('[data-teeny-dropdown]')) closeDropdowns();

    const dismissBtn = e.target.closest('[data-teeny-dismiss]');
    if (dismissBtn) { dismissAlert(dismissBtn); return; }

    const topBtn = e.target.closest('[data-teeny-top]');
    if (topBtn) {
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      return;
    }

    const copyBtn = e.target.closest('[data-teeny-copy],[data-teeny-copy-target]');
    if (copyBtn) { handleCopy(copyBtn); }
  });

  document.addEventListener('input', (e) => {
    if (e.target.matches('[data-teeny-filter]')) runFilter(e.target);
    if (e.target.matches('[data-teeny-count]')) updateCount(e.target);
  });

  document.addEventListener('keydown', (e) => {
    const lbOpen = state.lightbox && !state.lightbox.hasAttribute('hidden');
    if (e.key === 'Escape') {
      if (lbOpen) closeLightbox();
      else if (state.activeOverlay) closeOverlay(true);
      else {
        // Close any open dropdown and return focus to its trigger (WAI-ARIA menu pattern).
        const openMenu = document.querySelector('[data-teeny-dropdown] [data-teeny-dropdown-menu]:not([hidden])');
        const dd = openMenu ? openMenu.closest('[data-teeny-dropdown]') : null;
        closeDropdowns();
        const trig = dd && dd.querySelector('[data-teeny-dropdown-trigger]');
        if (trig) trig.focus();
      }
      return;
    }

    if (e.key === 'Tab') {
      if (lbOpen) trapFocus(e, state.lightbox);
      else if (state.activeOverlay) {
        const sel = state.overlayType === 'drawer' ? '[data-teeny-drawer-panel]' : '[data-teeny-modal-content]';
        trapFocus(e, state.activeOverlay.querySelector(sel) || state.activeOverlay);
      }
      return;
    }

    if (lbOpen) {
      if (e.key === 'ArrowLeft') stepLightbox(-1);
      else if (e.key === 'ArrowRight') stepLightbox(1);
      return;
    }

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      const target = document.querySelector('[data-teeny-filter][data-teeny-shortcut="k"]');
      if (target) { e.preventDefault(); target.focus(); }
      return;
    }

    const tab = e.target.closest('[data-teeny-tab]');
    if (tab) {
      const c = tab.closest('[data-teeny-tabs]');
      if (!c) return;
      const tabs = Array.from(c.querySelectorAll('[data-teeny-tab]')).filter((t) => t.closest('[data-teeny-tabs]') === c);
      const idx = tabs.indexOf(tab);
      let next = -1;
      if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = tabs.length - 1;
      if (next !== -1) { e.preventDefault(); activateTab(tabs[next], true, true); }
      return;
    }

    const ddMenu = e.target.closest('[data-teeny-dropdown-menu]');
    if (ddMenu) {
      const items = Array.from(ddMenu.querySelectorAll('a,button'));
      const idx = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); items[(idx + 1) % items.length]?.focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); items[(idx - 1 + items.length) % items.length]?.focus(); }
      return;
    }

    const acc = e.target.closest('[data-teeny-accordion-trigger]');
    if (acc) {
      const root = acc.closest('[data-teeny-accordion]');
      if (!root) return;
      const triggers = Array.from(root.querySelectorAll('[data-teeny-accordion-trigger]'));
      const idx = triggers.indexOf(acc);
      let next = -1;
      if (e.key === 'ArrowDown') next = (idx + 1) % triggers.length;
      else if (e.key === 'ArrowUp') next = (idx - 1 + triggers.length) % triggers.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = triggers.length - 1;
      if (next !== -1) { e.preventDefault(); triggers[next].focus(); }
    }
  });

  // Close an open dropdown when focus leaves it (e.g. tabbing out).
  document.addEventListener('focusin', (e) => {
    const openMenu = document.querySelector('[data-teeny-dropdown-menu]:not([hidden])');
    if (openMenu && !e.target.closest('[data-teeny-dropdown]')) closeDropdowns();
  });

  window.addEventListener('hashchange', syncTabsFromHash);
  window.addEventListener('scroll', updateScrollWidgets, { passive: true });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => init());
  else init();

  window.teenykit = window.TeenyKit = { init, openModal, closeModal, openDrawer, closeDrawer, toast, closeLightbox };
})();
