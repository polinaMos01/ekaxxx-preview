/* ==========================================================================
   EKAXXX — Stage 1 Interactive UI (Pure Vanilla JS, zero jQuery conflicts)
   ========================================================================== */
(function () {
  'use strict';

  const qs = (sel, root = document) => root.querySelector(sel);
  const qsa = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* 1. Toast helper */
  let toastTimer = null;
  function showToast(message) {
    let toast = qs('#appToast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'appToast';
      toast.className = 'toast';
      toast.setAttribute('role', 'status');
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2200);
  }

  /* 2. Favorites state (persisted in localStorage) */
  const FAV_KEY = 'ekaxxx_favorites_v1';
  function getFavs() {
    try {
      return JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
    } catch (_) {
      return [];
    }
  }
  function saveFavs(list) {
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify(list));
    } catch (_) {}
  }
  function syncFavUI() {
    const favs = getFavs();
    qsa('[data-fav-count]').forEach((badge) => {
      badge.textContent = String(favs.length);
      badge.setAttribute('data-count', String(favs.length));
    });
    qsa('[data-fav-id]').forEach((btn) => {
      const id = btn.getAttribute('data-fav-id');
      btn.classList.toggle('is-active', favs.includes(id));
    });
  }

  document.addEventListener('click', (e) => {
    const favBtn = e.target.closest('[data-fav-id]');
    if (favBtn) {
      e.preventDefault();
      e.stopPropagation();
      const id = favBtn.getAttribute('data-fav-id');
      const favs = getFavs();
      const idx = favs.indexOf(id);
      if (idx >= 0) {
        favs.splice(idx, 1);
        showToast('Убрано из избранного');
      } else {
        favs.push(id);
        showToast('Добавлено в избранное');
      }
      saveFavs(favs);
      syncFavUI();
      favBtn.classList.remove('is-pop');
      void favBtn.offsetWidth;
      favBtn.classList.add('is-pop');
    }
  });

  /* 3. Modals & Auth Tabs + Captcha generator */
  function lockBody(locked) {
    document.body.classList.toggle('is-locked', locked);
  }

  function openModal(id, tab) {
    const modal = document.getElementById(id);
    if (!modal) return;
    closeAllDrawers();
    qsa('.modal-backdrop.is-open').forEach((m) => m.classList.remove('is-open'));
    modal.classList.add('is-open');
    lockBody(true);
    if (tab) {
      switchAuthTab(modal, tab);
    } else {
      requestAnimationFrame(() => positionAuthIndicator(modal));
    }
  }

  function closeModal(modal) {
    if (!modal) return;
    modal.classList.remove('is-open');
    if (!qs('.modal-backdrop.is-open') && !qs('.drawer.is-open')) {
      lockBody(false);
    }
  }

  function positionAuthIndicator(container, instant = false) {
    const tabsWrap = qs('.auth-tabs', container);
    if (!tabsWrap) return;
    let bar = qs('.auth-tabs__indicator', tabsWrap);
    if (!bar) {
      bar = document.createElement('span');
      bar.className = 'auth-tabs__indicator';
      bar.setAttribute('aria-hidden', 'true');
      tabsWrap.appendChild(bar);
      instant = true;
    }
    const active = qs('.auth-tab.is-active', tabsWrap);
    if (!active || active.offsetWidth === 0) {
      bar.style.opacity = '0';
      return;
    }
    const left = active.offsetLeft;
    const width = active.offsetWidth;
    if (instant) bar.style.transition = 'none';
    bar.style.opacity = '1';
    bar.style.width = `${width}px`;
    bar.style.transform = `translateX(${left}px)`;
    if (instant) {
      void bar.offsetWidth;
      bar.style.transition = '';
    }
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      qsa('.auth-card').forEach((card) => positionAuthIndicator(card, true));
    });
  }

  function switchAuthTab(container, tabName) {
    qsa('[data-auth-tab]', container).forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-auth-tab') === tabName);
    });
    qsa('[data-auth-pane]', container).forEach((pane) => {
      pane.classList.toggle('is-active', pane.getAttribute('data-auth-pane') === tabName);
    });
    requestAnimationFrame(() => positionAuthIndicator(container));
  }

  function generateCaptchaCode() {
    const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    let out = '';
    for (let i = 0; i < 5; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
  }

  function initCaptchas() {
    qsa('[data-captcha]').forEach((box) => {
      const plate = qs('[data-captcha-code]', box);
      if (plate && !plate.textContent.trim()) {
        plate.textContent = generateCaptchaCode();
      }
    });
  }

  document.addEventListener('click', (e) => {
    const openBtn = e.target.closest('[data-modal-open]');
    if (openBtn) {
      e.preventDefault();
      openModal(openBtn.getAttribute('data-modal-open'), openBtn.getAttribute('data-modal-tab'));
      return;
    }

    const closeBtn = e.target.closest('[data-modal-close]');
    if (closeBtn) {
      e.preventDefault();
      closeModal(closeBtn.closest('.modal-backdrop'));
      return;
    }

    if (e.target.classList.contains('modal-backdrop')) {
      closeModal(e.target);
      return;
    }

    const tabBtn = e.target.closest('[data-auth-tab]');
    if (tabBtn) {
      e.preventDefault();
      const scope = tabBtn.closest('.auth-card') || document;
      switchAuthTab(scope, tabBtn.getAttribute('data-auth-tab'));
      return;
    }

    const refreshBtn = e.target.closest('[data-captcha-refresh]');
    if (refreshBtn) {
      e.preventDefault();
      const box = refreshBtn.closest('[data-captcha]');
      const plate = box ? qs('[data-captcha-code]', box) : null;
      if (plate) plate.textContent = generateCaptchaCode();
      refreshBtn.classList.remove('is-spinning');
      void refreshBtn.offsetWidth;
      refreshBtn.classList.add('is-spinning');
      return;
    }

    const pwdBtn = e.target.closest('[data-pwd-toggle]');
    if (pwdBtn) {
      e.preventDefault();
      const inp = qs('input', pwdBtn.parentElement);
      if (inp) {
        const show = inp.type === 'password';
        inp.type = show ? 'text' : 'password';
        pwdBtn.classList.toggle('is-shown', show);
        pwdBtn.setAttribute('aria-label', show ? 'Скрыть пароль' : 'Показать пароль');
        pwdBtn.innerHTML = show
          ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 3L21 21M10.6 10.6A2.9 2.9 0 0 0 13.4 13.4M9.4 5.8A9.8 9.8 0 0 1 12 5.5C16 5.5 19.4 7.8 21.5 12C20.7 13.6 19.6 15 18.2 16M6.2 7.8C4.6 8.9 3.4 10.3 2.5 12C4.6 16.2 8 18.5 12 18.5C13.6 18.5 15.1 18.1 16.4 17.4" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>'
          : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M2.5 12C4.6 7.8 8 5.5 12 5.5C16 5.5 19.4 7.8 21.5 12C19.4 16.2 16 18.5 12 18.5C8 18.5 4.6 16.2 2.5 12Z" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="1.75"/></svg>';
      }
    }
  });

  /* Form validation demo (Login / Register / Forgot / Review / Report / All LK Forms) */
  document.addEventListener('submit', (e) => {
    const form = e.target.closest('[data-demo-form]');
    if (!form) return;
    e.preventDefault();
    const status = qs('.form-status', form);
    if (status) {
      status.className = 'form-status';
      status.textContent = '';
    }
    const captchaBox = qs('[data-captcha]', form);
    if (captchaBox) {
      const expected = qs('[data-captcha-code]', captchaBox).textContent.trim().toUpperCase();
      const actual = (qs('[data-captcha-input]', captchaBox).value || '').trim().toUpperCase();
      if (actual !== expected) {
        showToast('Неверный код с картинки. Проверьте символы капчи.');
        return;
      }
    }
    const pwd1 = qs('input[name="password1"], input[name="password"]', form);
    const pwd2 = qs('input[name="password2"], input[name="password_confirm"]', form);
    if (pwd1 && pwd2 && pwd1.value !== pwd2.value) {
      showToast('Пароли не совпадают.');
      return;
    }
    const msg = form.getAttribute('data-success-msg') || 'Готово! Данные сохранены.';
    const modal = form.closest('.modal-backdrop');
    if (modal) closeModal(modal);
    showToast(msg);
  });

  /* 4. Slide-out Drawers (Mobile Filter Drawer + Menu Drawer) */
  const drawerBackdrop = qs('#drawerBackdrop');

  function openDrawer(id) {
    const drawer = document.getElementById(id);
    if (!drawer) return;
    qsa('.drawer.is-open').forEach((d) => d.classList.remove('is-open'));
    drawer.classList.add('is-open');
    if (drawerBackdrop) drawerBackdrop.classList.add('is-open');
    lockBody(true);
  }

  function closeAllDrawers() {
    qsa('.drawer.is-open').forEach((d) => d.classList.remove('is-open'));
    if (drawerBackdrop) drawerBackdrop.classList.remove('is-open');
    if (!qs('.modal-backdrop.is-open')) lockBody(false);
  }

  document.addEventListener('click', (e) => {
    const dOpen = e.target.closest('[data-drawer-open]');
    if (dOpen) {
      e.preventDefault();
      openDrawer(dOpen.getAttribute('data-drawer-open'));
      return;
    }
    if (e.target.closest('[data-drawer-close]') || e.target === drawerBackdrop) {
      closeAllDrawers();
      return;
    }
    const jumpBtn = e.target.closest('[data-drawer-jump]');
    if (jumpBtn) {
      const drawer = jumpBtn.closest('.drawer');
      qsa('[data-drawer-jump]', drawer).forEach((b) => b.classList.toggle('is-active', b === jumpBtn));
      const target = qs(jumpBtn.getAttribute('data-drawer-jump'), drawer);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });

  /* Mobile Search Toggle */
  const mobSearchBtn = qs('[data-mob-search-toggle]');
  const mobSearchPanel = qs('#mobSearchPanel');
  if (mobSearchBtn && mobSearchPanel) {
    mobSearchBtn.addEventListener('click', () => {
      mobSearchPanel.classList.toggle('is-open');
      if (mobSearchPanel.classList.contains('is-open')) {
        const inp = qs('input', mobSearchPanel);
        if (inp) inp.focus();
      }
    });
  }

  /* 5. Catalog Filtering, Desktop Pills, Active Chips, Search & Sorting */
  const catalogGrid = qs('#mainCatalogGrid');
  if (catalogGrid) {
    const cards = qsa('.profile-card', catalogGrid);
    const chipsContainer = qs('#activeFilterChips');
    const countNodes = qsa('[data-catalog-count]');
    const emptyState = qs('#catalogEmptyState');
    const searchInputs = qsa('[data-catalog-search]');
    let currentSort = 'default';
    let favoritesOnly = false;

    /* Desktop pill dropdowns & sort dropdown */
    document.addEventListener('click', (e) => {
      const pillBtn = e.target.closest('.filter-pill__btn');
      if (pillBtn) {
        const pill = pillBtn.closest('.filter-pill');
        const wasOpen = pill.classList.contains('is-open');
        qsa('.filter-pill.is-open').forEach((p) => p.classList.remove('is-open'));
        qsa('.sort-dropdown.is-open').forEach((s) => s.classList.remove('is-open'));
        if (!wasOpen) pill.classList.add('is-open');
        return;
      }

      const sortBtn = e.target.closest('.sort-dropdown__btn');
      if (sortBtn) {
        const dd = sortBtn.closest('.sort-dropdown');
        const wasOpen = dd.classList.contains('is-open');
        qsa('.filter-pill.is-open').forEach((p) => p.classList.remove('is-open'));
        qsa('.sort-dropdown.is-open').forEach((s) => s.classList.remove('is-open'));
        if (!wasOpen) dd.classList.add('is-open');
        return;
      }

      const sortOpt = e.target.closest('[data-sort-val]');
      if (sortOpt) {
        currentSort = sortOpt.getAttribute('data-sort-val');
        const label = sortOpt.textContent.trim();
        qsa('[data-sort-label]').forEach((el) => (el.textContent = label));
        qsa('[data-sort-val]').forEach((el) =>
          el.classList.toggle('is-active', el.getAttribute('data-sort-val') === currentSort)
        );
        qsa('.sort-dropdown.is-open').forEach((s) => s.classList.remove('is-open'));
        applyCatalogFilter();
        return;
      }

      if (!e.target.closest('.filter-pill') && !e.target.closest('.sort-dropdown')) {
        qsa('.filter-pill.is-open').forEach((p) => p.classList.remove('is-open'));
        qsa('.sort-dropdown.is-open').forEach((s) => s.classList.remove('is-open'));
      }
    });

    /* Sync identical checkboxes between desktop pills and mobile drawer */
    function setFilterCheckbox(group, value, checked) {
      qsa(`input[data-filter-group="${group}"][value="${value}"]`).forEach((cb) => {
        cb.checked = checked;
      });
    }

    document.addEventListener('change', (e) => {
      const cb = e.target.closest('input[data-filter-group]');
      if (!cb) return;
      setFilterCheckbox(cb.getAttribute('data-filter-group'), cb.value, cb.checked);
      applyCatalogFilter();
    });

    /* Search inputs sync */
    searchInputs.forEach((inp) => {
      inp.addEventListener('input', () => {
        const val = inp.value;
        searchInputs.forEach((other) => {
          if (other !== inp) other.value = val;
        });
        qsa('.header-search__clear').forEach((btn) => btn.classList.toggle('is-visible', val.length > 0));
        applyCatalogFilter();
      });
    });

    qsa('.header-search__clear').forEach((btn) => {
      btn.addEventListener('click', () => {
        searchInputs.forEach((inp) => (inp.value = ''));
        qsa('.header-search__clear').forEach((b) => b.classList.remove('is-visible'));
        applyCatalogFilter();
      });
    });

    /* Quick header toggles (Favorites / Verified / Video) */
    qsa('[data-quick-filter]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const type = btn.getAttribute('data-quick-filter');
        if (type === 'favorites') {
          favoritesOnly = !favoritesOnly;
          qsa('[data-quick-filter="favorites"]').forEach((b) => b.classList.toggle('is-active', favoritesOnly));
          applyCatalogFilter();
        } else if (type === 'verified') {
          const anyChecked = qs('input[data-filter-group="extra"][value="verified"]')?.checked;
          setFilterCheckbox('extra', 'verified', !anyChecked);
          applyCatalogFilter();
        } else if (type === 'video') {
          const anyChecked = qs('input[data-filter-group="extra"][value="video"]')?.checked;
          setFilterCheckbox('extra', 'video', !anyChecked);
          applyCatalogFilter();
        }
      });
    });

    function resetAllFilters() {
      qsa('input[data-filter-group]').forEach((cb) => (cb.checked = false));
      searchInputs.forEach((inp) => (inp.value = ''));
      qsa('.header-search__clear').forEach((b) => b.classList.remove('is-visible'));
      favoritesOnly = false;
      qsa('[data-quick-filter="favorites"]').forEach((b) => b.classList.remove('is-active'));
      applyCatalogFilter();
    }

    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-filter-reset]')) {
        e.preventDefault();
        resetAllFilters();
      }
      const chipRem = e.target.closest('[data-remove-chip]');
      if (chipRem) {
        const [grp, val] = chipRem.getAttribute('data-remove-chip').split('::');
        if (grp === 'favorites') {
          favoritesOnly = false;
        } else {
          setFilterCheckbox(grp, val, false);
        }
        applyCatalogFilter();
      }
    });

    function applyCatalogFilter() {
      const selected = {};
      const chipItems = [];
      const seen = new Set();

      qsa('input[data-filter-group]:checked').forEach((cb) => {
        const grp = cb.getAttribute('data-filter-group');
        const key = `${grp}::${cb.value}`;
        if (seen.has(key)) return;
        seen.add(key);
        if (!selected[grp]) selected[grp] = [];
        selected[grp].push(cb.value);
        chipItems.push({
          key,
          label: cb.getAttribute('data-label') || cb.value
        });
      });

      if (favoritesOnly) {
        chipItems.push({ key: 'favorites::only', label: 'Только избранные' });
      }

      /* Update pill badges */
      qsa('.filter-pill[data-pill-group]').forEach((pill) => {
        const grp = pill.getAttribute('data-pill-group');
        const cnt = (selected[grp] || []).length;
        pill.classList.toggle('has-selection', cnt > 0);
        const badge = qs('.filter-pill__count', pill);
        if (badge) badge.textContent = String(cnt);
      });

      /* Render active chips */
      if (chipsContainer) {
        if (chipItems.length === 0) {
          chipsContainer.innerHTML = '';
          chipsContainer.classList.add('is-empty');
        } else {
          chipsContainer.classList.remove('is-empty');
          chipsContainer.innerHTML =
            chipItems
              .map(
                (c) => `
              <span class="filter-chip">
                <span>${c.label}</span>
                <button type="button" class="filter-chip__remove" data-remove-chip="${c.key}" aria-label="Удалить фильтр">
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2.5 2.5L9.5 9.5M9.5 2.5L2.5 9.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
                </button>
              </span>`
              )
              .join('') +
            `<button type="button" class="chips-reset-btn" data-filter-reset>Сбросить</button>`;
        }
      }

      const query = (searchInputs[0]?.value || '').trim().toLowerCase();
      const favs = getFavs();
      let visibleCount = 0;

      cards.forEach((card) => {
        let ok = true;
        const id = card.getAttribute('data-id') || '';
        const district = card.getAttribute('data-district') || '';
        const metro = card.getAttribute('data-metro') || '';
        const price = Number(card.getAttribute('data-price') || 0);
        const age = Number(card.getAttribute('data-age') || 0);
        const height = Number(card.getAttribute('data-height') || 0);
        const type = card.getAttribute('data-type') || '';
        const services = (card.getAttribute('data-services') || '').split(',');
        const extras = (card.getAttribute('data-extra') || '').split(',');
        const searchBlob = (card.getAttribute('data-search') || card.textContent).toLowerCase();

        if (favoritesOnly && !favs.includes(id)) ok = false;
        if (ok && query && !searchBlob.includes(query)) ok = false;
        if (ok && selected.district && !selected.district.includes(district)) ok = false;
        if (ok && selected.metro && !selected.metro.includes(metro)) ok = false;
        if (ok && selected.type && !selected.type.includes(type)) ok = false;
        if (ok && selected.service && !selected.service.some((s) => services.includes(s))) ok = false;
        if (ok && selected.extra && !selected.extra.every((ex) => extras.includes(ex))) ok = false;

        if (ok && selected.price) {
          ok = selected.price.some((range) => {
            if (range === 'u8') return price <= 4000;
            if (range === '8to14') return price >= 4000 && price <= 6000;
            if (range === '14to20') return price > 6000 && price <= 9000;
            if (range === 'o20') return price > 9000;
            return true;
          });
        }
        if (ok && selected.age) {
          ok = selected.age.some((range) => {
            if (range === '18-21') return age >= 18 && age <= 21;
            if (range === '22-25') return age >= 22 && age <= 25;
            if (range === '26-32') return age >= 26 && age <= 32;
            if (range === '33+') return age >= 33;
            return true;
          });
        }
        if (ok && selected.height) {
          ok = selected.height.some((range) => {
            if (range === 'u165') return height <= 165;
            if (range === '166-172') return height >= 166 && height <= 172;
            if (range === '173+') return height >= 173;
            return true;
          });
        }

        card.style.display = ok ? '' : 'none';
        if (ok) visibleCount++;
      });

      /* Sort visible/all cards in DOM */
      const sorted = [...cards].sort((a, b) => {
        if (currentSort === 'price-asc') {
          return Number(a.dataset.price) - Number(b.dataset.price);
        }
        if (currentSort === 'price-desc') {
          return Number(b.dataset.price) - Number(a.dataset.price);
        }
        if (currentSort === 'new') {
          return Number(b.dataset.new || 0) - Number(a.dataset.new || 0);
        }
        if (currentSort === 'verified') {
          const av = (a.dataset.extra || '').includes('verified') ? 1 : 0;
          const bv = (b.dataset.extra || '').includes('verified') ? 1 : 0;
          return bv - av;
        }
        return Number(a.dataset.order || 0) - Number(b.dataset.order || 0);
      });
      sorted.forEach((c) => catalogGrid.appendChild(c));

      const hasAnyFilter = chipItems.length > 0 || query.length > 0;
      const displayTotal = hasAnyFilter ? visibleCount : 328;
      countNodes.forEach((node) => {
        node.textContent = `${displayTotal} ${pluralAnket(displayTotal)}`;
      });
      qsa('[data-drawer-submit-count]').forEach((node) => {
        node.textContent = `Показать (${displayTotal})`;
      });
      if (emptyState) {
        emptyState.classList.toggle('is-visible', visibleCount === 0);
      }
    }

    function pluralAnket(n) {
      const m10 = n % 10;
      const m100 = n % 100;
      if (m10 === 1 && m100 !== 11) return 'анкета';
      if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'анкеты';
      return 'анкет';
    }

    /* Live header category links & SEO metro/district links */
    qsa('.header-nav__link[data-nav-filter]').forEach((link) => {
      link.addEventListener('click', (e) => {
        const mode = link.getAttribute('data-nav-filter');
        if (mode === 'new') return; // let anchor scroll to #new-profiles
        e.preventDefault();
        qsa('.header-nav__link').forEach((l) => l.classList.toggle('is-active', l === link));
        resetAllFilters();
        if (mode === 'verified') setFilterCheckbox('extra', 'verified', true);
        else if (mode === 'video') setFilterCheckbox('extra', 'video', true);
        else if (mode === 'outcall') setFilterCheckbox('extra', 'outcall', true);
        else if (mode === 'bdsm') setFilterCheckbox('service', 'bdsm', true);
        else if (mode === 'massage') setFilterCheckbox('service', 'massage', true);
        else if (mode === 'premium' || mode === 'elite') setFilterCheckbox('price', 'o20', true);
        applyCatalogFilter();
        qs('#catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    qsa('.seo-links a[data-seo-metro], .seo-links a[data-seo-district]').forEach((tag) => {
      tag.addEventListener('click', (e) => {
        e.preventDefault();
        const metro = tag.getAttribute('data-seo-metro');
        const dist = tag.getAttribute('data-seo-district');
        resetAllFilters();
        if (metro) setFilterCheckbox('metro', metro, true);
        if (dist) setFilterCheckbox('district', dist, true);
        applyCatalogFilter();
        qs('#catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        showToast(`Фильтр: ${tag.textContent.trim()}`);
      });
    });

    /* "Показать ещё анкеты" button */
    const loadMoreBtn = qs('#loadMoreBtn');
    if (loadMoreBtn) {
      let extraLoaded = 0;
      loadMoreBtn.addEventListener('click', () => {
        const batch = cards.slice(0, 6);
        batch.forEach((orig, idx) => {
          const clone = orig.cloneNode(true);
          clone.classList.add('is-reveal');
          catalogGrid.appendChild(clone);
          setTimeout(() => clone.classList.add('is-revealed'), 40 * (idx + 1));
        });
        extraLoaded += batch.length;
        showToast(`Загружено ещё ${batch.length} анкет`);
        if (extraLoaded >= 12) {
          loadMoreBtn.textContent = 'Все демо-анкеты показаны';
          loadMoreBtn.disabled = true;
          loadMoreBtn.style.opacity = '0.6';
        }
      });
    }

    /* Read ?q= from URL (search forwarded from product.html) */
    const urlQuery = new URLSearchParams(window.location.search).get('q');
    if (urlQuery) {
      searchInputs.forEach((inp) => (inp.value = urlQuery));
      qsa('.header-search__clear').forEach((btn) => btn.classList.add('is-visible'));
    }

    applyCatalogFilter();
  }

  /* Subcategory tabs in "Новенькие" */
  qsa('[data-subcat-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-subcat-tab');
      const sec = btn.closest('.catalog-section');
      qsa('[data-subcat-tab]', sec).forEach((b) => b.classList.toggle('is-active', b === btn));
      qsa('.profile-card', sec).forEach((card) => {
        const cat = card.getAttribute('data-subcat') || 'all';
        card.style.display = val === 'all' || cat === val ? '' : 'none';
      });
    });
  });

  /* 6. Profile Detail Page Interactions */
  /* Phone reveal */
  qsa('[data-phone-reveal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const full = btn.getAttribute('data-phone-reveal');
      if (btn.classList.contains('is-revealed')) {
        window.location.href = 'tel:' + full.replace(/[^\d+]/g, '');
        return;
      }
      btn.classList.add('is-revealed');
      btn.innerHTML = `<span>${full}</span><span class="phone-reveal-btn__action">позвонить</span>`;
      showToast('Номер открыт');
    });
  });

  /* Copy ID & Telegram handle */
  document.addEventListener('click', (e) => {
    const copyBtn = e.target.closest('[data-copy-text]');
    if (!copyBtn) return;
    e.preventDefault();
    const text = copyBtn.getAttribute('data-copy-text');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    showToast(`Скопировано: ${text}`);
  });

  /* Communication preference switcher demo (Звонки и мессенджеры / Только звонки / Только мессенджеры) */
  qsa('[data-comm-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-comm-mode');
      const label = btn.getAttribute('data-comm-label');
      qsa('[data-comm-mode]').forEach((b) => b.classList.toggle('is-active', b === btn));
      const badgeText = qs('#commStatusText');
      if (badgeText) badgeText.textContent = label;
      const phoneBtn = qs('[data-phone-reveal]');
      const msgRow = qs('#messengersRow');
      if (phoneBtn) phoneBtn.style.opacity = mode === 'messengers' ? '0.45' : '1';
      if (msgRow) msgRow.style.opacity = mode === 'calls' ? '0.45' : '1';
    });
  });

  /* Expand "О себе" */
  const aboutMoreBtn = qs('[data-about-toggle]');
  const aboutText = qs('#profileAboutText');
  if (aboutMoreBtn && aboutText) {
    aboutMoreBtn.addEventListener('click', () => {
      const expanded = aboutText.classList.toggle('is-expanded');
      aboutMoreBtn.textContent = expanded ? 'Свернуть описание' : 'Раскрыть полностью';
    });
  }

  /* Photo Lightbox */
  const galleryItems = qsa('[data-lightbox-src]');
  const lightboxModal = qs('#lightboxModal');
  if (galleryItems.length && lightboxModal) {
    const lbImg = qs('#lightboxImg', lightboxModal);
    const lbCount = qs('#lightboxCounter', lightboxModal);
    let lbIndex = 0;

    function showSlide(idx) {
      lbIndex = (idx + galleryItems.length) % galleryItems.length;
      lbImg.src = galleryItems[lbIndex].getAttribute('data-lightbox-src');
      if (lbCount) lbCount.textContent = `${lbIndex + 1} / ${galleryItems.length}`;
    }

    galleryItems.forEach((item, idx) => {
      item.addEventListener('click', () => {
        showSlide(idx);
        openModal('lightboxModal');
      });
    });

    const openAllBtn = qs('[data-lightbox-open-all]');
    if (openAllBtn) {
      openAllBtn.addEventListener('click', () => {
        showSlide(0);
        openModal('lightboxModal');
      });
    }

    qs('[data-lightbox-prev]', lightboxModal)?.addEventListener('click', () => showSlide(lbIndex - 1));
    qs('[data-lightbox-next]', lightboxModal)?.addEventListener('click', () => showSlide(lbIndex + 1));
  }

  /* Keyboard Esc closes modals & drawers; Left/Right arrows navigate lightbox */
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      qsa('.modal-backdrop.is-open').forEach((m) => closeModal(m));
      closeAllDrawers();
    } else if (qs('#lightboxModal.is-open')) {
      if (e.key === 'ArrowLeft') qs('[data-lightbox-prev]')?.click();
      if (e.key === 'ArrowRight') qs('[data-lightbox-next]')?.click();
    }
  });

  /* Scroll to top */
  const toTopBtn = qs('#toTopBtn');
  if (toTopBtn) {
    window.addEventListener('scroll', () => {
      toTopBtn.classList.toggle('is-visible', window.scrollY > 950);
    });
    toTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* URL hash / query auto-open tab on auth.html & demo mode on product.html */
  const params = new URLSearchParams(window.location.search);
  const initialTab = params.get('tab');
  if (initialTab && qs('.auth-card--standalone')) {
    switchAuthTab(qs('.auth-card--standalone'), initialTab);
  }
  if (params.get('demo') === '1') {
    document.body.classList.add('is-demo-mode');
  }

  /* 7. Scroll-reveal stagger for cards (60fps IntersectionObserver) */
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const revCards = qsa('.profile-card');
    const io = new IntersectionObserver(
      (entries) => {
        let idx = 0;
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const el = entry.target;
            el.style.transitionDelay = `${Math.min(idx * 35, 210)}ms`;
            el.classList.add('is-revealed');
            setTimeout(() => {
              el.style.transitionDelay = '';
            }, 450);
            io.unobserve(el);
            idx++;
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -20px 0px' }
    );
    revCards.forEach((c) => {
      c.classList.add('is-reveal');
      io.observe(c);
    });
  }

  /* 8. Mobile Sticky Contact Bar on product.html */
  const stickyBar = qs('#stickyContactBar');
  const contactCard = qs('#profileContactCard');
  if (stickyBar && contactCard && 'IntersectionObserver' in window) {
    const contactObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        const show = !entry.isIntersecting && entry.boundingClientRect.top < 0;
        stickyBar.classList.toggle('is-visible', show);
        stickyBar.setAttribute('aria-hidden', show ? 'false' : 'true');
      },
      { threshold: 0.1 }
    );
    contactObserver.observe(contactCard);
  }

  /* 9. Interactive 5-criteria rating picker in Review Modal */
  qsa('[data-rating-picker] .rating-picker__row').forEach((row) => {
    const wrap = qs('.rating-stars', row);
    if (!wrap) return;
    let score = 5;
    function renderStars() {
      wrap.innerHTML = '';
      for (let i = 1; i <= 5; i++) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'rating-star' + (i <= score ? ' is-filled' : '');
        b.setAttribute('aria-label', `${i} из 5`);
        b.innerHTML = '<svg width="16" height="15" viewBox="0 0 20 18" fill="none"><path d="M10 16.5C10 16.5 2.5 11.8 2.5 6.5C2.5 4.2 4.3 2.5 6.5 2.5C8 2.5 9.3 3.3 10 4.5C10.7 3.3 12 2.5 13.5 2.5C15.7 2.5 17.5 4.2 17.5 6.5C17.5 11.8 10 16.5 10 16.5Z" fill="currentColor"/></svg>';
        b.addEventListener('click', () => {
          score = i;
          renderStars();
        });
        wrap.appendChild(b);
      }
    }
    renderStars();
  });

  /* 10. 18+ Age Verification Gate (Yes / No) on public pages */
  (function initAgeGate() {
    if (document.body.classList.contains('lk-body')) return;
    const params = new URLSearchParams(window.location.search);
    const forceShow = params.get('age') === '1';
    let confirmed = false;
    try {
      confirmed = localStorage.getItem('ekaxxx_age_18') === '1';
    } catch (_) {}
    if (confirmed && !forceShow) return;

    const gate = document.createElement('div');
    gate.className = 'age-gate';
    gate.id = 'ageGateModal';
    gate.setAttribute('role', 'dialog');
    gate.setAttribute('aria-modal', 'true');
    gate.setAttribute('aria-labelledby', 'ageGateTitle');
    gate.innerHTML = `
      <div class="age-gate__card">
        <div class="age-gate__badge" aria-hidden="true">18+</div>
        <div class="age-gate__brand">EKA<span class="brand-logo__accent">XXX</span></div>
        <h2 class="age-gate__title" id="ageGateTitle">Вам исполнилось 18 лет?</h2>
        <p class="age-gate__text">Сайт содержит материалы эротического характера, предназначенные исключительно для совершеннолетних посетителей (18+).</p>
        <div class="age-gate__actions">
          <button type="button" class="btn-gradient" data-age-yes>Да, мне есть 18</button>
          <button type="button" class="btn-outline" data-age-no>Нет, выйти</button>
        </div>
        <div class="age-gate__denied" data-age-denied hidden>
          Доступ на сайт разрешён только лицам старше 18 лет. Вы можете <a href="https://ya.ru" rel="noopener noreferrer" style="color:inherit;text-decoration:underline;font-weight:700;">покинуть страницу</a>.
        </div>
        <p class="age-gate__footnote">Нажимая «Да, мне есть 18», вы подтверждаете своё совершеннолетие и согласие с правилами площадки.</p>
      </div>
    `;
    document.body.appendChild(gate);

    const openGate = () => {
      document.body.style.overflow = 'hidden';
      requestAnimationFrame(() => gate.classList.add('is-open'));
    };
    const closeGate = () => {
      gate.classList.remove('is-open');
      document.body.style.overflow = '';
      setTimeout(() => gate.remove(), 260);
    };

    const yesBtn = qs('[data-age-yes]', gate);
    const noBtn = qs('[data-age-no]', gate);
    const deniedBox = qs('[data-age-denied]', gate);

    yesBtn?.addEventListener('click', () => {
      try {
        localStorage.setItem('ekaxxx_age_18', '1');
      } catch (_) {}
      closeGate();
    });

    noBtn?.addEventListener('click', () => {
      if (deniedBox) deniedBox.hidden = false;
    });

    openGate();
  })();

  /* 11. Footer Legal Modals (Правила размещения / Политика / Cookies) */
  const LEGAL_DOCS = {
    rules: {
      title: 'Правила размещения анкет на EKAXXX',
      html: `
        <p>Площадка <strong>ekaxxx.com</strong> является информационным каталогом 18+ для размещения частных объявлений в&nbsp;Екатеринбурге.</p>
        <ul style="display:grid;gap:8px;margin-top:12px;padding-left:18px;list-style:disc;">
          <li>Размещение анкет разрешено только совершеннолетним рекламодателям (18+).</li>
          <li>Фотографии должны быть оригинальными — анкеты с&nbsp;ИИ-изображениями и&nbsp;чужими фото отклоняются.</li>
          <li>Для получения значка «Фото проверено» и&nbsp;поднятия в&nbsp;ТОП требуется проверочная видеопроходка.</li>
          <li>Запрещено дублировать анкеты с&nbsp;одинаковыми фотографиями и&nbsp;размещать недостоверные цены.</li>
          <li>Модерация новых и&nbsp;отредактированных анкет занимает до&nbsp;24&nbsp;часов.</li>
        </ul>`,
    },
    privacy: {
      title: 'Политика конфиденциальности',
      html: `
        <p>Администрация <strong>ekaxxx.com</strong> бережно относится к&nbsp;конфиденциальности посетителей и&nbsp;рекламодателей.</p>
        <ul style="display:grid;gap:8px;margin-top:12px;padding-left:18px;list-style:disc;">
          <li>E-mail рекламодателя используется только для входа в&nbsp;личный кабинет, восстановления пароля и&nbsp;системных уведомлений.</li>
          <li>Проверочные видеопроходки просматриваются исключительно модераторами и&nbsp;не&nbsp;публикуются в&nbsp;открытом доступе.</li>
          <li>Мы не&nbsp;передаём контактные данные аккаунтов третьим лицам.</li>
          <li>Рекламодатель может в&nbsp;любой момент скрыть анкету или полностью удалить аккаунт в&nbsp;разделе «Настройки».</li>
        </ul>`,
    },
    cookies: {
      title: 'Использование файлов cookie',
      html: `
        <p>Сайт <strong>ekaxxx.com</strong> использует технические файлы cookie и&nbsp;локальное хранилище браузера (<code>localStorage</code>) для корректной работы сервиса:</p>
        <ul style="display:grid;gap:8px;margin-top:12px;padding-left:18px;list-style:disc;">
          <li>сохранение подтверждения возраста 18+, чтобы окно не&nbsp;появлялось повторно;</li>
          <li>сохранение списка избранных анкет и&nbsp;выбранных фильтров каталога;</li>
          <li>поддержание авторизации в&nbsp;личном кабинете рекламодателя.</li>
        </ul>`,
    },
  };

  qsa('[data-legal-open]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const key = link.getAttribute('data-legal-open');
      const doc = LEGAL_DOCS[key];
      if (!doc) return;
      let modal = qs('#legalInfoModal');
      if (!modal) {
        modal = document.createElement('div');
        modal.className = 'modal-backdrop';
        modal.id = 'legalInfoModal';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.innerHTML = `
          <div class="auth-card" style="max-width: 520px;">
            <button type="button" class="modal-close-btn" data-legal-close aria-label="Закрыть">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M6 6L18 18M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
            </button>
            <h2 id="legalModalTitle" style="font-family: var(--font-display); font-size: 21px; font-weight: 800; margin-bottom: 12px; padding-right: 36px;"></h2>
            <div id="legalModalBody" style="font-size: 14px; line-height: 1.6; color: var(--text-secondary);"></div>
            <div style="margin-top: 20px;">
              <button type="button" class="btn-gradient auth-submit" data-legal-close>Понятно</button>
            </div>
          </div>`;
        document.body.appendChild(modal);
        const closeLegal = () => {
          modal.classList.remove('is-open');
          document.body.style.overflow = '';
        };
        qsa('[data-legal-close]', modal).forEach((b) => b.addEventListener('click', closeLegal));
        modal.addEventListener('click', (ev) => {
          if (ev.target === modal) closeLegal();
        });
      }
      qs('#legalModalTitle', modal).textContent = doc.title;
      qs('#legalModalBody', modal).innerHTML = doc.html;
      document.body.style.overflow = 'hidden';
      requestAnimationFrame(() => modal.classList.add('is-open'));
    });
  });

  /* 12. Universal Custom Dropdowns (replaces ALL native OS <select> menus) */
  (function initCustomSelects() {
    const selects = qsa('select.form-input, select.lk-select, select.sort-select');
    if (!selects.length) return;

    const closeAll = (except) => {
      qsa('.cselect.is-open').forEach((cs) => {
        if (cs !== except) {
          cs.classList.remove('is-open');
          const tr = qs('.cselect__trigger', cs);
          if (tr) tr.setAttribute('aria-expanded', 'false');
        }
      });
    };

    selects.forEach((sel) => {
      if (sel.dataset.cselectInit === '1') return;
      sel.dataset.cselectInit = '1';

      const isSm = sel.classList.contains('lk-select') || sel.classList.contains('sort-select');
      const wrap = document.createElement('div');
      wrap.className = 'cselect' + (isSm ? ' cselect--sm cselect--inline' : '');
      sel.parentNode.insertBefore(wrap, sel);
      wrap.appendChild(sel);
      sel.classList.add('cselect__native');
      sel.tabIndex = -1;

      const trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'cselect__trigger';
      trigger.setAttribute('aria-haspopup', 'listbox');
      trigger.setAttribute('aria-expanded', 'false');
      trigger.innerHTML = `<span class="cselect__value"></span><svg class="cselect__chev" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5.5 7.5L10 12L14.5 7.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

      const menu = document.createElement('div');
      menu.className = 'cselect__menu';
      menu.setAttribute('role', 'listbox');

      const valSpan = qs('.cselect__value', trigger);

      const syncUI = () => {
        const opt = sel.options[sel.selectedIndex] || sel.options[0];
        const label = opt ? opt.textContent.trim() : '';
        valSpan.textContent = label;
        const isPh = !opt || opt.value === '' || label === '---' || label.startsWith('Выберите');
        valSpan.classList.toggle('is-placeholder', isPh);
        qsa('.cselect__opt', menu).forEach((b, idx) => {
          b.classList.toggle('is-selected', idx === sel.selectedIndex);
        });
      };

      Array.from(sel.options).forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cselect__opt';
        btn.setAttribute('role', 'option');
        btn.innerHTML = `<span></span><svg class="cselect__opt-check" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.2 8.2L6.4 11.4L12.8 4.8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
        btn.firstChild.textContent = opt.textContent.trim();
        btn.addEventListener('click', () => {
          sel.selectedIndex = idx;
          syncUI();
          sel.dispatchEvent(new Event('change', { bubbles: true }));
          wrap.classList.remove('is-open');
          trigger.setAttribute('aria-expanded', 'false');
        });
        menu.appendChild(btn);
      });

      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        const willOpen = !wrap.classList.contains('is-open');
        closeAll(wrap);
        wrap.classList.toggle('is-open', willOpen);
        trigger.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      });

      sel.addEventListener('change', syncUI);
      wrap.appendChild(trigger);
      wrap.appendChild(menu);
      syncUI();
    });

    document.addEventListener('click', () => closeAll(null));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAll(null);
    });
  })();

  /* =========================================================================
     9. CATALOG PAGINATION (demo interactive switcher)
     ========================================================================= */
  (function initPagination() {
    const nav = qs('[data-pagination]');
    if (!nav) return;
    const pagesBox = qs('[data-pagination-pages]', nav);
    const prevBtn = qs('[data-page-prev]', nav);
    const nextBtn = qs('[data-page-next]', nav);
    const total = Number(nav.getAttribute('data-total-pages') || 19);
    let current = Number(nav.getAttribute('data-current-page') || 1);

    function buildRange(cur, tot) {
      if (tot <= 5) return Array.from({ length: tot }, (_, i) => i + 1);
      if (cur <= 3) return [1, 2, 3, '…', tot];
      if (cur >= tot - 2) return [1, '…', tot - 2, tot - 1, tot];
      return [1, '…', cur - 1, cur, cur + 1, '…', tot];
    }

    function render(scroll) {
      nav.setAttribute('data-current-page', String(current));
      prevBtn.disabled = current <= 1;
      nextBtn.disabled = current >= total;
      const items = buildRange(current, total);
      pagesBox.innerHTML = items.map((it) => {
        if (it === '…') return '<span class="catalog-pagination__dots" aria-hidden="true">…</span>';
        const active = it === current ? ' is-active" aria-current="page' : '';
        return `<button type="button" class="catalog-pagination__num${active}" data-page="${it}">${it}</button>`;
      }).join('');
      if (scroll) {
        const cat = qs('#catalog');
        if (cat) cat.scrollIntoView({ behavior: 'smooth', block: 'start' });
        showToast(`Страница ${current} из ${total}`);
      }
    }

    nav.addEventListener('click', (e) => {
      const num = e.target.closest('[data-page]');
      if (num) {
        const p = Number(num.getAttribute('data-page'));
        if (p && p !== current) { current = p; render(true); }
        return;
      }
      if (e.target.closest('[data-page-prev]') && current > 1) {
        current -= 1; render(true);
      } else if (e.target.closest('[data-page-next]') && current < total) {
        current += 1; render(true);
      }
    });
  })();

  /* =========================================================================
     10. GLOBAL CUSTOM FORM VALIDATION (no ugly native browser popups)
     ========================================================================= */
  (function initCustomValidation() {
    qsa('form').forEach((f) => { f.noValidate = true; });

    function clearErr(field) {
      field.classList.remove('is-invalid');
      const cs = field.closest('.cselect');
      if (cs) cs.classList.remove('is-invalid');
      const wrap = field.closest('.form-field, .lk-check-inline, .lk-bl-comment-form') || field.parentElement;
      if (!wrap) return;
      const msg = qs('.field-err', wrap);
      if (msg) msg.remove();
    }

    function errTextFor(field) {
      const v = field.validity;
      if (v.valueMissing) {
        if (field.type === 'checkbox') return 'Отметьте это поле для продолжения';
        return 'Заполните это поле';
      }
      if (v.typeMismatch && field.type === 'email') return 'Введите корректный E-mail';
      if (v.rangeUnderflow) return `Минимальное значение: ${field.min}`;
      if (v.rangeOverflow) return `Максимальное значение: ${field.max}`;
      if (v.tooShort) return `Минимум ${field.minLength} символов`;
      if (v.customError && field.validationMessage) return field.validationMessage;
      return 'Проверьте корректность значения';
    }

    function showErr(field) {
      clearErr(field);
      field.classList.add('is-invalid');
      const cs = field.closest('.cselect');
      if (cs) cs.classList.add('is-invalid');
      const wrap = field.closest('.form-field, .lk-check-inline, .lk-bl-comment-form') || field.parentElement;
      if (!wrap) return;
      const el = document.createElement('div');
      el.className = 'field-err';
      el.textContent = errTextFor(field);
      wrap.appendChild(el);
    }

    document.addEventListener('input', (e) => {
      if (e.target.matches('input, textarea, select')) clearErr(e.target);
    });
    document.addEventListener('change', (e) => {
      if (e.target.matches('input, textarea, select')) clearErr(e.target);
    });

    document.addEventListener('submit', (e) => {
      const form = e.target;
      if (!(form instanceof HTMLFormElement)) return;
      form.noValidate = true;
      const fields = qsa('input, textarea, select', form).filter((f) => !f.disabled && f.type !== 'hidden' && f.type !== 'submit' && f.type !== 'button');
      let firstInvalid = null;
      fields.forEach((f) => {
        if (!f.checkValidity()) {
          showErr(f);
          if (!firstInvalid) firstInvalid = f;
        } else {
          clearErr(f);
        }
      });
      if (firstInvalid) {
        e.preventDefault();
        e.stopImmediatePropagation();
        firstInvalid.focus({ preventScroll: false });
        showToast('Заполните обязательные поля');
      }
    }, true);
  })();

  /* =========================================================================
     11. CUSTOM DATE & TIME PICKERS (.cdate / .ctime) — zero native calendars
     ========================================================================= */
  (function initCustomDateTimePickers() {
    const MONTHS = ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
    const pad = (n) => String(n).padStart(2, '0');

    function closeAllPickers(except) {
      qsa('.cdate.is-open, .ctime.is-open').forEach((el) => {
        if (el !== except) el.classList.remove('is-open');
      });
    }

    function formatRu(iso) {
      if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return 'Выберите дату';
      const [y, m, d] = iso.split('-');
      return `${d}.${m}.${y}`;
    }

    function enhanceDate(inp) {
      if (inp.dataset.cdateInit) return;
      inp.dataset.cdateInit = '1';
      const wrap = document.createElement('div');
      wrap.className = 'cdate';
      inp.parentNode.insertBefore(wrap, inp);
      wrap.appendChild(inp);
      inp.classList.add('cdate__native');
      inp.tabIndex = -1;

      const trig = document.createElement('button');
      trig.type = 'button';
      trig.className = 'cdate__trigger';
      trig.innerHTML = `<span class="cdate__val">${formatRu(inp.value)}</span><span class="cdate__ico"><svg width="17" height="17" viewBox="0 0 24 24" fill="none"><rect x="3.5" y="5" width="17" height="15.5" rx="3.2" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.75"/><path d="M3.5 9.8H20.5M8 3.2V6.4M16 3.2V6.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></span>`;

      const pop = document.createElement('div');
      pop.className = 'cdate__popover';
      wrap.appendChild(trig);
      wrap.appendChild(pop);

      let viewYear, viewMonth;
      function syncViewFromVal() {
        const parts = (inp.value || '').split('-').map(Number);
        const now = new Date();
        viewYear = parts[0] || now.getFullYear();
        viewMonth = parts[1] ? parts[1] - 1 : now.getMonth();
      }
      syncViewFromVal();

      function renderCal() {
        const firstDay = new Date(viewYear, viewMonth, 1);
        const startOffset = (firstDay.getDay() + 6) % 7; // Mon=0
        const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
        const today = new Date();
        const todayIso = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;

        let cells = '';
        for (let i = 0; i < startOffset; i++) cells += '<span class="cdate__day is-empty"></span>';
        for (let d = 1; d <= daysInMonth; d++) {
          const iso = `${viewYear}-${pad(viewMonth + 1)}-${pad(d)}`;
          const cls = ['cdate__day'];
          if (iso === inp.value) cls.push('is-selected');
          if (iso === todayIso) cls.push('is-today');
          cells += `<button type="button" class="${cls.join(' ')}" data-iso="${iso}">${d}</button>`;
        }

        pop.innerHTML = `
          <div class="cdate__head">
            <button type="button" class="cdate__nav" data-nav="-1" aria-label="Предыдущий месяц">
              <svg width="14" height="14" viewBox="0 0 20 20" fill="none"><path d="M12.5 4.5L7 10L12.5 15.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </button>
            <span class="cdate__month">${MONTHS[viewMonth]} ${viewYear}</span>
            <button type="button" class="cdate__nav" data-nav="1" aria-label="Следующий месяц">
              <svg width="14" height="14" viewBox="0 0 20 20" fill="none"><path d="M7.5 4.5L13 10L7.5 15.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </button>
          </div>
          <div class="cdate__weekdays"><span>Пн</span><span>Вт</span><span>Ср</span><span>Чт</span><span>Пт</span><span>Сб</span><span>Вс</span></div>
          <div class="cdate__days">${cells}</div>
          <div class="cdate__foot">
            <button type="button" class="cdate__today-btn" data-iso="${todayIso}">Сегодня</button>
            <span style="font-size:11.5px;color:var(--text-muted);">${formatRu(inp.value)}</span>
          </div>
        `;
      }

      trig.addEventListener('click', (e) => {
        e.stopPropagation();
        const willOpen = !wrap.classList.contains('is-open');
        closeAllPickers(wrap);
        if (willOpen) {
          syncViewFromVal();
          renderCal();
          // Keep popover inside viewport horizontally
          pop.style.left = '0';
          pop.style.right = 'auto';
          wrap.classList.add('is-open');
          const r = pop.getBoundingClientRect();
          if (r.right > window.innerWidth - 12) {
            pop.style.left = 'auto';
            pop.style.right = '0';
          }
        } else {
          wrap.classList.remove('is-open');
        }
      });

      pop.addEventListener('click', (e) => {
        e.stopPropagation();
        const navBtn = e.target.closest('[data-nav]');
        if (navBtn) {
          viewMonth += Number(navBtn.dataset.nav);
          if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
          if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
          renderCal();
          return;
        }
        const dayBtn = e.target.closest('[data-iso]');
        if (dayBtn) {
          inp.value = dayBtn.dataset.iso;
          qs('.cdate__val', trig).textContent = formatRu(inp.value);
          inp.dispatchEvent(new Event('change', { bubbles: true }));
          wrap.classList.remove('is-open');
        }
      });
    }

    function enhanceTime(inp) {
      if (inp.dataset.ctimeInit) return;
      inp.dataset.ctimeInit = '1';
      const wrap = document.createElement('div');
      wrap.className = 'ctime';
      inp.parentNode.insertBefore(wrap, inp);
      wrap.appendChild(inp);
      inp.classList.add('ctime__native');
      inp.tabIndex = -1;

      const trig = document.createElement('button');
      trig.type = 'button';
      trig.className = 'ctime__trigger';
      trig.innerHTML = `<span class="ctime__val">${inp.value || '18:00'}</span><span class="ctime__ico"><svg width="17" height="17" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.75"/><path d="M12 7.5V12L15 14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;

      const pop = document.createElement('div');
      pop.className = 'ctime__popover';
      const slots = [];
      for (let h = 0; h < 24; h++) {
        slots.push(`${pad(h)}:00`, `${pad(h)}:30`);
      }
      function renderTime() {
        pop.innerHTML = `<div class="ctime__grid">${slots.map((s) => `<button type="button" class="ctime__slot${s === inp.value ? ' is-selected' : ''}" data-t="${s}">${s}</button>`).join('')}</div>`;
      }

      wrap.appendChild(trig);
      wrap.appendChild(pop);

      trig.addEventListener('click', (e) => {
        e.stopPropagation();
        const willOpen = !wrap.classList.contains('is-open');
        closeAllPickers(wrap);
        if (willOpen) {
          renderTime();
          wrap.classList.add('is-open');
          const sel = qs('.ctime__slot.is-selected', pop);
          if (sel) sel.scrollIntoView({ block: 'center' });
        } else {
          wrap.classList.remove('is-open');
        }
      });

      pop.addEventListener('click', (e) => {
        e.stopPropagation();
        const btn = e.target.closest('[data-t]');
        if (btn) {
          inp.value = btn.dataset.t;
          qs('.ctime__val', trig).textContent = inp.value;
          inp.dispatchEvent(new Event('change', { bubbles: true }));
          wrap.classList.remove('is-open');
        }
      });
    }

    function scanPickers() {
      qsa('input[type="date"]').forEach(enhanceDate);
      qsa('input[type="time"]').forEach(enhanceTime);
    }

    scanPickers();
    document.addEventListener('click', () => closeAllPickers(null));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAllPickers(null); });
    window.__ekaxxxScanPickers = scanPickers;
  })();

  /* =========================================================================
     12. RUSSIAN PHONE MASK (+7 (___) ___-__-__) — digits only, auto () and -
     ========================================================================= */
  (function initPhoneMask() {
    function formatRuPhone(raw) {
      let digits = String(raw || '').replace(/\D/g, '');
      if (!digits) return '';
      if (digits[0] === '8' || digits[0] === '7') {
        digits = digits.slice(1);
      }
      digits = digits.slice(0, 10);
      if (!digits) return '+7 (';
      let out = '+7 (' + digits.slice(0, 3);
      if (digits.length >= 3) out += ') ';
      if (digits.length > 3) out += digits.slice(3, 6);
      if (digits.length > 6) out += '-' + digits.slice(6, 8);
      if (digits.length > 8) out += '-' + digits.slice(8, 10);
      return out;
    }

    function bindPhone(inp) {
      if (inp.dataset.phoneMaskInit) return;
      inp.dataset.phoneMaskInit = '1';
      inp.setAttribute('inputmode', 'tel');
      inp.setAttribute('maxlength', '18');
      if (inp.value) inp.value = formatRuPhone(inp.value);

      inp.addEventListener('keydown', (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const allowed = ['Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'Enter'];
        if (allowed.includes(e.key)) {
          if (e.key === 'Backspace' && inp.value.length <= 4) {
            inp.value = '';
            e.preventDefault();
          }
          return;
        }
        if (!/^\d$/.test(e.key)) {
          e.preventDefault();
        }
      });

      inp.addEventListener('input', () => {
        const digits = inp.value.replace(/\D/g, '');
        if (!digits || digits === '7') {
          inp.value = '';
          inp.setCustomValidity('');
          return;
        }
        inp.value = formatRuPhone(inp.value);
        const clean = inp.value.replace(/\D/g, '');
        inp.setCustomValidity(clean.length > 0 && clean.length < 11 ? 'Введите полный номер телефона' : '');
      });

      inp.addEventListener('focus', () => {
        if (!inp.value) inp.value = '+7 (';
      });

      inp.addEventListener('blur', () => {
        const clean = inp.value.replace(/\D/g, '');
        if (clean.length <= 1) {
          inp.value = '';
          inp.setCustomValidity('');
        } else if (clean.length < 11) {
          inp.setCustomValidity('Введите полный номер телефона');
        } else {
          inp.setCustomValidity('');
        }
      });
    }

    qsa('input[type="tel"]').forEach(bindPhone);
  })();

  /* =========================================================================
     13. PASSWORD VISIBILITY EYE TOGGLE (all input[type="password"])
     ========================================================================= */
  (function initPasswordToggles() {
    const EYE_OPEN = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M2.5 12C4.6 7.8 8 5.5 12 5.5C16 5.5 19.4 7.8 21.5 12C19.4 16.2 16 18.5 12 18.5C8 18.5 4.6 16.2 2.5 12Z" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="1.75"/></svg>';
    const EYE_OFF = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 3L21 21M10.6 10.6A2.9 2.9 0 0 0 13.4 13.4M9.4 5.8A9.8 9.8 0 0 1 12 5.5C16 5.5 19.4 7.8 21.5 12C20.7 13.6 19.6 15 18.2 16M6.2 7.8C4.6 8.9 3.4 10.3 2.5 12C4.6 16.2 8 18.5 12 18.5C13.6 18.5 15.1 18.1 16.4 17.4" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>';

    qsa('input[type="password"]').forEach((inp) => {
      if (inp.dataset.pwdInit || inp.closest('.pwd-wrap')) return;
      const existing = inp.parentElement && qs('[data-pwd-toggle]', inp.parentElement);
      if (existing) {
        inp.dataset.pwdInit = '1';
        existing.innerHTML = EYE_OPEN;
        return;
      }
      inp.dataset.pwdInit = '1';
      const wrap = document.createElement('div');
      wrap.className = 'pwd-wrap';
      inp.parentNode.insertBefore(wrap, inp);
      wrap.appendChild(inp);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pwd-toggle';
      btn.setAttribute('data-pwd-toggle', '');
      btn.setAttribute('aria-label', 'Показать пароль');
      btn.innerHTML = EYE_OPEN;
      wrap.appendChild(btn);
    });
  })();

  /* =========================================================================
     14. INTERACTIVE MAP CARD ZOOM (+/-)
     ========================================================================= */
  qsa('[data-map-card]').forEach((card) => {
    const stage = qs('[data-map-stage]', card);
    if (!stage) return;
    let scale = 1;
    qsa('[data-map-zoom]', card).forEach((btn) => {
      btn.addEventListener('click', () => {
        scale = btn.dataset.mapZoom === 'in' ? Math.min(1.8, +(scale + 0.2).toFixed(2)) : Math.max(1, +(scale - 0.2).toFixed(2));
        stage.style.transform = `scale(${scale})`;
      });
    });
  });

  syncFavUI();
  initCaptchas();
  qsa('.auth-card').forEach((card) => positionAuthIndicator(card, true));
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      qsa('.auth-card').forEach((card) => positionAuthIndicator(card, true));
    });
  }
  window.addEventListener('resize', () => {
    qsa('.auth-card').forEach((card) => positionAuthIndicator(card, true));
  });
})();
