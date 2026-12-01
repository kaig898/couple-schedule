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
    renderRoleSwitcher();
    renderTabs();
    App.renderCalendar();
    App.renderDayEvents();
    App.renderWeekView();
    App.renderCountdowns();
    App.renderTodos();
  };

  document.getElementById('themeToggleBtn').addEventListener('click', () => {
    App.state.theme = App.state.theme === 'dark' ? 'light' : 'dark';
    App.saveState();
    applyTheme();
    App.showToast(App.state.theme === 'dark' ? '已切換為現代深色模式' : '已切換為極簡淺色模式');
  });

  document.getElementById('roleBtnMe').addEventListener('click', () => {
    App.state.currentRole = 'me';
    App.saveState();
    renderRoleSwitcher();
    App.showToast('已切換為：👨🏻 我（老公）視角');
  });

  document.getElementById('roleBtnWife').addEventListener('click', () => {
    App.state.currentRole = 'wife';
    App.saveState();
    renderRoleSwitcher();
    App.showToast('已切換為：👩🏻 老婆視角');
  });

  document.querySelectorAll('.nav-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      App.state.activeTab = btn.dataset.tab;
      App.saveState();
      renderTabs();
    });
  });

  document.getElementById('prevMonthBtn').addEventListener('click', () => {
    App.state.viewMonth -= 1;
    if (App.state.viewMonth < 0) { App.state.viewMonth = 11; App.state.viewYear -= 1; }
    App.saveState();
    App.renderCalendar();
  });

  document.getElementById('nextMonthBtn').addEventListener('click', () => {
    App.state.viewMonth += 1;
    if (App.state.viewMonth > 11) { App.state.viewMonth = 0; App.state.viewYear += 1; }
    App.saveState();
    App.renderCalendar();
  });

  document.getElementById('batchModeBtn').addEventListener('click', () => {
    App.state.batchMode = !App.state.batchMode;
    if (!App.state.batchMode) App.state.batchDates = [];
    App.saveState();
    App.renderCalendar();
  });

  let batchDelConfirmTimer = null;
  let batchDelArmed = false;

  document.getElementById('batchClearBtn').addEventListener('click', () => {
    App.state.batchDates = [];
    App.state.batchMode = false;
    App.saveState();
    App.renderCalendar();
    App.renderDayEvents();
  });

  document.getElementById('batchDeleteBtn').addEventListener('click', () => {
    const dates = App.state.batchDates || [];
    if (!dates.length) return;
    const btn = document.getElementById('batchDeleteBtn');
    if (!batchDelArmed) {
      batchDelArmed = true;
      btn.textContent = '⚠️ 再撳確認刪除';
      if (batchDelConfirmTimer) clearTimeout(batchDelConfirmTimer);
      batchDelConfirmTimer = setTimeout(() => {
        batchDelArmed = false;
        btn.textContent = '🗑️ 刪呢幾日日程';
      }, 3000);
      return;
    }
    batchDelArmed = false;
    btn.textContent = '🗑️ 刪呢幾日日程';
    const before = App.state.events.length;
    App.state.events = App.state.events.filter(ev => !dates.includes(ev.date));
    const removed = before - App.state.events.length;
    App.state.batchDates = [];
    App.state.batchMode = false;
    App.saveState();
    App.renderAll();
    App.showToast(`已刪除所選日子共 ${removed} 項日程`);
  });

  document.getElementById('batchAddBtn').addEventListener('click', () => {
    if (!(App.state.batchDates || []).length) {
      App.showToast('請先喺月曆點選至少一日');
      return;
    }
    App.openEventModal(null, null, true);
  });

  document.getElementById('goTodayBtn').addEventListener('click', () => {
    App.state.viewYear = 2026;
    App.state.viewMonth = 11;
    App.state.selectedDate = App.TODAY_STR;
    App.saveState();
    App.renderCalendar();
    App.renderDayEvents();
  });

  document.querySelectorAll('.cal-filter-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      App.state.calendarFilter = btn.dataset.calFilter;
      App.saveState();
      App.renderCalendar();
    });
  });

  document.querySelectorAll('.filter-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      App.state.filterOwner = btn.dataset.filter;
      App.saveState();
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
    } else if (action === 'edit') {
      App.openEventModal(id);
    } else if (action === 'delete') {
      App.state.events = App.state.events.filter(x => x.id !== id);
      App.saveState();
      App.renderAll();
      App.showToast('已刪除日程');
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
    App.saveState();
    App.renderWeekView();
  });

  document.getElementById('nextWeekBtn').addEventListener('click', () => {
    const p = App.state.weekAnchorDate.split('-').map(Number);
    const d = new Date(p[0], p[1] - 1, p[2] + 7);
    App.state.weekAnchorDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    App.saveState();
    App.renderWeekView();
  });

  document.getElementById('thisWeekBtn').addEventListener('click', () => {
    App.state.weekAnchorDate = App.TODAY_STR;
    App.saveState();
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
    App.renderCountdowns();
    App.showToast('已新增重要倒數日');
  });

  document.getElementById('countdownList').addEventListener('click', e => {
    const btn = e.target.closest('button[data-del-cd]');
    if (!btn) return;
    App.state.countdowns = App.state.countdowns.filter(c => c.id !== btn.dataset.delCd);
    App.saveState();
    App.renderCountdowns();
  });

  document.getElementById('todoForm').addEventListener('submit', e => {
    e.preventDefault();
    const text = document.getElementById('todoInput').value.trim();
    const assignee = document.getElementById('todoAssignee').value;
    if (!text) return;
    App.state.todos.unshift({ id: 'td_' + Date.now(), text, assignee, done: false });
    document.getElementById('todoInput').value = '';
    App.saveState();
    App.renderTodos();
  });

  document.getElementById('todoList').addEventListener('click', e => {
    const toggleBtn = e.target.closest('button[data-toggle-todo]');
    if (toggleBtn) {
      const td = App.state.todos.find(t => t.id === toggleBtn.dataset.toggleTodo);
      if (td) td.done = !td.done;
      App.saveState();
      App.renderTodos();
      return;
    }
    const delBtn = e.target.closest('button[data-del-todo]');
    if (delBtn) {
      App.state.todos = App.state.todos.filter(t => t.id !== delBtn.dataset.delTodo);
      App.saveState();
      App.renderTodos();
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
        App.renderAll();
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
    App.renderAll();
    App.showToast('已重設為範例日程');
  });

  App.initModalEvents();
  App.renderAll();
})(window.CoupleApp);
