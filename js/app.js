(function (App) {
  function applyTheme() {
    const htmlEl = document.documentElement;
    if (App.state.theme === 'light') {
      htmlEl.classList.add('light-theme');
      htmlEl.classList.remove('dark');
    } else {
      htmlEl.classList.remove('light-theme');
      htmlEl.classList.add('dark');
    }
  }

  function renderRoleSwitcher() {
    const btnMe = document.getElementById('roleBtnMe');
    const btnWife = document.getElementById('roleBtnWife');
    btnMe.className = 'role-btn' + (App.state.currentRole === 'me' ? ' active-me' : '');
    btnWife.className = 'role-btn' + (App.state.currentRole === 'wife' ? ' active-wife' : '');
  }

  function renderTabs() {
    document.querySelectorAll('.nav-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === App.state.activeTab);
    });
    document.querySelectorAll('.tab-panel').forEach(panel => {
      panel.classList.toggle('hidden', panel.id !== `tab-${App.state.activeTab}`);
    });
  }

  App.renderAll = function () {
    applyTheme();
    if (App.applyDynamicLabels) App.applyDynamicLabels();
    renderRoleSwitcher();
    renderTabs();
    App.renderCalendar();
    App.renderDayEvents();
    App.renderWeekView();
    App.renderCountdowns();
    App.renderTodos();
    const tdDateEl = document.getElementById('todoDate');
    if (tdDateEl && !tdDateEl.value) tdDateEl.value = App.state.selectedDate || App.TODAY_STR;
    if (App.renderExpenses) App.renderExpenses();
    if (App.renderAdminPanel) App.renderAdminPanel();
  };

  document.getElementById('themeToggleBtn').addEventListener('click', () => {
    App.state.theme = App.state.theme === 'dark' ? 'light' : 'dark';
    App.saveState(true);
    applyTheme();
    App.showToast(App.state.theme === 'dark' ? '已切換為現代深色模式' : '已切換為極簡淺色模式');
  });

  document.getElementById('roleBtnMe').addEventListener('click', () => {
    App.state.currentRole = 'me';
    App.saveState(true);
    renderRoleSwitcher();
    App.showToast(`已切換為：${App.getOwnerMeta('me').label}視角`);
  });

  document.getElementById('roleBtnWife').addEventListener('click', () => {
    App.state.currentRole = 'wife';
    App.saveState(true);
    renderRoleSwitcher();
    App.showToast(`已切換為：${App.getOwnerMeta('wife').label}視角`);
  });

  document.querySelectorAll('.nav-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      App.state.activeTab = btn.dataset.tab;
      App.saveState(true);
      renderTabs();
    });
  });

  document.getElementById('prevMonthBtn').addEventListener('click', () => {
    App.state.viewMonth -= 1;
    if (App.state.viewMonth < 0) { App.state.viewMonth = 11; App.state.viewYear -= 1; }
    App.saveState(true);
    App.renderCalendar();
  });

  document.getElementById('nextMonthBtn').addEventListener('click', () => {
    App.state.viewMonth += 1;
    if (App.state.viewMonth > 11) { App.state.viewMonth = 0; App.state.viewYear += 1; }
    App.saveState(true);
    App.renderCalendar();
  });

  document.getElementById('goTodayBtn').addEventListener('click', () => {
    App.state.viewYear = 2026;
    App.state.viewMonth = 11;
    App.state.selectedDate = App.TODAY_STR;
    App.saveState(true);
    App.renderCalendar();
    App.renderDayEvents();
  });

  const allCalBtn = document.getElementById('calFilterAllBtn');
  if (allCalBtn) {
    allCalBtn.addEventListener('click', () => {
      App.state.calOwners = [];
      App.state.calTypes = [];
      App.saveState(true);
      App.renderCalendar();
    });
  }

  document.querySelectorAll('[data-cal-owner]').forEach(btn => {
    btn.addEventListener('click', () => {
      const ow = btn.dataset.calOwner;
      App.state.calOwners = App.state.calOwners || [];
      const idx = App.state.calOwners.indexOf(ow);
      if (idx === -1) App.state.calOwners.push(ow);
      else App.state.calOwners.splice(idx, 1);
      App.saveState(true);
      App.renderCalendar();
    });
  });

  document.querySelectorAll('[data-cal-type]').forEach(btn => {
    btn.addEventListener('click', () => {
      const tp = btn.dataset.calType;
      App.state.calTypes = App.state.calTypes || [];
      const idx = App.state.calTypes.indexOf(tp);
      if (idx === -1) App.state.calTypes.push(tp);
      else App.state.calTypes.splice(idx, 1);
      App.saveState(true);
      App.renderCalendar();
    });
  });

  document.querySelectorAll('.filter-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      App.state.filterOwner = btn.dataset.filter;
      App.saveState(true);
      App.renderDayEvents();
    });
  });

  document.getElementById('dayEventsList').addEventListener('click', e => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const id = btn.dataset.id;
    const action = btn.dataset.action;

    if (action === 'toggle-done') {
      const ev = App.state.events.find(x => x.id === id);
      if (ev) ev.done = !ev.done;
      App.saveState();
      App.renderDayEvents();
      App.renderWeekView();
    } else if (action === 'alarm') {
      const ev = App.state.events.find(x => x.id === id);
      if (ev && App.exportEventIcs) App.exportEventIcs(ev);
    } else if (action === 'edit') {
      App.openEventModal(id);
    } else if (action === 'delete') {
      App.state.events = App.state.events.filter(x => x.id !== id);
      App.saveState();
      App.renderAll();
      App.showToast('已刪除日程');
    } else if (action === 'toggle-todo') {
      const td = App.state.todos.find(t => t.id === id);
      if (td) td.done = !td.done;
      App.saveState();
      App.renderAll();
    } else if (action === 'del-todo') {
      App.state.todos = App.state.todos.filter(t => t.id !== id);
      App.saveState();
      App.renderAll();
      App.showToast('已刪除待辦');
    } else if (action === 'del-cd') {
      App.state.countdowns = App.state.countdowns.filter(c => c.id !== id);
      App.saveState();
      App.renderAll();
      App.showToast('已刪除重要日子');
    }
  });

  document.getElementById('weekAgendaContainer').addEventListener('click', e => {
    const btn = e.target.closest('button[data-week-add]');
    if (!btn) return;
    App.openEventModal(null, btn.dataset.weekAdd);
  });

  document.getElementById('prevWeekBtn').addEventListener('click', () => {
    const p = App.state.weekAnchorDate.split('-').map(Number);
    const d = new Date(p[0], p[1] - 1, p[2] - 7);
    App.state.weekAnchorDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    App.saveState(true);
    App.renderWeekView();
  });

  document.getElementById('nextWeekBtn').addEventListener('click', () => {
    const p = App.state.weekAnchorDate.split('-').map(Number);
    const d = new Date(p[0], p[1] - 1, p[2] + 7);
    App.state.weekAnchorDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    App.saveState(true);
    App.renderWeekView();
  });

  document.getElementById('thisWeekBtn').addEventListener('click', () => {
    App.state.weekAnchorDate = App.TODAY_STR;
    App.saveState(true);
    App.renderWeekView();
  });

  document.getElementById('toggleCountdownFormBtn').addEventListener('click', () => {
    document.getElementById('countdownForm').classList.toggle('hidden');
  });

  document.getElementById('countdownForm').addEventListener('submit', e => {
    e.preventDefault();
    const title = document.getElementById('cdTitle').value.trim();
    const date = document.getElementById('cdDate').value;
    if (!title || !date) return;
    App.state.countdowns.push({ id: 'cd_' + Date.now(), title, date });
    e.target.reset();
    e.target.classList.add('hidden');
    App.saveState();
    App.renderAll();
    App.showToast('已新增重要日子並顯示於月曆');
  });

  document.getElementById('countdownList').addEventListener('click', e => {
    const btn = e.target.closest('button[data-del-cd]');
    if (!btn) return;
    App.state.countdowns = App.state.countdowns.filter(c => c.id !== btn.dataset.delCd);
    App.saveState();
    App.renderAll();
  });

  document.getElementById('todoForm').addEventListener('submit', e => {
    e.preventDefault();
    const text = document.getElementById('todoInput').value.trim();
    const assignee = document.getElementById('todoAssignee').value;
    const date = (document.getElementById('todoDate').value || App.TODAY_STR).trim();
    if (!text) return;
    App.state.todos.unshift({ id: 'td_' + Date.now(), text, assignee, date, done: false });
    document.getElementById('todoInput').value = '';
    App.saveState();
    App.renderAll();
    App.showToast('已加入待辦並顯示於月曆');
  });

  document.getElementById('todoList').addEventListener('click', e => {
    const toggleBtn = e.target.closest('button[data-toggle-todo]');
    if (toggleBtn) {
      const td = App.state.todos.find(t => t.id === toggleBtn.dataset.toggleTodo);
      if (td) td.done = !td.done;
      App.saveState();
      App.renderAll();
      return;
    }
    const delBtn = e.target.closest('button[data-del-todo]');
    if (delBtn) {
      App.state.todos = App.state.todos.filter(t => t.id !== delBtn.dataset.delTodo);
      App.saveState();
      App.renderAll();
    }
  });

  document.getElementById('exportJsonBtn').addEventListener('click', () => {
    const dataStr = JSON.stringify({ events: App.state.events, todos: App.state.todos, countdowns: App.state.countdowns }, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `couple-schedule-${App.TODAY_STR}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    App.showToast('已匯出 JSON 備份');
  });

  document.getElementById('importJsonInput').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (Array.isArray(parsed.events)) App.state.events = parsed.events;
        if (Array.isArray(parsed.todos)) App.state.todos = parsed.todos;
        if (Array.isArray(parsed.countdowns)) App.state.countdowns = parsed.countdowns;
        App.saveState();
        if (App.state.calWide && scrollWrap && wideBtn) {
    scrollWrap.classList.add('cal-wide');
    wideBtn.classList.add('active-batch');
    wideBtn.textContent = '↔️ 正常';
  }
  App.renderAll();
  if (App.startAutoSync) App.startAutoSync();
  if (App.startNotifyWatcher) App.startNotifyWatcher();
  if (window.innerWidth < 900 && App.state.activeTab === 'calendar') {
    App.setFullscreen(true);
  }
        App.showToast('成功匯入日程備份');
      } catch (err) {
        App.showToast('檔案格式不正確');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  document.getElementById('resetDemoBtn').addEventListener('click', () => {
    App.state = JSON.parse(JSON.stringify(App.defaultState));
    App.saveState();
    if (App.state.calWide && scrollWrap && wideBtn) {
    scrollWrap.classList.add('cal-wide');
    wideBtn.classList.add('active-batch');
    wideBtn.textContent = '↔️ 正常';
  }
  App.renderAll();
  if (App.startAutoSync) App.startAutoSync();
  if (App.startNotifyWatcher) App.startNotifyWatcher();
  if (window.innerWidth < 900 && App.state.activeTab === 'calendar') {
    App.setFullscreen(true);
  }
    App.showToast('已重設為範例日程');
  });


  // Search schedules
  const searchInput = document.getElementById('searchInput');
  const searchBox = document.getElementById('searchResultsBox');
  if (searchInput && searchBox) {
    searchInput.addEventListener('input', () => {
      const q = searchInput.value.trim().toLowerCase();
      if (!q) {
        searchBox.classList.add('hidden');
        searchBox.innerHTML = '';
        return;
      }
      const matches = App.state.events
        .filter(ev => (ev.title || '').toLowerCase().includes(q) || (ev.location || '').toLowerCase().includes(q))
        .sort((a, b) => a.date.localeCompare(b.date));
      searchBox.classList.remove('hidden');
      if (matches.length === 0) {
        searchBox.innerHTML = '<div class="empty-box" style="padding:12px;">搵唔到相關日程</div>';
        return;
      }
      searchBox.innerHTML = matches.slice(0, 8).map(ev => {
        const meta = App.getOwnerMeta(ev.owner);
        return `
          <button type="button" data-jump-date="${ev.date}" class="glass-elevated" style="width:100%;padding:8px 10px;margin-bottom:4px;display:flex;align-items:center;justify-content:space-between;text-align:left;gap:8px;">
            <span style="font-size:12px;font-weight:700;">${App.escapeHtml(ev.date)} · ${App.escapeHtml(ev.title)}</span>
            <span class="badge ${meta.pillCls}">${meta.label}</span>
          </button>
        `;
      }).join('');
    });

    searchBox.addEventListener('click', e => {
      const btn = e.target.closest('button[data-jump-date]');
      if (!btn) return;
      const d = btn.dataset.jumpDate;
      const p = d.split('-').map(Number);
      App.state.selectedDate = d;
      App.state.viewYear = p[0];
      App.state.viewMonth = p[1] - 1;
      searchInput.value = '';
      searchBox.classList.add('hidden');
      App.saveState();
      App.renderCalendar();
      App.renderDayEvents();
    });
  }

  // Family Expenses
  const expForm = document.getElementById('expenseForm');
  const expList = document.getElementById('expenseList');
  if (expForm && expList) {
    expForm.addEventListener('submit', e => {
      e.preventDefault();
      const title = document.getElementById('expTitle').value.trim();
      const amount = parseFloat(document.getElementById('expAmount').value);
      const payer = document.getElementById('expPayer').value;
      if (!title || isNaN(amount)) return;
      App.state.expenses = App.state.expenses || [];
      App.state.expenses.unshift({ id: 'ex_' + Date.now(), title, amount, payer, date: App.TODAY_STR });
      expForm.reset();
      App.saveState();
      App.renderExpenses();
      App.showToast('已記低家庭支出');
    });

    expList.addEventListener('click', e => {
      const btn = e.target.closest('button[data-del-exp]');
      if (!btn) return;
      App.state.expenses = (App.state.expenses || []).filter(x => x.id !== btn.dataset.delExp);
      App.saveState();
      App.renderExpenses();
    });
  }

  // Safe Range Clean inside Management Tab
  let cleanArmed = false;
  let cleanTimer = null;
  const cleanForm = document.getElementById('rangeCleanForm');
  const cleanBtn = document.getElementById('rangeCleanBtn');
  if (cleanForm && cleanBtn) {
    cleanForm.addEventListener('submit', e => {
      e.preventDefault();
      const s = document.getElementById('cleanStart').value;
      const en = document.getElementById('cleanEnd').value;
      const ow = document.getElementById('cleanOwner').value;
      if (!s || !en) return;
      if (!cleanArmed) {
        cleanArmed = true;
        cleanBtn.textContent = '⚠️ 再撳確認清理';
        if (cleanTimer) clearTimeout(cleanTimer);
        cleanTimer = setTimeout(() => {
          cleanArmed = false;
          cleanBtn.textContent = '🗑️ 清理呢段日程';
        }, 3500);
        return;
      }
      cleanArmed = false;
      cleanBtn.textContent = '🗑️ 清理呢段日程';
      const before = App.state.events.length;
      App.state.events = App.state.events.filter(ev => {
        const inRange = ev.date >= s && ev.date <= en;
        if (!inRange) return true;
        if (ow === 'all') return false;
        return ev.owner !== ow;
      });
      const removed = before - App.state.events.length;
      App.saveState();
      if (App.state.calWide && scrollWrap && wideBtn) {
    scrollWrap.classList.add('cal-wide');
    wideBtn.classList.add('active-batch');
    wideBtn.textContent = '↔️ 正常';
  }
  App.renderAll();
  if (App.startAutoSync) App.startAutoSync();
  if (App.startNotifyWatcher) App.startNotifyWatcher();
  if (window.innerWidth < 900 && App.state.activeTab === 'calendar') {
    App.setFullscreen(true);
  }
      App.showToast(`已安全清理 ${removed} 項日程`);
    });
  }

  if (App.initAdminEvents) App.initAdminEvents();

  App.setFullscreen = function (on) {
    document.body.classList.toggle('cal-fullscreen', !!on);
    const btn = document.getElementById('toggleFullscreenBtn');
    if (btn) {
      btn.textContent = on ? '✏️ 編輯' : '⛶ 全屏';
      btn.classList.toggle('active-batch', !!on);
    }
    if (App.renderCalendar) App.renderCalendar();
  };


  const wideBtn = document.getElementById('toggleWideBtn');
  const scrollWrap = document.getElementById('calScrollWrap');
  if (wideBtn && scrollWrap) {
    wideBtn.addEventListener('click', () => {
      const isWide = scrollWrap.classList.toggle('cal-wide');
      wideBtn.classList.toggle('active-batch', isWide);
      App.state.calWide = isWide;
      App.saveState(true);
      wideBtn.textContent = isWide ? '↔️ 正常' : '↔️ 寬版';
    });
  }

  const fsBtn = document.getElementById('toggleFullscreenBtn');
  if (fsBtn) {
    fsBtn.addEventListener('click', () => {
      const next = !document.body.classList.contains('cal-fullscreen');
      App.setFullscreen(next);
    });
  }

  const nBtn = document.getElementById('notifyToggleBtn');
  if (nBtn && App.requestNotifyPermission) {
    nBtn.addEventListener('click', App.requestNotifyPermission);
  }
  App.initModalEvents();
  if (App.state.calWide && scrollWrap && wideBtn) {
    scrollWrap.classList.add('cal-wide');
    wideBtn.classList.add('active-batch');
    wideBtn.textContent = '↔️ 正常';
  }
  App.renderAll();
  if (App.startAutoSync) App.startAutoSync();
  if (App.startNotifyWatcher) App.startNotifyWatcher();
  if (window.innerWidth < 900 && App.state.activeTab === 'calendar') {
    App.setFullscreen(true);
  }
})(window.CoupleApp);
