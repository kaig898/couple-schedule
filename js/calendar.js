(function (App) {
  function filterByCalendarMode(eventsList) {
    const mode = App.state.calendarFilter || 'all';
    if (mode === 'all') return eventsList;
    if (mode === 'shift') return eventsList.filter(e => e.type === 'shift');
    return eventsList.filter(e => e.owner === mode);
  }

  App.renderCalendar = function () {
    const st = App.state;
    document.getElementById('calendarMonthTitle').textContent = `${st.viewYear}年 ${st.viewMonth + 1}月`;

    document.querySelectorAll('.cal-filter-chip').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.calFilter === (st.calendarFilter || 'all'));
    });

    const grid = document.getElementById('calendarGrid');
    grid.innerHTML = '';

    const firstDay = new Date(st.viewYear, st.viewMonth, 1).getDay();
    const daysInMonth = new Date(st.viewYear, st.viewMonth + 1, 0).getDate();

    for (let i = 0; i < firstDay; i++) {
      const blank = document.createElement('div');
      blank.className = 'day-cell blank';
      grid.appendChild(blank);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${st.viewYear}-${String(st.viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayEvents = filterByCalendarMode(
        st.events.filter(e => e.date === dateStr)
      ).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
      const isSelected = st.selectedDate === dateStr;
      const isToday = App.TODAY_STR === dateStr;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'day-cell' + (isSelected ? ' selected' : isToday ? ' today' : '');

      const topRow = document.createElement('div');
      topRow.className = 'day-top';
      const numSpan = document.createElement('span');
      numSpan.className = 'day-num';
      numSpan.textContent = day;
      topRow.appendChild(numSpan);

      if (dayEvents.length > 2) {
        const more = document.createElement('span');
        more.className = 'day-more';
        more.textContent = `+${dayEvents.length - 2}`;
        topRow.appendChild(more);
      }
      btn.appendChild(topRow);

      const pillsWrap = document.createElement('div');
      pillsWrap.className = 'day-pills';
      dayEvents.slice(0, 2).forEach(ev => {
        const meta = App.getOwnerMeta(ev.owner);
        const pill = document.createElement('div');
        pill.className = `day-pill ${meta.pillCls}`;
        pill.textContent = (ev.type === 'shift' ? '💼 ' : '') + ev.title;
        pillsWrap.appendChild(pill);
      });
      btn.appendChild(pillsWrap);

      btn.addEventListener('click', () => {
        st.selectedDate = dateStr;
        App.saveState();
        App.renderCalendar();
        App.renderDayEvents();
      });

      grid.appendChild(btn);
    }
  };

  App.renderDayEvents = function () {
    const st = App.state;
    document.getElementById('selectedDateHeading').textContent = App.formatDisplayDate(st.selectedDate);

    document.querySelectorAll('.filter-chip').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.filter === st.filterOwner);
    });

    const listEl = document.getElementById('dayEventsList');
    let filtered = st.events
      .filter(e => e.date === st.selectedDate)
      .sort((a, b) => (a.time || '').localeCompare(b.time || ''));

    if (st.filterOwner !== 'all') {
      filtered = filtered.filter(e => e.owner === st.filterOwner);
    }

    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="empty-box">呢日暫時未有日程，撳右上角「加呢日」安排活動啦</div>`;
      return;
    }

    listEl.innerHTML = filtered.map(ev => {
      const meta = App.getOwnerMeta(ev.owner);
      const addedByLabel = ev.addedBy === 'wife' ? '老婆加入' : '我加入';
      return `
        <div class="event-card ${meta.borderCls} ${ev.done ? 'done' : ''}">
          <div class="event-main">
            <button type="button" data-action="toggle-done" data-id="${ev.id}" class="check-box ${ev.done ? 'checked' : ''}" aria-label="標記完成">
              ${ev.done ? '✓' : ''}
            </button>
            <div style="min-width:0;flex:1;">
              <div class="event-meta">
                <span class="event-time">${App.escapeHtml(ev.time)}</span>
                <span class="badge ${meta.pillCls}">${meta.label}</span>
                ${ev.type === 'shift' ? '<span class="badge badge-shift">💼 上班表</span>' : ''}
                <span style="font-size:11px;color:var(--text-muted);">· ${addedByLabel}</span>
              </div>
              <p class="event-title ${ev.done ? 'done-text' : ''}">${App.escapeHtml(ev.title)}</p>
              ${ev.location ? `<p class="event-loc">📍 ${App.escapeHtml(ev.location)}</p>` : ''}
            </div>
          </div>
          <div class="event-actions">
            <button type="button" data-action="edit" data-id="${ev.id}" class="action-icon-btn" aria-label="編輯">✏️</button>
            <button type="button" data-action="delete" data-id="${ev.id}" class="action-icon-btn" aria-label="刪除">🗑️</button>
          </div>
        </div>
      `;
    }).join('');
  };
})(window.CoupleApp);
