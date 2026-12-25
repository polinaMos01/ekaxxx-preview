/* ==========================================================================
   EKAXXX — Advertiser Cabinet (LK) Interactive Script (Pure Vanilla JS)
   ========================================================================== */
(function () {
  'use strict';

  const qs = (sel, root = document) => root.querySelector(sel);
  const qsa = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function toast(msg) {
    let el = qs('#appToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'appToast';
      el.className = 'toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('is-visible'), 2300);
  }

  /* 1. My Profiles: Select All + Bulk Actions + Live Search + Sort */
  const selectAll = qs('#lkSelectAll');
  const anketaCards = qsa('.lk-anketa');
  if (selectAll) {
    selectAll.addEventListener('change', () => {
      qsa('.lk-anketa__check').forEach((cb) => (cb.checked = selectAll.checked));
    });
  }

  qsa('[data-lk-bulk]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const checked = qsa('.lk-anketa__check:checked').length;
      if (!checked) {
        toast('Сначала отметьте хотя бы одну анкету');
        return;
      }
      toast(`${btn.textContent.trim()}: выбрано ${checked}`);
    });
  });

  const lkSearch = qs('#lkSearchInput');
  const lkSort = qs('#lkSortSelect');
  function filterLkProfiles() {
    const q = (lkSearch?.value || '').trim().toLowerCase();
    const s = lkSort?.value || 'default';
    anketaCards.forEach((card) => {
      const blob = (card.getAttribute('data-search') || card.textContent).toLowerCase();
      const status = card.getAttribute('data-status') || '';
      const verified = card.getAttribute('data-verified') === '1';
      let ok = !q || blob.includes(q);
      if (ok && s === 'top') ok = card.getAttribute('data-top') === '1';
      if (ok && s === 'off') ok = status === 'off';
      if (ok && s === 'verified') ok = verified;
      if (ok && s === 'unverified') ok = !verified;
      card.style.display = ok ? '' : 'none';
    });
  }
  lkSearch?.addEventListener('input', filterLkProfiles);
  lkSort?.addEventListener('change', filterLkProfiles);

  /* Toggle profile ON/OFF & Reviews ON/OFF demo */
  document.addEventListener('click', (e) => {
    const toggleBtn = e.target.closest('[data-lk-toggle]');
    if (toggleBtn) {
      const active = toggleBtn.classList.toggle('is-toggled');
      const onTxt = toggleBtn.getAttribute('data-on-text');
      const offTxt = toggleBtn.getAttribute('data-off-text');
      if (onTxt && offTxt) toggleBtn.textContent = active ? onTxt : offTxt;
      toast(toggleBtn.getAttribute('data-toast') || 'Статус обновлён');
    }

    const delRow = e.target.closest('[data-lk-remove]');
    if (delRow) {
      const target = delRow.closest(delRow.getAttribute('data-lk-remove'));
      if (target) target.remove();
      toast('Запись удалена');
    }

    const setMain = e.target.closest('[data-set-main-photo]');
    if (setMain) {
      qsa('.lk-photo-slot').forEach((s) => s.classList.remove('is-main'));
      setMain.closest('.lk-photo-slot')?.classList.add('is-main');
      toast('Главная фотография обновлена');
    }
  });

  /* 2. Add/Edit Profile: Jump Tabs + Max 4 Tags Limit + Comm mode hint */
  qsa('[data-lk-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      qsa('[data-lk-jump]').forEach((b) => b.classList.toggle('is-active', b === btn));
      const target = qs(btn.getAttribute('data-lk-jump'));
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  const tagInputs = qsa('input[name="tags[]"]');
  const tagCounter = qs('#lkTagsCount');
  if (tagInputs.length) {
    tagInputs.forEach((inp) => {
      inp.addEventListener('change', () => {
        const checked = tagInputs.filter((i) => i.checked);
        if (checked.length > 4) {
          inp.checked = false;
          toast('Можно выбрать максимум 4 тега');
          return;
        }
        if (tagCounter) tagCounter.textContent = `${checked.length} / 4`;
      });
    });
  }

  /* 3. Finance Statistics Tabs (Поступления / Списания) */
  qsa('[data-fin-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-fin-tab');
      qsa('[data-fin-tab]').forEach((b) => b.classList.toggle('is-active', b === btn));
      qsa('[data-fin-pane]').forEach((p) => {
        p.style.display = p.getAttribute('data-fin-pane') === key ? '' : 'none';
      });
    });
  });

  /* 4. Blacklist live phone filter */
  const blSearch = qs('#lkBlacklistSearch');
  if (blSearch) {
    blSearch.addEventListener('input', () => {
      const q = blSearch.value.trim().toLowerCase();
      qsa('.lk-bl-item').forEach((item) => {
        item.style.display = !q || item.textContent.toLowerCase().includes(q) ? '' : 'none';
      });
    });
  }

  /* 5. Dynamic extra time row inside Schedule TOP modal */
  const addTimeBtn = qs('#lkAddTopTime');
  const timeList = qs('#lkTopTimesList');
  if (addTimeBtn && timeList) {
    addTimeBtn.addEventListener('click', () => {
      const row = document.createElement('div');
      row.className = 'lk-form-grid';
      row.style.marginTop = '8px';
      row.innerHTML = '<input type="date" class="form-input" value="2026-12-25"><input type="time" class="form-input" value="21:00">';
      timeList.appendChild(row);
      if (window.__ekaxxxScanPickers) window.__ekaxxxScanPickers();
    });
  }

  /* 6. Mobile LK Slide-out Navigation Drawer */
  const lkDrawer = qs('#lkMenuDrawer');
  const lkBackdrop = qs('#lkMenuBackdrop');
  if (lkDrawer && lkBackdrop) {
    const openDrawer = () => {
      lkDrawer.classList.add('is-open');
      lkBackdrop.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    };
    const closeDrawer = () => {
      lkDrawer.classList.remove('is-open');
      lkBackdrop.classList.remove('is-open');
      document.body.style.overflow = '';
    };
    qsa('[data-lk-drawer-open]').forEach((b) => b.addEventListener('click', openDrawer));
    qsa('[data-lk-drawer-close]').forEach((b) => b.addEventListener('click', closeDrawer));
    lkBackdrop.addEventListener('click', closeDrawer);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && lkDrawer.classList.contains('is-open')) closeDrawer();
    });
  }

  /* 7. Per-service comment reveal on checkbox toggle in lk-add.html */
  qsa('.lk-service-row').forEach((row) => {
    const cb = qs('input[type="checkbox"]', row);
    if (!cb) return;
    row.classList.toggle('is-checked', cb.checked);
    cb.addEventListener('change', () => {
      row.classList.toggle('is-checked', cb.checked);
    });
  });

  /* 8. Blacklist expandable comments + live add */
  qsa('[data-bl-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.lk-bl-item');
      const box = item && qs('.lk-bl-comments', item);
      if (!box) return;
      box.hidden = !box.hidden;
      btn.setAttribute('aria-expanded', String(!box.hidden));
    });
  });

  /* 9. Payment quick amount presets (500 / 1000 / 2500 / 5000) */
  qsa('[data-amount-presets]').forEach((group) => {
    const form = group.closest('form');
    const inp = form && qs('[data-amount-input]', form);
    if (!inp) return;
    const btns = qsa('[data-amount-val]', group);
    function syncPresets() {
      const val = String(inp.value || '').trim();
      btns.forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-amount-val') === val));
    }
    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        inp.value = btn.getAttribute('data-amount-val');
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        syncPresets();
      });
    });
    inp.addEventListener('input', syncPresets);
    syncPresets();
  });

  qsa('[data-bl-comment-form]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = qs('input', form);
      const val = input && input.value.trim();
      if (!val) return;
      const item = form.closest('.lk-bl-item');
      const list = qs('[data-bl-list]', item);
      const counter = qs('[data-bl-count]', item);
      if (list) {
        const div = document.createElement('div');
        div.className = 'lk-bl-comment';
        div.innerHTML = `<div class="lk-bl-comment__meta"><strong>#24 (Вы)</strong><span>Только что</span></div><div></div>`;
        div.lastElementChild.textContent = val;
        list.appendChild(div);
      }
      if (counter) {
        counter.textContent = String((parseInt(counter.textContent, 10) || 0) + 1);
      }
      input.value = '';
    });
  });

  /* 9. Live Avatar Upload & Remove in lk-settings.html */
  const avatarInput = qs('#lkAvatarInput');
  const avatarRemove = qs('#lkAvatarRemove');
  if (avatarInput) {
    avatarInput.addEventListener('change', () => {
      const file = avatarInput.files && avatarInput.files[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      qsa('.lk-user-avatar').forEach((el) => {
        el.innerHTML = `<img src="${url}" alt="Аватар аккаунта">`;
      });
    });
  }
  if (avatarRemove) {
    avatarRemove.addEventListener('click', () => {
      qsa('.lk-user-avatar').forEach((el) => {
        el.textContent = 'AX';
      });
    });
  }

  /* 10. Live PM Reply in lk-message-read.html */
  const pmReplyForm = qs('#lkPmReplyForm');
  const pmThread = qs('#lkPmThread');
  const pmFileInput = qs('#lkPmFileInput');
  const pmFileName = qs('#lkPmFileName');
  if (pmFileInput && pmFileName) {
    pmFileInput.addEventListener('change', () => {
      const f = pmFileInput.files && pmFileInput.files[0];
      pmFileName.textContent = f ? `Прикреплено: ${f.name}` : '';
    });
  }
  if (pmReplyForm && pmThread) {
    pmReplyForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const ta = qs('textarea', pmReplyForm);
      const text = ta && ta.value.trim();
      if (!text) return;
      const bubble = document.createElement('article');
      bubble.className = 'lk-pm-bubble lk-pm-bubble--me';
      bubble.innerHTML = `<div class="lk-pm-bubble__head"><span class="lk-pm-bubble__author">Вы (ID 24)</span><span class="lk-pm-bubble__date">Только что</span></div><div class="lk-pm-bubble__text"></div>`;
      qs('.lk-pm-bubble__text', bubble).textContent = text;
      pmThread.appendChild(bubble);
      ta.value = '';
      if (pmFileInput) pmFileInput.value = '';
      if (pmFileName) pmFileName.textContent = '';
    });
  }
})();
