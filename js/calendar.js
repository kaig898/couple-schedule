(function (App) {
  function filterByCalendarMode(eventsList) {
    const owners = App.state.calOwners || [];
    const types = App.state.calTypes || [];
    return eventsList.filter(e => {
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

    const batchBtn = document.getElementById('batchModeBtn');
    const batchBar = document.getElementById('batchBar');
    const batchCountText = document.getElementById('batchCountText');
    const allowBatch = !(App.state.config && App.state.config.features && App.state.config.features.batchSelect === false);
    if (batchBtn) batchBtn.classList.toggle('hidden', !allowBatch);
    if (batchBtn && batchBar) {
      batchBtn.classList.toggle('active-batch', !!st.batchMode);
      batchBar.classList.toggle('hidden', !st.batchMode);
      const cnt = (st.batchDates || []).length;
      batchCountText.textContent = cnt > 0 ? `已揀 ${cnt} 日` : '請點選月曆上要加入嘅日期';
    }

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
      const dayEvents = filterByCalendarMode(
        st.events.filter(e => e.date === dateStr)
      ).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
      const isSelected = st.selectedDate === dateStr;
      const isBatchPicked = st.batchMode && (st.batchDates || []).includes(dateStr);
      const isToday = App.TODAY_STR === dateStr;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.date = dateStr;
      btn.className = 'day-cell' + (isBatchPicked ? ' batch-picked' : isSelected ? ' selected' : isToday ? ' today' : '');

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
        const meta = App.getOwnerMeta(ev.owner);
        const pill = document.createElement('div');
        pill.className = `day-pill ${meta.pillCls}`;
        pill.textContent = (ev.type === 'shift' ? '💼 ' : ev.type === 'school' ? '🎒 ' : '') + ev.title;
        pillsWrap.appendChild(pill);
      });
      btn.appendChild(pillsWrap);

      btn.addEventListener('click', () => {
        if (App._suppressNextCalClick) {
          App._suppressNextCalClick = false;
          return;
        }
        const now = Date.now();
        const isDoubleTap = (App._lastTapDate === dateStr && (now - (App._lastTapTime || 0)) < 500);
        App._lastTapDate = dateStr;
        App._lastTapTime = now;

        if (isDoubleTap && !st.batchMode) {
          st.selectedDate = dateStr;
          if (document.body.classList.contains('cal-fullscreen')) {
            App.setFullscreen(false);
            App.saveState();
            App.renderCalendar();
            App.renderDayEvents();
            const agenda = document.getElementById('calAgendaCard');
            if (agenda) agenda.scrollIntoView({ behavior: 'smooth', block: 'start' });
            App.showToast('已進入編輯模式');
          } else {
            st.batchMode = true;
            st.batchDates = [dateStr];
            App.saveState();
            App.renderCalendar();
            App.showToast('已開啟批量揀日（可繼續點選或拖曳）');
          }
          return;
        }

        if (st.batchMode) {
          st.batchDates = st.batchDates || [];
          const idx = st.batchDates.indexOf(dateStr);
          if (idx === -1) st.batchDates.push(dateStr);
          else st.batchDates.splice(idx, 1);
          if (st.batchDates.length === 0) {
            st.batchMode = false;
            st.selectedDate = dateStr;
            App.saveState();
            App.renderCalendar();
            App.renderDayEvents();
            return;
          }
          App.saveState();
          App.renderCalendar();
          return;
        }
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
    const showLunar = App.state.config && App.state.config.features ? App.state.config.features.lunar !== false : true;
    const lunarFull = (showLunar && App.getLunarFull) ? App.getLunarFull(st.selectedDate) : '';
    document.getElementById('selectedDateSub').textContent = lunarFull ? `${lunarFull} · 當日日程安排` : '當日日程安排';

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
      const addedByLabel = App.getOwnerMeta(ev.addedBy === 'wife' ? 'wife' : 'me').name + '加入';
      return `
        <div class="event-card ${meta.borderCls} ${ev.done ? 'done' : ''}">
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
            <button type="button" data-action="edit" data-id="${ev.id}" class="action-icon-btn" aria-label="編輯">✏️</button>
            <button type="button" data-action="delete" data-id="${ev.id}" class="action-icon-btn" aria-label="刪除">🗑️</button>
          </div>
        </div>
      `;
    }).join('');
  };

  // Touch & Mouse Drag-Range Selection (supports both drag-to-select & drag-to-unselect + auto-exit)
  function initCalendarDrag() {
    const grid = document.getElementById('calendarGrid');
    if (!grid || grid.dataset.dragBound) return;
    grid.dataset.dragBound = '1';

    let dragStartDate = null;
    let startX = 0;
    let startY = 0;
    let isDraggingRange = false;
    let dragAction = 'add'; // 'add' | 'remove'
    let baseBatchDates = [];

    function getRangeDates(d1, d2) {
      const a = d1 < d2 ? d1 : d2;
      const b = d1 < d2 ? d2 : d1;
      const out = [];
      const p1 = a.split('-').map(Number);
      const p2 = b.split('-').map(Number);
      const cur = new Date(p1[0], p1[1] - 1, p1[2]);
      const end = new Date(p2[0], p2[1] - 1, p2[2]);
      while (cur <= end && out.length < 40) {
        out.push(`${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`);
        cur.setDate(cur.getDate() + 1);
      }
      return out;
    }

    function updateVisualRange(targetDate) {
      const range = getRangeDates(dragStartDate, targetDate);
      let merged;
      if (dragAction === 'remove') {
        merged = baseBatchDates.filter(d => !range.includes(d));
      } else {
        merged = Array.from(new Set([...baseBatchDates, ...range]));
      }
      App.state.batchMode = true;
      App.state.batchDates = merged;

      document.querySelectorAll('#calendarGrid .day-cell[data-date]').forEach(el => {
        const picked = merged.includes(el.dataset.date);
        el.classList.toggle('batch-picked', picked);
        if (picked) el.classList.remove('selected', 'today');
      });

      const batchBtn = document.getElementById('batchModeBtn');
      const batchBar = document.getElementById('batchBar');
      const batchCountText = document.getElementById('batchCountText');
      if (batchBtn && batchBar && batchCountText) {
        batchBtn.classList.add('active-batch');
        batchBar.classList.remove('hidden');
        batchCountText.textContent = merged.length > 0 ? `已揀 ${merged.length} 日` : '放手即返回單日模式';
      }
    }

    function onStart(clientX, clientY, target) {
      const cell = target && target.closest && target.closest('.day-cell[data-date]');
      if (!cell) return;
      dragStartDate = cell.dataset.date;
      startX = clientX;
      startY = clientY;
      isDraggingRange = false;
      baseBatchDates = App.state.batchMode ? [...(App.state.batchDates || [])] : [];
      dragAction = (App.state.batchMode && baseBatchDates.includes(dragStartDate)) ? 'remove' : 'add';
    }

    function onMove(clientX, clientY, ev) {
      if (!dragStartDate) return;
      const dx = Math.abs(clientX - startX);
      const dy = Math.abs(clientY - startY);

      if (!isDraggingRange) {
        if ((dx > 6 && dx >= dy * 0.65) || (App.state.batchMode && (dx > 6 || dy > 6))) {
          isDraggingRange = true;
          updateVisualRange(dragStartDate);
        }
      }
      if (isDraggingRange) {
        if (ev && ev.cancelable) ev.preventDefault();
        const hit = document.elementFromPoint(clientX, clientY);
        const cell = hit && hit.closest && hit.closest('.day-cell[data-date]');
        if (cell && cell.dataset.date) {
          updateVisualRange(cell.dataset.date);
        }
      }
    }

    function onEnd() {
      if (isDraggingRange) {
        App._suppressNextCalClick = true;
        const cnt = (App.state.batchDates || []).length;
        if (cnt === 0) {
          App.state.batchMode = false;
          App.state.batchDates = [];
          App.saveState();
          App.renderCalendar();
          App.renderDayEvents();
          App.showToast('已取消全部選取，返回單日模式');
        } else {
          App.saveState();
          App.renderCalendar();
          App.showToast(dragAction === 'remove' ? `已取消選取，剩餘 ${cnt} 日` : `已拖曳揀選 ${cnt} 日`);
        }
      }
      dragStartDate = null;
      isDraggingRange = false;
    }

    grid.addEventListener('touchstart', e => {
      if (e.touches.length === 1) onStart(e.touches[0].clientX, e.touches[0].clientY, e.target);
    }, { passive: true });
    grid.addEventListener('touchmove', e => {
      if (e.touches.length === 1) onMove(e.touches[0].clientX, e.touches[0].clientY, e);
    }, { passive: false });
    grid.addEventListener('touchend', onEnd);
    grid.addEventListener('touchcancel', onEnd);

    grid.addEventListener('mousedown', e => {
      if (e.button === 0) onStart(e.clientX, e.clientY, e.target);
    });
    window.addEventListener('mousemove', e => {
      if (dragStartDate) onMove(e.clientX, e.clientY, e);
    });
    window.addEventListener('mouseup', onEnd);
  }

  initCalendarDrag();
})(window.CoupleApp);
