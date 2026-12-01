(function (App) {
  let modalOwner = 'both';
  let modalType = 'event';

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

  let isBatchSubmit = false;
  App.openEventModal = function (editId, presetDate, useBatch) {
    const modal = document.getElementById('eventModal');
    const form = document.getElementById('eventForm');
    form.reset();

    isBatchSubmit = !!useBatch && (App.state.batchDates || []).length > 0;
    const singleWrap = document.getElementById('singleDateWrap');
    const batchSum = document.getElementById('batchDatesSummary');
    const evDateInput = document.getElementById('evDate');

    if (editId) {
      isBatchSubmit = false;
      singleWrap.classList.remove('hidden');
      batchSum.classList.add('hidden');
      evDateInput.required = true;
      const ev = App.state.events.find(e => e.id === editId);
      if (!ev) return;
      document.getElementById('modalTitle').textContent = '編輯日程';
      document.getElementById('editEventId').value = ev.id;
      document.getElementById('evTitle').value = ev.title;
      document.getElementById('evDate').value = ev.date;
      document.getElementById('evTime').value = ev.time;
      document.getElementById('evLocation').value = ev.location || '';
      modalOwner = ev.owner;
      modalType = ev.type || 'event';
    } else if (isBatchSubmit) {
      const sorted = [...App.state.batchDates].sort();
      singleWrap.classList.add('hidden');
      evDateInput.required = false;
      batchSum.classList.remove('hidden');
      batchSum.textContent = `將一次過加入以下 ${sorted.length} 日：${sorted.map(d => d.slice(5).replace('-', '/')).join('、')}`;
      document.getElementById('modalTitle').textContent = `批量新增（${sorted.length} 日）`;
      document.getElementById('editEventId').value = '';
      document.getElementById('evTime').value = '09:00';
      modalOwner = App.state.currentRole;
      modalType = App.state.calendarFilter === 'shift' ? 'shift' : App.state.calendarFilter === 'school' ? 'school' : 'event';
    } else {
      singleWrap.classList.remove('hidden');
      batchSum.classList.add('hidden');
      evDateInput.required = true;
      document.getElementById('modalTitle').textContent = `新增日程（以${App.state.currentRole === 'me' ? '我' : '老婆'}身份）`;
      document.getElementById('editEventId').value = '';
      document.getElementById('evDate').value = presetDate || App.state.selectedDate;
      document.getElementById('evTime').value = '19:00';
      modalOwner = App.state.currentRole;
      modalType = App.state.calendarFilter === 'shift' ? 'shift' : App.state.calendarFilter === 'school' ? 'school' : 'event';
    }
    updateModalOwnerButtons();
    updateModalTypeButtons();
    modal.classList.remove('hidden');
  };

  App.closeEventModal = function () {
    document.getElementById('eventModal').classList.add('hidden');
  };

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

    document.querySelectorAll('.shift-preset-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById('evTitle').value = btn.dataset.shiftPreset;
        document.getElementById('evTime').value = btn.dataset.shiftTime;
      });
    });

    document.getElementById('eventForm').addEventListener('submit', e => {
      e.preventDefault();
      const editId = document.getElementById('editEventId').value;
      const title = document.getElementById('evTitle').value.trim();
      const date = document.getElementById('evDate').value;
      const time = document.getElementById('evTime').value;
      const location = document.getElementById('evLocation').value.trim();
      if (!title) return;

      if (isBatchSubmit) {
        const dates = [...(App.state.batchDates || [])].sort();
        if (dates.length === 0) return;
        dates.forEach((d, idx) => {
          App.state.events.push({
            id: 'ev_' + Date.now() + '_' + idx,
            title, date: d, time, location,
            owner: modalOwner,
            type: modalType,
            addedBy: App.state.currentRole,
            done: false
          });
        });
        App.state.selectedDate = dates[0];
        App.state.batchMode = false;
        App.state.batchDates = [];
        App.showToast(`已一次過加入 ${dates.length} 日日程`);
      } else {
        if (!date) return;
        if (editId) {
          const idx = App.state.events.findIndex(x => x.id === editId);
          if (idx !== -1) App.state.events[idx] = { ...App.state.events[idx], title, date, time, location, owner: modalOwner, type: modalType };
          App.showToast('已更新日程');
        } else {
          App.state.events.push({
            id: 'ev_' + Date.now(),
            title, date, time, location,
            owner: modalOwner,
            type: modalType,
            addedBy: App.state.currentRole,
            done: false
          });
          App.showToast('已新增日程');
        }
        App.state.selectedDate = date;
        const p = date.split('-').map(Number);
        App.state.viewYear = p[0];
        App.state.viewMonth = p[1] - 1;
      }
      App.saveState();
      App.closeEventModal();
      App.renderAll();
    });
  };
})(window.CoupleApp);
