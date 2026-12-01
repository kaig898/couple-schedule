(function (App) {
  let modalOwner = 'both';
  let modalType = 'event';
  let repeatMode = 'none';
  let selectedWeekdays = [1, 3, 5];
  let isBatchSubmit = false;

  function updateModalOwnerButtons() {
    document.querySelectorAll('.owner-select-btn').forEach(btn => {
      const ow = btn.dataset.owner;
      btn.className = 'owner-select-btn seg-btn';
      if (ow === modalOwner) {
        btn.classList.add(ow === 'me' ? 'active-indigo' : ow === 'wife' ? 'active-rose' : ow === 'son' ? 'active-sky' : 'active-emerald');
      }
    });
  }

  function updateModalTypeButtons() {
    document.querySelectorAll('.type-select-btn').forEach(btn => {
      btn.className = 'type-select-btn seg-btn' + (btn.dataset.evType === modalType ? ' active-indigo' : '');
    });
    document.getElementById('shiftPresetsBox').classList.toggle('hidden', modalType !== 'shift');
    document.getElementById('schoolPresetsBox').classList.toggle('hidden', modalType !== 'school');
  }

  function updateRepeatButtons() {
    document.querySelectorAll('.repeat-btn').forEach(btn => {
      btn.className = 'repeat-btn seg-btn' + (btn.dataset.repeat === repeatMode ? ' active-indigo' : '');
    });
    document.getElementById('repeatRangeBox').classList.toggle('hidden', repeatMode !== 'range');
    document.getElementById('repeatWeeklyBox').classList.toggle('hidden', repeatMode !== 'weekly');
    document.querySelectorAll('.wd-btn').forEach(btn => {
      const wd = Number(btn.dataset.wd);
      btn.classList.toggle('active', selectedWeekdays.includes(wd));
    });
  }

  App.openEventModal = function (editId, presetDate, useBatch) {
    const modal = document.getElementById('eventModal');
    const form = document.getElementById('eventForm');
    form.reset();

    isBatchSubmit = !!useBatch && (App.state.batchDates || []).length > 0;
    const singleWrap = document.getElementById('singleDateWrap');
    const batchSum = document.getElementById('batchDatesSummary');
    const repeatWrap = document.getElementById('repeatModeWrap');
    const evDateInput = document.getElementById('evDate');

    repeatMode = 'none';

    if (editId) {
      isBatchSubmit = false;
      singleWrap.classList.remove('hidden');
      batchSum.classList.add('hidden');
      repeatWrap.classList.add('hidden');
      evDateInput.required = true;
      const ev = App.state.events.find(e => e.id === editId);
      if (!ev) return;
      document.getElementById('modalTitle').textContent = '編輯日程';
      document.getElementById('editEventId').value = ev.id;
      document.getElementById('evTitle').value = ev.title;
      document.getElementById('evDate').value = ev.date;
      document.getElementById('evTime').value = ev.time;
      document.getElementById('evEndTime').value = ev.endTime || '';
      document.getElementById('evLocation').value = ev.location || '';
      modalOwner = ev.owner;
      modalType = ev.type || 'event';
    } else if (isBatchSubmit) {
      const sorted = [...App.state.batchDates].sort();
      singleWrap.classList.add('hidden');
      repeatWrap.classList.add('hidden');
      evDateInput.required = false;
      batchSum.classList.remove('hidden');
      batchSum.textContent = `將一次過加入以下 ${sorted.length} 日：${sorted.map(d => d.slice(5).replace('-', '/')).join('、')}`;
      document.getElementById('modalTitle').textContent = `批量新增（${sorted.length} 日）`;
      document.getElementById('editEventId').value = '';
      document.getElementById('evTime').value = '09:00';
      document.getElementById('evEndTime').value = '';
      modalOwner = App.state.currentRole;
      const ct = App.state.calTypes || []; modalType = ct.length === 1 ? ct[0] : 'event';
    } else {
      singleWrap.classList.remove('hidden');
      repeatWrap.classList.remove('hidden');
      batchSum.classList.add('hidden');
      evDateInput.required = true;
      const startStr = presetDate || App.state.selectedDate;
      document.getElementById('modalTitle').textContent = `新增日程（以${App.getOwnerMeta(App.state.currentRole).name}身份）`;
      document.getElementById('editEventId').value = '';
      document.getElementById('evDate').value = startStr;
      document.getElementById('evEndDate').value = startStr;
      document.getElementById('evTime').value = '19:00';
      document.getElementById('evEndTime').value = '';
      modalOwner = App.state.currentRole;
      const ct = App.state.calTypes || []; modalType = ct.length === 1 ? ct[0] : 'event';
    }
    updateModalOwnerButtons();
    updateModalTypeButtons();
    updateRepeatButtons();
    modal.classList.remove('hidden');
  };

  App.closeEventModal = function () {
    document.getElementById('eventModal').classList.add('hidden');
  };

  function generateDatesFromRepeat(startStr) {
    if (repeatMode === 'none') return [startStr];
    const p = startStr.split('-').map(Number);
    const start = new Date(p[0], p[1] - 1, p[2]);
    const out = [];

    if (repeatMode === 'range') {
      const endStr = document.getElementById('evEndDate').value || startStr;
      const ep = endStr.split('-').map(Number);
      const end = new Date(ep[0], ep[1] - 1, ep[2]);
      const cur = new Date(start);
      while (cur <= end && out.length < 60) {
        out.push(`${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`);
        cur.setDate(cur.getDate() + 1);
      }
      return out.length ? out : [startStr];
    }

    if (repeatMode === 'weekly') {
      const weeks = parseInt(document.getElementById('repeatWeeksCount').value, 10) || 4;
      const totalDays = weeks * 7;
      const cur = new Date(start);
      for (let i = 0; i < totalDays; i++) {
        if (selectedWeekdays.includes(cur.getDay())) {
          out.push(`${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`);
        }
        cur.setDate(cur.getDate() + 1);
      }
      return out.length ? out : [startStr];
    }
    return [startStr];
  }

  App.initModalEvents = function () {
    document.getElementById('openAddModalBtn').addEventListener('click', () => App.openEventModal(null, App.state.selectedDate));
    document.getElementById('addForSelectedDayBtn').addEventListener('click', () => App.openEventModal(null, App.state.selectedDate));
    document.getElementById('closeModalBtn').addEventListener('click', App.closeEventModal);
    document.getElementById('cancelModalBtn').addEventListener('click', App.closeEventModal);

    document.querySelectorAll('.owner-select-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        modalOwner = btn.dataset.owner;
        updateModalOwnerButtons();
      });
    });

    document.querySelectorAll('.type-select-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        modalType = btn.dataset.evType;
        updateModalTypeButtons();
      });
    });

    document.querySelectorAll('.repeat-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        repeatMode = btn.dataset.repeat;
        updateRepeatButtons();
      });
    });

    document.querySelectorAll('.wd-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const wd = Number(btn.dataset.wd);
        const idx = selectedWeekdays.indexOf(wd);
        if (idx === -1) selectedWeekdays.push(wd);
        else if (selectedWeekdays.length > 1) selectedWeekdays.splice(idx, 1);
        updateRepeatButtons();
      });
    });

    ['shiftPresetsBox', 'schoolPresetsBox'].forEach(boxId => {
      const box = document.getElementById(boxId);
      if (box) {
        box.addEventListener('click', e => {
          const btn = e.target.closest('.shift-preset-btn');
          if (!btn) return;
          document.getElementById('evTitle').value = btn.dataset.shiftPreset;
          document.getElementById('evTime').value = btn.dataset.shiftTime;
        });
      }
    });

    document.getElementById('eventForm').addEventListener('submit', e => {
      e.preventDefault();
      const editId = document.getElementById('editEventId').value;
      const title = document.getElementById('evTitle').value.trim();
      const date = document.getElementById('evDate').value;
      const time = document.getElementById('evTime').value;
      const endTime = document.getElementById('evEndTime').value;
      const location = document.getElementById('evLocation').value.trim();
      if (!title) return;

      if (isBatchSubmit) {
        const dates = [...(App.state.batchDates || [])].sort();
        if (!dates.length) return;
        dates.forEach((d, idx) => {
          App.state.events.push({
            id: 'ev_' + Date.now() + '_' + idx,
            title, date: d, time, endTime, location,
            owner: modalOwner, type: modalType, addedBy: App.state.currentRole, done: false
          });
        });
        App.state.selectedDate = dates[0];
        App.state.batchMode = false;
        App.state.batchDates = [];
        App.showToast(`已一次過加入 ${dates.length} 日日程`);
      } else if (editId) {
        if (!date) return;
        const idx = App.state.events.findIndex(x => x.id === editId);
        if (idx !== -1) App.state.events[idx] = { ...App.state.events[idx], title, date, time, endTime, location, owner: modalOwner, type: modalType };
        App.state.selectedDate = date;
        App.showToast('已更新日程');
      } else {
        if (!date) return;
        const dates = generateDatesFromRepeat(date);
        dates.forEach((d, idx) => {
          App.state.events.push({
            id: 'ev_' + Date.now() + '_' + idx,
            title, date: d, time, endTime, location,
            owner: modalOwner, type: modalType, addedBy: App.state.currentRole, done: false
          });
        });
        App.state.selectedDate = dates[0];
        const p = dates[0].split('-').map(Number);
        App.state.viewYear = p[0];
        App.state.viewMonth = p[1] - 1;
        App.showToast(dates.length > 1 ? `已重複加入 ${dates.length} 日日程` : '已新增日程');
      }

      App.saveState();
      App.closeEventModal();
      App.renderAll();
    });
  };
})(window.CoupleApp);
