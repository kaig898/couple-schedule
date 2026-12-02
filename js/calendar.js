(function (App) {
  function getCombinedDayItems(dateStr) {
    const st = App.state;
    const items = [];

    // 1. Regular events / shifts / school
    (st.events || []).forEach(e => {
      if (e.date === dateStr) {
        items.push({ ...e, _kind: 'event', type: e.type || 'event' });
      }
    });

    // 2. Important Countdowns
    (st.countdowns || []).forEach(cd => {
      if (cd.date === dateStr) {
        items.push({
          id: cd.id,
          _kind: 'countdown',
          type: 'countdown',
          owner: 'both',
          title: '🎉 ' + cd.title,
          rawTitle: cd.title,
          date: cd.date,
          time: '全日',
          done: false
        });
      }
    });

    // 3. Dated To-Dos
    (st.todos || []).forEach(td => {
      if (td.date === dateStr) {
        items.push({
          id: td.id,
          _kind: 'todo',
          type: 'todo',
          owner: td.assignee || 'both',
          title: (td.done ? '✓ ' : '📝 ') + td.text,
          rawTitle: td.text,
          date: td.date,
          time: '待辦',
          done: !!td.done
        });
      }
    });

    return items.sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  }

  function filterByCalendarMode(itemsList) {
    const owners = App.state.calOwners || [];
    const types = App.state.calTypes || [];
    return itemsList.filter(e => {
      const ownerOk = owners.length === 0 || owners.includes(e.owner);
      const typeOk = types.length === 0 || types.includes(e.type || 'event');
      return ownerOk && typeOk;
    });
  }

  App.renderCalendar = function () {
    const st = App.state;
    document.getElementById('calendarMonthTitle').textContent = `${st.viewYear}年 ${st.viewMonth + 1}月`;

    const owners = st.calOwners || [];
    const types = st.calTypes || [];
    const allChip = document.getElementById('calFilterAllBtn');
    if (allChip) allChip.classList.toggle('active', owners.length === 0 && types.length === 0);
    document.querySelectorAll('[data-cal-owner]').forEach(btn => {
      btn.classList.toggle('active', owners.includes(btn.dataset.calOwner));
    });
    document.querySelectorAll('[data-cal-type]').forEach(btn => {
      btn.classList.toggle('active', types.includes(btn.dataset.calType));
    });

    const grid = document.getElementById('calendarGrid');
    grid.innerHTML = '';

    const firstDay = new Date(st.viewYear, st.viewMonth, 1).getDay();
    const daysInMonth = new Date(st.viewYear, st.viewMonth + 1, 0).getDate();
    const totalRows = Math.ceil((firstDay + daysInMonth) / 7);
    grid.style.gridTemplateRows = document.body.classList.contains('cal-fullscreen') ? `repeat(${totalRows}, minmax(0, 1fr))` : '';

    for (let i = 0; i < firstDay; i++) {
      const blank = document.createElement('div');
      blank.className = 'day-cell blank';
      grid.appendChild(blank);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${st.viewYear}-${String(st.viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayEvents = filterByCalendarMode(getCombinedDayItems(dateStr));
      const isSelected = st.selectedDate === dateStr;
      const isToday = App.TODAY_STR === dateStr;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.date = dateStr;
      btn.className = 'day-cell' + (isSelected ? ' selected' : isToday ? ' today' : '');

      const topRow = document.createElement('div');
      topRow.className = 'day-top';
      const leftGrp = document.createElement('div');
      leftGrp.style.cssText = 'display:flex;align-items:baseline;gap:3px;min-width:0;';
      const numSpan = document.createElement('span');
      numSpan.className = 'day-num';
      numSpan.textContent = day;
      leftGrp.appendChild(numSpan);

      const showLunar = App.state.config && App.state.config.features ? App.state.config.features.lunar !== false : true;
      const lunar = (showLunar && App.getLunarShort) ? App.getLunarShort(dateStr) : null;
      if (lunar && lunar.text) {
        const lunarSpan = document.createElement('span');
        lunarSpan.className = 'day-lunar' + (lunar.isHighlight ? ' highlight' : '');
        lunarSpan.textContent = lunar.text;
        leftGrp.appendChild(lunarSpan);
      }
      topRow.appendChild(leftGrp);

      const maxPills = document.body.classList.contains('cal-fullscreen') ? 4 : 3;
      if (dayEvents.length > maxPills) {
        const more = document.createElement('span');
        more.className = 'day-more';
        more.textContent = `+${dayEvents.length - maxPills}`;
        topRow.appendChild(more);
      }
      btn.appendChild(topRow);

      const pillsWrap = document.createElement('div');
      pillsWrap.className = 'day-pills';
      dayEvents.slice(0, maxPills).forEach(ev => {
        const pill = document.createElement('div');
        if (ev._kind === 'countdown') {
          pill.className = 'day-pill pill-countdown';
        } else if (ev._kind === 'todo') {
          pill.className = 'day-pill pill-todo';
          if (ev.done) pill.style.opacity = '0.55';
        } else {
          const m = App.getOwnerMeta(ev.owner);
          pill.className = 'day-pill';
          pill.style.backgroundColor = ev.color || m.color;
          pill.style.color = ev.textColor || m.textColor;
        }
        pill.textContent = ev.title;
        pillsWrap.appendChild(pill);
      });
      btn.appendChild(pillsWrap);

      btn.addEventListener('click', () => {
        const now = Date.now();
        const isDoubleTap = (App._lastTapDate === dateStr && (now - (App._lastTapTime || 0)) < 480);
        App._lastTapDate = dateStr;
        App._lastTapTime = now;

        st.selectedDate = dateStr;
        App.saveState(true);
        App.renderCalendar();
        App.renderDayEvents();

        if (isDoubleTap) {
          if (document.body.classList.contains('cal-fullscreen')) {
            App.setFullscreen(false);
            const agenda = document.getElementById('calAgendaCard');
            if (agenda) agenda.scrollIntoView({ behavior: 'smooth', block: 'start' });
            App.showToast('已進入編輯模式');
          } else {
            App.openEventModal(null, dateStr);
          }
        }
      });

      grid.appendChild(btn);
    }
  };

  App.renderDayEvents = function () {
    const st = App.state;
    document.getElementById('selectedDateHeading').textContent = App.formatDisplayDate(st.selectedDate);
    const showLunar = App.state.config && App.state.config.features ? App.state.config.features.lunar !== false : true;
    const lunarFull = (showLunar && App.getLunarFull) ? App.getLunarFull(st.selectedDate) : '';
    document.getElementById('selectedDateSub').textContent = lunarFull ? `${lunarFull} · 當日日程安排` : '當日日程安排';

    document.querySelectorAll('.filter-chip').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.filter === st.filterOwner);
    });

    const listEl = document.getElementById('dayEventsList');
    let filtered = getCombinedDayItems(st.selectedDate);

    if (st.filterOwner !== 'all') {
      filtered = filtered.filter(e => e.owner === st.filterOwner);
    }

    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="empty-box">呢日暫時未有日程，撳右上角「加呢日」安排活動啦</div>`;
      return;
    }

    listEl.innerHTML = filtered.map(ev => {
      const meta = App.getOwnerMeta(ev.owner);
      if (ev._kind === 'countdown') {
        return `
          <div class="event-card border-countdown">
            <div class="event-main">
              <div style="min-width:0;flex:1;">
                <div class="event-meta">
                  <span class="badge pill-countdown">🎉 重要日子</span>
                </div>
                <p class="event-title">${App.escapeHtml(ev.rawTitle)}</p>
              </div>
            </div>
            <div class="event-actions">
              <button type="button" data-action="del-cd" data-id="${ev.id}" class="action-icon-btn" aria-label="刪除">🗑️</button>
            </div>
          </div>
        `;
      }
      if (ev._kind === 'todo') {
        return `
          <div class="event-card border-todo ${ev.done ? 'done' : ''}">
            <div class="event-main">
              <button type="button" data-action="toggle-todo" data-id="${ev.id}" class="check-box ${ev.done ? 'checked' : ''}" aria-label="標記完成">
                ${ev.done ? '✓' : ''}
              </button>
              <div style="min-width:0;flex:1;">
                <div class="event-meta">
                  <span class="badge pill-todo">📝 共同待辦</span>
                  <span class="badge ${meta.pillCls}">${meta.label}</span>
                </div>
                <p class="event-title ${ev.done ? 'done-text' : ''}">${App.escapeHtml(ev.rawTitle)}</p>
              </div>
            </div>
            <div class="event-actions">
              <button type="button" data-action="del-todo" data-id="${ev.id}" class="action-icon-btn" aria-label="刪除">🗑️</button>
            </div>
          </div>
        `;
      }

      const addedByLabel = App.getOwnerMeta(ev.addedBy === 'wife' ? 'wife' : 'me').name + '加入';
      return `
        <div class="event-card ${ev.done ? 'done' : ''}" style="border-left-color:${App.escapeHtml(ev.color || meta.color)};">
          <div class="event-main">
            <button type="button" data-action="toggle-done" data-id="${ev.id}" class="check-box ${ev.done ? 'checked' : ''}" aria-label="標記完成">
              ${ev.done ? '✓' : ''}
            </button>
            <div style="min-width:0;flex:1;">
              <div class="event-meta">
                <span class="event-time">${App.escapeHtml(ev.time)}${ev.endTime ? " - " + App.escapeHtml(ev.endTime) : ""}</span>
                <span class="badge ${meta.pillCls}">${meta.label}</span>
                ${ev.type === 'shift' ? '<span class="badge badge-shift">💼 上班表</span>' : ev.type === 'school' ? '<span class="badge badge-school">🎒 番學/活動</span>' : ''}
                <span style="font-size:11px;color:var(--text-muted);">· ${addedByLabel}</span>
              </div>
              <p class="event-title ${ev.done ? 'done-text' : ''}">${App.escapeHtml(ev.title)}</p>
              ${ev.location ? `<p class="event-loc">📍 ${App.escapeHtml(ev.location)}</p>` : ''}
            </div>
          </div>
          <div class="event-actions">
            <button type="button" data-action="alarm" data-id="${ev.id}" class="action-icon-btn" aria-label="加落手機響鈴提醒" title="加落 iPhone 日曆響鈴">🔔</button>
            <button type="button" data-action="edit" data-id="${ev.id}" class="action-icon-btn" aria-label="編輯">✏️</button>
            <button type="button" data-action="delete" data-id="${ev.id}" class="action-icon-btn" aria-label="刪除">🗑️</button>
          </div>
        </div>
      `;
    }).join('');
  };
})(window.CoupleApp);
