(function (App) {
  const ADMIN_AUTH_KEY = 'couplesync_admin_unlocked';

  function isAdminUnlocked() {
    try {
      return sessionStorage.getItem(ADMIN_AUTH_KEY) === '1';
    } catch (e) {
      return !!App._adminUnlockedFallback;
    }
  }

  function setAdminUnlocked(val) {
    App._adminUnlockedFallback = val;
    try {
      if (val) sessionStorage.setItem(ADMIN_AUTH_KEY, '1');
      else sessionStorage.removeItem(ADMIN_AUTH_KEY);
    } catch (e) {}
  }

  App.applyDynamicLabels = function () {
    if (App.getSyncConfig) {
      const sc = App.getSyncConfig();
      const setS = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
      setS('admSyncUrl', sc.url);
      setS('admSyncKey', sc.key);
      setS('admSyncRoom', sc.roomId);
    }
    const cfg = App.state.config;
    const r = cfg.roles;
    const f = cfg.features || {};
    const tl = cfg.tabLabels || {};

    const titleEl = document.querySelector('.brand-title');
    const subEl = document.getElementById('headerDateText');
    if (titleEl) titleEl.textContent = cfg.appTitle || 'CoupleSync';
    if (subEl) subEl.textContent = `${App.TODAY_STR.replace(/-/g, '/')} · ${cfg.appSubtitle || '一家三口日程'}`;

    const addBtnSpan = document.querySelector('#openAddModalBtn span');
    if (addBtnSpan) addBtnSpan.textContent = cfg.addBtnText || '新增';

    const roleBtnMe = document.getElementById('roleBtnMe');
    const roleBtnWife = document.getElementById('roleBtnWife');
    if (roleBtnMe) roleBtnMe.innerHTML = `<span>${App.escapeHtml(r.me.emoji)}</span><span class="hide-mobile">${App.escapeHtml(r.me.name)}</span>`;
    if (roleBtnWife) roleBtnWife.innerHTML = `<span>${App.escapeHtml(r.wife.emoji)}</span><span class="hide-mobile">${App.escapeHtml(r.wife.name)}</span>`;

    // Tab labels & feature toggles
    document.querySelectorAll('.nav-tab[data-tab]').forEach(btn => {
      const t = btn.dataset.tab;
      const span = btn.querySelector('span');
      if (span && tl[t]) span.textContent = tl[t];
      if (t === 'week') btn.classList.toggle('hidden', f.weekTab === false);
      if (t === 'shared') btn.classList.toggle('hidden', f.sharedTab === false);
    });

    const searchWrap = document.getElementById('searchBarWrap');
    if (searchWrap) searchWrap.classList.toggle('hidden', f.searchBar === false);

    const cdCard = document.getElementById('countdownCard');
    const expCard = document.getElementById('expenseCard');
    const todoCard = document.getElementById('todoCard');
    if (cdCard) cdCard.classList.toggle('hidden', f.countdowns === false);
    if (expCard) expCard.classList.toggle('hidden', f.expenses === false);
    if (todoCard) todoCard.classList.toggle('hidden', f.todos === false);

    document.querySelectorAll('[data-cal-owner]').forEach(btn => {
      btn.textContent = App.getOwnerMeta(btn.dataset.calOwner).label;
    });
    document.querySelectorAll('.filter-chip[data-filter]').forEach(btn => {
      const fl = btn.dataset.filter;
      if (fl !== 'all') btn.textContent = App.getOwnerMeta(fl).label;
    });

    const legend = document.getElementById('calLegendItems');
    if (legend) {
      legend.innerHTML = `
        <span><span class="legend-dot" style="background:${App.escapeHtml(r.me.color || '#4f46e5')};"></span>${App.escapeHtml(r.me.name)}</span>
        <span><span class="legend-dot" style="background:${App.escapeHtml(r.wife.color || '#e11d48')};"></span>${App.escapeHtml(r.wife.name)}</span>
        <span><span class="legend-dot" style="background:${App.escapeHtml(r.son.color || '#0284c7')};"></span>${App.escapeHtml(r.son.name)}</span>
        <span><span class="legend-dot" style="background:${App.escapeHtml(r.both.color || '#059669')};"></span>${App.escapeHtml(r.both.name)}</span>
      `;
    }

    document.querySelectorAll('.owner-select-btn[data-owner]').forEach(btn => {
      btn.textContent = App.getOwnerMeta(btn.dataset.owner).label;
    });
    const todoSel = document.getElementById('todoAssignee');
    if (todoSel) {
      todoSel.options[0].textContent = `${r.both.emoji} ${r.both.name}`;
      todoSel.options[1].textContent = `${r.me.emoji} ${r.me.name}負責`;
      todoSel.options[2].textContent = `${r.wife.emoji} ${r.wife.name}負責`;
      todoSel.options[3].textContent = `${r.son.emoji} ${r.son.name}事項`;
    }
    const expSel = document.getElementById('expPayer');
    if (expSel) {
      expSel.options[0].textContent = `${r.me.emoji} ${r.me.name}俾`;
      expSel.options[1].textContent = `${r.wife.emoji} ${r.wife.name}俾`;
      expSel.options[2].textContent = `${r.both.emoji} 公家用`;
    }

    const shiftBox = document.getElementById('shiftPresetsList');
    if (shiftBox) {
      shiftBox.innerHTML = (cfg.shiftPresets || []).map(p =>
        `<button type="button" data-shift-preset="${App.escapeHtml(p.label)}" data-shift-time="${App.escapeHtml(p.time)}" class="shift-preset-btn mini-btn">${App.escapeHtml(p.icon || '💼')} ${App.escapeHtml(p.label)}</button>`
      ).join('');
    }
    const schoolBox = document.getElementById('schoolPresetsList');
    if (schoolBox) {
      schoolBox.innerHTML = (cfg.schoolPresets || []).map(p =>
        `<button type="button" data-shift-preset="${App.escapeHtml(p.label)}" data-shift-time="${App.escapeHtml(p.time)}" class="shift-preset-btn mini-btn">${App.escapeHtml(p.icon || '🎒')} ${App.escapeHtml(p.label)}</button>`
      ).join('');
    }
  };

  App.renderAdminPanel = function () {
    const loginCard = document.getElementById('adminLoginCard');
    const consoleWrap = document.getElementById('adminConsoleWrap');
    const unlocked = isAdminUnlocked();
    if (loginCard) loginCard.classList.toggle('hidden', unlocked);
    if (consoleWrap) consoleWrap.classList.toggle('hidden', !unlocked);
    if (!unlocked) return;

    if (App.getSyncConfig) {
      const sc = App.getSyncConfig();
      const setS = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
      setS('admSyncUrl', sc.url);
      setS('admSyncKey', sc.key);
      setS('admSyncRoom', sc.roomId);
    }
    const cfg = App.state.config;
    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
    setVal('admAppTitle', cfg.appTitle);
    setVal('admAppSub', cfg.appSubtitle);
    setVal('admAddBtnText', cfg.addBtnText);
    setVal('admTabCal', (cfg.tabLabels && cfg.tabLabels.calendar) || '');
    setVal('admTabWeek', (cfg.tabLabels && cfg.tabLabels.week) || '');
    setVal('admTabShared', (cfg.tabLabels && cfg.tabLabels.shared) || '');
    setVal('admTabSync', (cfg.tabLabels && cfg.tabLabels.sync) || '');
    setVal('admMeEmoji', cfg.roles.me.emoji);
    setVal('admMeName', cfg.roles.me.name);
    setVal('admMeColor', cfg.roles.me.color || '#4f46e5');
    setVal('admWifeColor', cfg.roles.wife.color || '#e11d48');
    setVal('admSonColor', cfg.roles.son.color || '#0284c7');
    setVal('admBothColor', cfg.roles.both.color || '#059669');
    setVal('admWifeEmoji', cfg.roles.wife.emoji);
    setVal('admWifeName', cfg.roles.wife.name);
    setVal('admSonEmoji', cfg.roles.son.emoji);
    setVal('admSonName', cfg.roles.son.name);
    setVal('admBothEmoji', cfg.roles.both.emoji);
    setVal('admBothName', cfg.roles.both.name);

    const f = cfg.features || {};
    document.querySelectorAll('[data-feat-key]').forEach(btn => {
      const k = btn.dataset.featKey;
      const on = f[k] !== false;
      btn.className = 'mini-btn' + (on ? ' active-batch' : '');
      btn.textContent = (on ? '✅ ' : '⬜ ') + btn.dataset.featLabel;
    });

    const renderPresetList = (list, targetId, kind) => {
      const el = document.getElementById(targetId);
      if (!el) return;
      el.innerHTML = list.map((p, idx) => `
        <div class="glass-elevated" style="padding:6px 10px;display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <span style="font-size:12px;font-weight:600;">${App.escapeHtml(p.icon || '')} ${App.escapeHtml(p.label)} (${App.escapeHtml(p.time)})</span>
          <button type="button" data-del-preset="${kind}" data-idx="${idx}" class="action-icon-btn" aria-label="刪除預設">✕</button>
        </div>
      `).join('');
    };
    renderPresetList(cfg.shiftPresets || [], 'admShiftList', 'shift');
    renderPresetList(cfg.schoolPresets || [], 'admSchoolList', 'school');
  };

  App.initAdminEvents = function () {

    const syncForm = document.getElementById('admSyncForm');
    if (syncForm) {
      syncForm.addEventListener('submit', async e => {
        e.preventDefault();
        const url = document.getElementById('admSyncUrl').value;
        const key = document.getElementById('admSyncKey').value;
        const room = document.getElementById('admSyncRoom').value;
        if (App.saveSyncConfig) App.saveSyncConfig(url, key, room);
        if (App.startAutoSync) App.startAutoSync();
        const ok = App.pullFromCloud ? await App.pullFromCloud(false) : false;
        if (ok) App.showToast('雲端同步連線成功！');
      });
    }

    const forcePushBtn = document.getElementById('admForcePushBtn');
    if (forcePushBtn) {
      forcePushBtn.addEventListener('click', async () => {
        if (App.pushToCloud) {
          const ok = await App.pushToCloud(false);
          if (!ok) App.showToast('請先填好 Supabase URL 同 Key');
        }
      });
    }

    const loginForm = document.getElementById('adminLoginForm');
    if (loginForm) {
      loginForm.addEventListener('submit', e => {
        e.preventDefault();
        const u = document.getElementById('admLoginUser').value.trim();
        const p = document.getElementById('admLoginPass').value;
        const errEl = document.getElementById('admLoginErr');
        if (u === 'jason' && p === 'p@ssw0rd') {
          if (errEl) errEl.classList.add('hidden');
          setAdminUnlocked(true);
          loginForm.reset();
          App.renderAdminPanel();
          App.showToast('已登入 Admin 管理台');
        } else {
          if (errEl) errEl.classList.remove('hidden');
        }
      });
    }

    const logoutBtn = document.getElementById('adminLogoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        setAdminUnlocked(false);
        App.renderAdminPanel();
        App.showToast('已鎖定 Admin 管理台');
      });
    }

    const form = document.getElementById('adminConfigForm');
    if (form) {
      form.addEventListener('submit', e => {
        e.preventDefault();
        if (App.getSyncConfig) {
      const sc = App.getSyncConfig();
      const setS = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
      setS('admSyncUrl', sc.url);
      setS('admSyncKey', sc.key);
      setS('admSyncRoom', sc.roomId);
    }
    const cfg = App.state.config;
        cfg.appTitle = document.getElementById('admAppTitle').value.trim() || 'CoupleSync';
        cfg.appSubtitle = document.getElementById('admAppSub').value.trim() || '一家三口日程';
        cfg.addBtnText = document.getElementById('admAddBtnText').value.trim() || '新增';
        cfg.tabLabels.calendar = document.getElementById('admTabCal').value.trim() || '📅 月曆';
        cfg.tabLabels.week = document.getElementById('admTabWeek').value.trim() || '🗓️ 本週';
        cfg.tabLabels.shared = document.getElementById('admTabShared').value.trim() || '✅ 清單記帳';
        cfg.tabLabels.sync = document.getElementById('admTabSync').value.trim() || '⚙️ Admin';
        cfg.roles.me.emoji = document.getElementById('admMeEmoji').value.trim() || '👨🏻';
        cfg.roles.me.name = document.getElementById('admMeName').value.trim() || '老公';
        cfg.roles.me.color = document.getElementById('admMeColor').value || '#4f46e5';
        cfg.roles.wife.color = document.getElementById('admWifeColor').value || '#e11d48';
        cfg.roles.son.color = document.getElementById('admSonColor').value || '#0284c7';
        cfg.roles.both.color = document.getElementById('admBothColor').value || '#059669';
        cfg.roles.wife.emoji = document.getElementById('admWifeEmoji').value.trim() || '👩🏻';
        cfg.roles.wife.name = document.getElementById('admWifeName').value.trim() || '老婆';
        cfg.roles.son.emoji = document.getElementById('admSonEmoji').value.trim() || '👦🏻';
        cfg.roles.son.name = document.getElementById('admSonName').value.trim() || '仔仔';
        cfg.roles.both.emoji = document.getElementById('admBothEmoji').value.trim() || '👨‍👩‍👦';
        cfg.roles.both.name = document.getElementById('admBothName').value.trim() || '一家';
        App.saveState();
        App.renderAll();
        App.showToast('已儲存文字同稱呼設定');
      });
    }

    const resetCfgBtn = document.getElementById('admResetConfigBtn');
    if (resetCfgBtn) {
      resetCfgBtn.addEventListener('click', () => {
        App.state.config = JSON.parse(JSON.stringify(App.defaultConfig));
        App.saveState();
        App.renderAll();
        App.showToast('已還原全部功能同預設文字');
      });
    }

    const addPresetForm = document.getElementById('admAddPresetForm');
    if (addPresetForm) {
      addPresetForm.addEventListener('submit', e => {
        e.preventDefault();
        const kind = document.getElementById('admPresetKind').value;
        const label = document.getElementById('admPresetLabel').value.trim();
        const time = document.getElementById('admPresetTime').value || '09:00';
        const icon = document.getElementById('admPresetIcon').value.trim() || (kind === 'shift' ? '💼' : '🎒');
        if (!label) return;
        const target = kind === 'shift' ? App.state.config.shiftPresets : App.state.config.schoolPresets;
        target.push({ label, time, icon });
        addPresetForm.reset();
        App.saveState();
        App.renderAll();
        App.showToast('已新增快捷按鈕');
      });
    }

    document.getElementById('tab-sync').addEventListener('click', e => {
      const featBtn = e.target.closest('button[data-feat-key]');
      if (featBtn) {
        const k = featBtn.dataset.featKey;
        App.state.config.features = App.state.config.features || {};
        App.state.config.features[k] = App.state.config.features[k] === false;
        App.saveState();
        App.renderAll();
        return;
      }

      const btn = e.target.closest('button[data-del-preset]');
      if (!btn) return;
      const kind = btn.dataset.delPreset;
      const idx = Number(btn.dataset.idx);
      const target = kind === 'shift' ? App.state.config.shiftPresets : App.state.config.schoolPresets;
      if (target && idx >= 0) target.splice(idx, 1);
      App.saveState();
      App.renderAll();
      App.showToast('已移除快捷按鈕');
    });
  };
})(window.CoupleApp);
